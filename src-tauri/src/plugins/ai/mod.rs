//! The Local AI plugin: briefs that summarize what the list shows (`brief.rs`), and
//! translations of one article at a time (`translate.rs`), written by a language
//! model on this computer or the local network: Ollama, or a server with an
//! OpenAI-style API (LM Studio, llama.cpp's llama-server). Never a cloud service.
//!
//! Off until the user turns it on. Requests to the model server go through
//! `Net::local_model`, which allows only local addresses and never uses the proxy.

pub mod brief;
pub mod commands;
pub mod translate;

use rusqlite::Connection;
use serde::{Deserialize, Serialize};
use url::Url;

use super::Plugin;
use crate::error::{Error, Result};

pub const ID: &str = "ai";

pub const PLUGIN: Plugin = Plugin {
    id: ID,
    name: "Local AI",
    description: "Briefs that summarize the articles the list shows, and translations of articles into English or \
                  Arabic, written by a language model on this computer or your local network.",
    privacy: "Sends the model server you choose the titles, feed names, dates and short excerpts of the articles in \
              a brief, or the text of the article you translate. Only servers on this computer or your local network \
              are allowed, never the internet.",
};

/// The plugin's settings, stored apart from the app's (`plugins::config`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Config {
    /// "ollama", or "openai" for a server with an OpenAI-style API (LM Studio,
    /// llama.cpp). Empty until the user chooses one.
    pub provider: String,
    /// The model server's address. Empty uses the provider's usual local address.
    pub endpoint: String,
    /// The model that writes briefs.
    pub model: String,
    /// The model that translates articles, on the same server. Empty uses `model`.
    pub translate_model: String,
    /// The language articles are usually translated into: "en" (Chinese and Arabic
    /// articles) or "ar" (articles in any other language).
    pub translate_to: String,
}

impl Default for Config {
    fn default() -> Self {
        Config {
            provider: String::new(),
            endpoint: String::new(),
            model: String::new(),
            translate_model: String::new(),
            translate_to: "en".into(),
        }
    }
}

impl Config {
    /// Checks and tidies the values. `proxied`: a proxy is set, so the server must
    /// be an IP address or `localhost` (`net::check_local_model`).
    pub fn validated(mut self, proxied: bool) -> Result<Self> {
        self.provider = self.provider.trim().to_string();
        if !matches!(self.provider.as_str(), "" | "ollama" | "openai") {
            self.provider = String::new();
        }
        self.translate_to = if self.translate_to == "ar" { "ar" } else { "en" }.into();
        self.model = self.model.trim().to_string();
        self.translate_model = self.translate_model.trim().to_string();
        for model in [&self.model, &self.translate_model] {
            if model.chars().any(|c| c.is_control()) || model.len() > 300 {
                return Err(Error::msg("The model name contains invalid characters"));
            }
        }
        self.endpoint = self.endpoint.trim().trim_end_matches('/').to_string();
        if !self.endpoint.is_empty() {
            let url = Url::parse(&self.endpoint).map_err(|_| Error::msg("The model server address is not a valid URL"))?;
            crate::net::check_local_model(&url, proxied)?;
        }
        Ok(self)
    }

    /// The model server's address, or None before a provider is chosen.
    pub fn server_url(&self) -> Option<Url> {
        let default = match self.provider.as_str() {
            "ollama" => "http://127.0.0.1:11434",
            // LM Studio's usual port; llama.cpp's llama-server uses 8080.
            "openai" => "http://127.0.0.1:1234",
            _ => return None,
        };
        let address = if self.endpoint.is_empty() { default } else { &self.endpoint };
        Url::parse(address).ok()
    }

    /// The language articles are usually translated into.
    pub fn lang(&self) -> translate::Lang {
        translate::Lang::from_code(&self.translate_to).unwrap_or_default()
    }
}

/// The saved settings, checked. A saved address that no longer passes (a proxy was
/// set since, and it names a host such as `gpu-box.lan`) is reset to the
/// provider's usual one; anything else that cannot be used gives the defaults.
pub fn config(conn: &Connection, proxied: bool) -> Config {
    let saved: Config = super::config(conn, ID);
    if let Ok(config) = saved.clone().validated(proxied) {
        return config;
    }
    Config { endpoint: String::new(), ..saved }.validated(proxied).unwrap_or_default()
}

/// Moves the AI settings of 0.16 and older, which were fields of the app's
/// settings (`saved`), to the plugin's own, unless it has its own already.
/// Returns whether the plugin was in use: a model server was chosen.
pub(super) fn upgrade(conn: &Connection, saved: &serde_json::Value) -> bool {
    let text = |key: &str| saved.get(key).and_then(serde_json::Value::as_str).unwrap_or_default().to_string();
    let old = Config {
        provider: text("aiProvider"),
        endpoint: text("aiEndpoint"),
        model: text("aiModel"),
        translate_model: text("translateModel"),
        translate_to: text("translateTo"),
    };
    if !matches!(old.provider.as_str(), "ollama" | "openai") {
        return false;
    }
    if crate::db::plugin_config(conn, ID).ok().flatten().is_none() {
        let _ = super::save_config(conn, ID, &old);
    }
    true
}
