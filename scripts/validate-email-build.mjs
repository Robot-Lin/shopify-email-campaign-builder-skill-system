import fs from "node:fs"; import path from "node:path"; import process from "node:process"; import { fileURLToPath } from "node:url";
import { compileRequest, prepareBuild, resolveWithin, sha256 } from "./lib/email-engineering.mjs"; import { validateJsonSchema } from "./lib/json-schema.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."); const get = (name) => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1]; };
const requestRel = get("--request"), manifestRel = get("--manifest");
if (!requestRel || !manifestRel) { console.error("Usage: node scripts/validate-email-build.mjs --request <file> --manifest <file>"); process.exit(2); }
try {
  const requestFile = resolveWithin(root, requestRel), manifestFile = resolveWithin(root, manifestRel);
  const bundle = await compileRequest(root, requestFile), expected = prepareBuild(root, requestFile, bundle);
  const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
  const schema = JSON.parse(fs.readFileSync(path.join(root, "schemas/email-build-manifest.schema.json"), "utf8"));
  const issues = [...validateJsonSchema(manifest, schema, manifestRel)];
  if (JSON.stringify(manifest) !== JSON.stringify(expected.manifest)) issues.push({code:"ENGINEERING_MANIFEST_DRIFT",message:"Persisted manifest differs from reconstructed expected manifest"});
  for (const [name, value] of Object.entries(expected.artifacts)) {
    const file = resolveWithin(root, path.join(bundle.request.output_dir, name));
    if (!fs.existsSync(file) || sha256(fs.readFileSync(file)) !== sha256(value) || fs.statSync(file).size !== Buffer.byteLength(value)) issues.push({code:"ENGINEERING_OUTPUT_DRIFT",message:name});
  }
  if (issues.length) throw new Error(issues.map((item) => `${item.code}: ${item.message}`).join("\n"));
  console.log(`PASS email build validation: ${manifest.build_id}`);
} catch (error) { console.error(error.message); process.exit(1); }