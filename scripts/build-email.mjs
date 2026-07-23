import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { compileRequest, writeBuild } from "./lib/email-engineering.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const index = process.argv.indexOf("--request");
if (index < 0 || !process.argv[index + 1]) { console.error("Usage: node scripts/build-email.mjs --request <relative-build-request.yaml>"); process.exit(2); }
try { const requestFile = path.resolve(root, process.argv[index + 1]); const bundle = await compileRequest(root, requestFile); const manifest = writeBuild(root, requestFile, bundle); console.log(`PASS email build: ${manifest.build_id}`); }
catch (error) { console.error(error.message); process.exit(1); }

