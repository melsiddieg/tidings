//! The Local AI plugin's commands. Each one fails while the plugin is off
//! (`ready`), except `stop_translation`, which only stops work.

use std::sync::Arc;

use serde::Serialize;
use tauri::{AppHandle, Emitter, State};

use super::{brief, config, translate, Config, ID};
use crate::db::{self, ListQuery};
use crate::error::{Error, Result};
use crate::plugins;
use crate::sanitize;
use crate::state::AppState;

type AppStateRef<'a> = State<'a, Arc<AppState>>;

/// The plugin's settings, after checking that it is on.
fn ready(state: &AppState) -> Result<Config> {
    let settings = state.settings();
    plugins::require(&settings, ID)?;
    Ok(config(&state.db(), !settings.proxy.is_empty()))
}

/// The plugin's settings (Settings → Plugins → Local AI).
#[tauri::command]
pub fn ai_config(state: AppStateRef<'_>) -> Result<Config> {
    ready(&state)
}

#[tauri::command]
pub fn save_ai_config(state: AppStateRef<'_>, config: Config) -> Result<Config> {
    let settings = state.settings();
    plugins::require(&settings, ID)?;
    let config = config.validated(!settings.proxy.is_empty())?;
    plugins::save_config(&state.db(), ID, &config)?;
    Ok(config)
}

/// The models the model server offers. Also shows whether it answers.
#[tauri::command]
pub async fn ai_models(state: AppStateRef<'_>) -> Result<Vec<String>> {
    let config = ready(&state)?;
    brief::models(&state.net(), &config).await
}

/// A stored brief with its body, for the brief tab.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BriefView {
    #[serde(flatten)]
    info: db::BriefInfo,
    /// The article filter it was written from, to write it again.
    query: serde_json::Value,
    #[serde(flatten)]
    body: brief::Body,
}

fn brief_view(state: &AppState, id: i64) -> Result<Option<BriefView>> {
    let Some((info, query, body)) = db::get_brief(&state.db(), id)? else { return Ok(None) };
    let query = serde_json::from_str(&query).unwrap_or(serde_json::Value::Null);
    let body = serde_json::from_str(&body).map_err(|_| Error::msg("This brief could not be read"))?;
    Ok(Some(BriefView { info, query, body }))
}

/// Writes a brief of the articles `query` shows, with the local model, and stores it.
#[tauri::command]
pub async fn make_brief(state: AppStateRef<'_>, query: ListQuery, title: String) -> Result<BriefView> {
    let config = ready(&state)?;
    let generation = state.generation();
    let (sources, total) = db::brief_sources(&state.db(), &query, brief::MAX_ARTICLES)?;
    let title: String = title.trim().chars().take(200).collect();
    let title = if title.is_empty() { "Brief".to_string() } else { title };
    let (body, model) = brief::write(&state.net(), &config, &title, &sources, total).await?;
    let query_json = serde_json::to_string(&query).map_err(|e| Error::msg(e.to_string()))?;
    let body_json = serde_json::to_string(&body).map_err(|e| Error::msg(e.to_string()))?;
    let id = db::insert_brief(&*state.db_since(generation)?, &title, &model, &query_json, &body_json)?;
    brief_view(&state, id)?.ok_or_else(|| Error::msg("The brief was not stored"))
}

/// Past briefs, newest first.
#[tauri::command]
pub fn briefs(state: AppStateRef<'_>) -> Result<Vec<db::BriefInfo>> {
    ready(&state)?;
    db::list_briefs(&state.db(), 50)
}

#[tauri::command]
pub fn brief(state: AppStateRef<'_>, id: i64) -> Result<Option<BriefView>> {
    ready(&state)?;
    brief_view(&state, id)
}

#[tauri::command]
pub fn delete_brief(state: AppStateRef<'_>, id: i64) -> Result<()> {
    ready(&state)?;
    let conn = state.db();
    db::delete_brief(&conn, id)?;
    db::checkpoint(&conn);
    Ok(())
}

/// What the article view needs to offer and show a translation.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TranslationInfo {
    /// "zh" (Chinese), "ar" (Arabic) or "" (another language): the UI offers the
    /// translations that fit it and `Config::translate_to`.
    language: &'static str,
    /// Where a translation's paragraphs and the article's images go
    /// (`translate::layout`).
    layout: Vec<translate::Block>,
}

/// The language of an article's text and the layout of its translation: the full
/// text when it is loaded and `full_text` is set, else the feed's text.
#[tauri::command(async)]
pub fn translation_info(
    state: AppStateRef<'_>,
    id: i64,
    full_text: Option<bool>,
    load_images: Option<bool>,
) -> Result<TranslationInfo> {
    ready(&state)?;
    let load_images = load_images.unwrap_or(state.settings().load_images);
    let row = db::article(&state.db(), id)?;
    let full = full_text.unwrap_or(false) && row.full_content.is_some();
    let source = if full { row.full_content.as_deref() } else { row.content.as_deref() }.unwrap_or("");
    let text = sanitize::plain_text(&sanitize::render(source, load_images).html);
    let language = translate::language(&format!("{} {}", row.title, text.chars().take(2_000).collect::<String>()));
    Ok(TranslationInfo { language, layout: translate::layout(source, load_images) })
}

/// One part of a translation, as it is done: the title (`index` None) or a paragraph.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct TranslationPart {
    article_id: i64,
    full: bool,
    lang: translate::Lang,
    index: Option<usize>,
    total: usize,
    text: String,
}

/// Translates an article with the local model into `lang`, or the usual language
/// from the plugin's settings: the full text when it is loaded and `full_text` is
/// set, else the feed's text. A stored translation is returned at once unless
/// `again`. Parts arrive as "translation-part" events while the model works.
#[tauri::command]
pub async fn translate_article(
    app: AppHandle,
    state: AppStateRef<'_>,
    id: i64,
    full_text: Option<bool>,
    again: Option<bool>,
    lang: Option<translate::Lang>,
) -> Result<translate::Translation> {
    let config = ready(&state)?;
    let generation = state.generation();
    let lang = lang.unwrap_or_else(|| config.lang());
    let row = db::article(&state.db(), id)?;
    let full = full_text.unwrap_or(false) && row.full_content.is_some();
    let stored = if again.unwrap_or(false) { None } else { db::translation(&state.db(), id, full, lang.code())? };
    if let Some(found) = stored.and_then(|json| serde_json::from_str(&json).ok()) {
        return Ok(found);
    }
    let source = if full { row.full_content.as_deref() } else { row.content.as_deref() };
    let paragraphs = sanitize::paragraphs(source.unwrap_or(""));
    let total = paragraphs.len();
    let send = |index: Option<usize>, text: &str| {
        let part = TranslationPart { article_id: id, full, lang, index, total, text: text.to_string() };
        let _ = app.emit("translation-part", part);
    };
    let translation = translate::translate(&state.net(), &config, lang, &row.title, &paragraphs, send).await?;
    let json = serde_json::to_string(&translation).map_err(|e| Error::msg(e.to_string()))?;
    db::save_translation(&*state.db_since(generation)?, id, full, lang.code(), &json)?;
    Ok(translation)
}

/// Stops the translation that runs now. Works while the plugin is off too.
#[tauri::command]
pub fn stop_translation() {
    translate::stop();
}
