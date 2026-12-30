#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const confPath = process.argv[2];
if (!confPath) {
  console.error("Usage: node scripts/enable-updater-artifacts.mjs <tauri.conf.json>");
  process.exit(1);
}
const abs = resolve(confPath);
const conf = JSON.parse(readFileSync(abs, "utf8"));
conf.bundle.createUpdaterArtifacts = true;
writeFileSync(abs, `${JSON.stringify(conf, null, 2)}\n`);
