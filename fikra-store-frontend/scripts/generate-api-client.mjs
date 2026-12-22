import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import openapiTS, { astToString } from "openapi-typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const spec = path.resolve(root, "../fikra-store-backend/openapi/openapi.json");
const out = path.resolve(root, "packages/api-client/src/schema.d.ts");

const ast = await openapiTS(pathToFileURL(spec));
fs.writeFileSync(out, astToString(ast));
console.log(`Wrote ${out}`);
