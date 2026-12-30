#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const raw = process.argv[2];
if (!raw) {
  console.error("Usage: node scripts/set-version.mjs <version>");
  process.exit(1);
}
const version = raw.replace(/^v/, "");

function updateJson(relPath) {
  const abs = resolve(root, relPath);
  if (!existsSync(abs)) {
    console.warn(`Skipping ${relPath}`);
    return;
  }
  const json = JSON.parse(readFileSync(abs, "utf8"));
  json.version = version;
  writeFileSync(abs, `${JSON.stringify(json, null, 2)}\n`);
}

function updateToml(relPath) {
  const abs = resolve(root, relPath);
  if (!existsSync(abs)) {
    console.warn(`Skipping ${relPath}`);
    return;
  }
  const content = readFileSync(abs, "utf8");
  writeFileSync(abs, content.replace(/^version\s*=\s*"[^"]*"/m, `version = "${version}"`));
}

for (const app of ["store-shell", "admin-shell"]) {
  updateJson(`fikra-store-frontend/apps/${app}/package.json`);
  updateJson(`fikra-store-frontend/apps/${app}/src-tauri/tauri.conf.json`);
  updateToml(`fikra-store-frontend/apps/${app}/src-tauri/Cargo.toml`);
}
