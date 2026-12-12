//! Built-in plugins: optional features that do nothing until the user turns them
//! on in Settings → Plugins (`Settings::plugins`).
//!
//! A plugin is compiled into Tidings. It has:
//! - an entry in `ALL`: its id, its name, what it does, and what it sends where,
//!   which Settings shows before the user turns it on;
//! - a module here (`plugins/<id>/`) whose commands each start with `require`, so a
//!   plugin that is off does nothing, whatever the UI asks. They are registered in
//!   `main.rs` like the app's own;
//! - if it needs them, its own settings: one JSON value apart from the app's
//!   (`config`, `save_config`). A restored backup keeps this computer's plugin
//!   choices and plugin settings;
//! - its UI in `src/plugins/<id>/`, registered in `src/plugins/index.ts`.
//!
//! Plugins follow every rule of the app: network requests only through `net.rs`,
//! SQL only in `db.rs` (with cases in `tests.rs`), stored HTML only through
//! `sanitize`, and no programs started without the user asking.

use std::sync::Arc;

use rusqlite::Connection;
use serde::de::DeserializeOwned;
use serde::Serialize;
use tauri::State;

use crate::db;
use crate::error::{Error, Result};
use crate::settings::Settings;
use crate::state::AppState;

pub mod ai;

/// What the user sees about a plugin in Settings → Plugins.
#[derive(Debug, Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Plugin {
    pub id: &'static str,
    pub name: &'static str,
    pub description: &'static str,
    /// What the plugin sends where. Shown before it is turned on.
    pub privacy: &'static str,
}

/// Every plugin, in the order Settings shows them.
pub const ALL: &[Plugin] = &[ai::PLUGIN];

pub fn find(id: &str) -> Option<&'static Plugin> {
    ALL.iter().find(|p| p.id == id)
}

/// Whether the plugin `id` is turned on.
pub fn is_on(settings: &Settings, id: &str) -> bool {
    settings.plugins.iter().any(|p| p == id)
}

/// Fails unless the plugin `id` is turned on. Every command of a plugin starts
/// with this.
pub fn require(settings: &Settings, id: &str) -> Result<()> {
    if is_on(settings, id) {
        return Ok(());
    }
    let name = find(id).map_or(id, |p| p.name);
    Err(Error::msg(format!("{name} is off. Turn it on in Settings → Plugins.")))
}

/// The ids in `ids` that name a plugin, each once, in the order of `ALL`.
pub fn known(ids: &[String]) -> Vec<String> {
    ALL.iter().filter(|p| ids.iter().any(|id| id == p.id)).map(|p| p.id.to_string()).collect()
}

/// A plugin's own settings. A missing or unreadable value gives the plugin's
/// defaults, which never send anything anywhere.
pub fn config<T: DeserializeOwned + Default>(conn: &Connection, id: &str) -> T {
    db::plugin_config(conn, id).ok().flatten().and_then(|json| serde_json::from_str(&json).ok()).unwrap_or_default()
}

pub fn save_config<T: Serialize>(conn: &Connection, id: &str, value: &T) -> Result<()> {
    let json = serde_json::to_string(value).map_err(|e| Error::msg(e.to_string()))?;
    db::save_plugin_config(conn, id, &json)
}

/// Stops the work of every plugin that `settings` turns off, or of all of them
/// (`None`), such as before a restore replaces the data they would store into.
pub fn stop(settings: Option<&Settings>) {
    if settings.is_none_or(|s| !is_on(s, ai::ID)) {
        ai::translate::stop();
    }
}

/// Settings saved before plugins existed (0.16 and older) have no `plugins` list,
/// and the AI settings among the app's own. Moves those to the plugin's own
/// settings, and returns the plugins that were in use, which stay on.
pub fn upgrade(conn: &Connection, saved: &serde_json::Value) -> Vec<String> {
    let mut on = Vec::new();
    if ai::upgrade(conn, saved) {
        on.push(ai::ID.to_string());
    }
    on
}

/// A plugin, and whether it is on, for Settings → Plugins.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PluginState {
    #[serde(flatten)]
    plugin: Plugin,
    on: bool,
}

/// Every plugin and whether it is on. Turning one on or off goes through
/// `save_settings` (`Settings::plugins`).
#[tauri::command]
pub fn plugins(state: State<'_, Arc<AppState>>) -> Vec<PluginState> {
    let settings = state.settings();
    ALL.iter().map(|&plugin| PluginState { plugin, on: is_on(&settings, plugin.id) }).collect()
}
