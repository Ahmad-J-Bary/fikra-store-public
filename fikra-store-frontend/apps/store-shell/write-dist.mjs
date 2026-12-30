import { mkdirSync, writeFileSync } from "node:fs";

mkdirSync("dist", { recursive: true });
writeFileSync(
  "dist/index.html",
  "<!doctype html><html lang=\"ar\" dir=\"rtl\"><title>متجر فكرة</title><body></body></html>\n",
);
