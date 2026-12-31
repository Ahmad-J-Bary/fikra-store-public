use std::fs;
use std::path::PathBuf;

fn main() {
    let document = fikra_store_rust::adapters::http::openapi::openapi_document();
    let out = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("openapi/openapi.json");
    if let Some(parent) = out.parent() {
        fs::create_dir_all(parent).expect("create openapi folder");
    }
    let json = serde_json::to_string_pretty(&document).expect("serialize OpenAPI");
    fs::write(&out, json).expect("write openapi.json");
    println!("Wrote {}", out.display());
}
