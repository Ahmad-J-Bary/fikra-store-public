#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const confPath = process.argv[2];
const url = process.argv[3];
if (!confPath || !url) {
  console.error("Usage: node scripts/set-shell-url.mjs <tauri.conf.json> <url>");
  process.exit(1);
}
const abs = resolve(confPath);
const conf = JSON.parse(readFileSync(abs, "utf8"));
conf.app.windows[0].url = url;
writeFileSync(abs, `${JSON.stringify(conf, null, 2)}\n`);
