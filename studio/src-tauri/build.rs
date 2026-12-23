/*
 * Build script: embeds optional updater endpoint/pubkey env configuration
 * into the merged Tauri config and runs the standard Tauri build.
 */

use std::env;

fn main() {
    println!("cargo:rerun-if-env-changed=TAURI_UPDATER_ENDPOINT");
    println!("cargo:rerun-if-env-changed=TAURI_UPDATER_PUBKEY");
    if let Some(patch) = updater_patch() {
        println!("cargo:rustc-env=TAURI_CONFIG={patch}");
    }
    tauri_build::build()
}

fn updater_patch() -> Option<String> {
    let endpoint = env::var("TAURI_UPDATER_ENDPOINT")
        .ok()
        .filter(|value| !value.trim().is_empty());
    let pubkey = env::var("TAURI_UPDATER_PUBKEY")
        .ok()
        .filter(|value| !value.trim().is_empty());
    if endpoint.is_none() && pubkey.is_none() {
        return None;
    }

    let mut updater = serde_json::Map::new();
    if let Some(endpoint) = endpoint {
        let endpoints = endpoint
            .split(',')
            .map(str::trim)
            .filter(|value| !value.is_empty())
            .map(|value| serde_json::Value::String(value.to_string()))
            .collect::<Vec<_>>();
        updater.insert("endpoints".into(), serde_json::Value::Array(endpoints));
    }
    if let Some(pubkey) = pubkey {
        updater.insert("pubkey".into(), serde_json::Value::String(pubkey));
    }

    let mut root = env::var("TAURI_CONFIG")
        .ok()
        .and_then(|value| serde_json::from_str::<serde_json::Value>(&value).ok())
        .filter(serde_json::Value::is_object)
        .unwrap_or_else(|| serde_json::json!({}));
    let object = root.as_object_mut()?;
    let plugins = object
        .entry("plugins")
        .or_insert_with(|| serde_json::json!({}));
    if !plugins.is_object() {
        *plugins = serde_json::json!({});
    }
    plugins
        .as_object_mut()?
        .insert("updater".into(), serde_json::Value::Object(updater));
    Some(root.to_string())
}
