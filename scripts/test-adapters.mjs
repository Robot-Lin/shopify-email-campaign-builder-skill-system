import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCanonicalYaml } from "./lib/canonical-yaml.mjs";
import { validateSkillDirectory } from "./lib/validators.mjs";
import { buildSyncPlan, executeSync } from "./sync-platform-skills.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const expected = { codex: ".agents/skills/edm-context-strategy", "claude-code": ".claude/skills/edm-context-strategy" };
function inventory(directory) {
  const files = [];
  function visit(current) {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) visit(full);
      else files.push(`${path.relative(directory, full).replaceAll("\\", "/")}:${crypto.createHash("sha256").update(fs.readFileSync(full)).digest("hex")}`);
    }
  }
  visit(directory);
  return files.sort();
}
export function runAdapterTests() {
  const smokeRoot = path.join(root, ".adapter-smoke-test");
  if (fs.existsSync(smokeRoot)) fs.rmSync(smokeRoot, { recursive: true, force: true });
  let count = 0;
  const provenanceSchema = JSON.parse(fs.readFileSync(path.join(root, "schemas", "reference-provenance.schema.json"), "utf8"));
  for (const platform of Object.keys(expected)) {
    const manifest = parseCanonicalYaml(fs.readFileSync(path.join(root, "adapters", platform, "manifest.yaml"), "utf8"));
    if (manifest.platform !== platform) throw new Error(`${platform}: platform mismatch`);
    if (manifest.canonical_skill !== "skills/edm-context-strategy") throw new Error(`${platform}: canonical source mismatch`);
    if (manifest.discovery_target !== expected[platform]) throw new Error(`${platform}: discovery target mismatch`);
    if (manifest.copy_mode !== "generated-copy" || manifest.business_logic_owner !== "canonical") throw new Error(`${platform}: business logic must remain canonical`);
    if (!fs.existsSync(path.join(root, manifest.canonical_skill, "SKILL.md"))) throw new Error(`${platform}: canonical SKILL.md is missing`);
    if (!fs.existsSync(path.join(root, manifest.verified_source))) throw new Error(`${platform}: verification source is missing`);
    const plan = buildSyncPlan(platform, smokeRoot, root);
    if (!plan.destination.endsWith(expected[platform].replaceAll("/", path.sep))) throw new Error(`${platform}: generated destination mismatch`);
    executeSync(plan);
    fs.writeFileSync(path.join(plan.destination, "stale.txt"), "stale");
    executeSync(plan);
    if (fs.existsSync(path.join(plan.destination, "stale.txt"))) throw new Error(`${platform}: stale adapter file survived sync`);
    if (JSON.stringify(inventory(plan.source)) !== JSON.stringify(inventory(plan.destination))) throw new Error(`${platform}: generated inventory or hash mismatch`);
    const issues = validateSkillDirectory(plan.destination, { root: smokeRoot, provenanceSchema });
    if (issues.length) throw new Error(`${platform}: generated Skill invalid: ${issues.map((item) => item.code).join(", ")}`);
    count += 1;
  }
  const evals = parseCanonicalYaml(fs.readFileSync(path.join(root, "evals", "brief", "cases.yaml"), "utf8"));
  if (evals.method !== "prompt-trace-artifacts-checks-score") throw new Error("Brief eval method mismatch");
  if (!["codex", "claude-code"].every((platform) => evals.platforms.includes(platform))) throw new Error("Brief eval platform parity is missing");
  const categories = new Set(evals.cases.map((item) => item.category));
  for (const category of ["positive-trigger", "negative-trigger", "missing-context", "conflict", "adversarial"]) {
    if (!categories.has(category)) throw new Error(`Brief eval category missing: ${category}`);
  }
  for (const item of evals.cases) {
    for (const field of ["prompt", "expected_trace", "artifact_checks", "score_checks"]) if (!item[field]?.length) throw new Error(`${item.id}: ${field} is empty`);
  }
  const codexResult = parseCanonicalYaml(fs.readFileSync(path.join(root, "evals", "brief", "results", "codex.yaml"), "utf8"));
  const claudeResult = parseCanonicalYaml(fs.readFileSync(path.join(root, "evals", "brief", "results", "claude-code.yaml"), "utf8"));
  if (codexResult.platform !== "codex" || codexResult.external_cli_execution !== false) throw new Error("Codex result provenance is inaccurate");
  if (claudeResult.platform !== "claude-code" || claudeResult.native_runtime_execution !== false || claudeResult.execution_mode !== "generated-package-semantic-simulation") throw new Error("Claude result provenance is inaccurate");
  for (const result of [codexResult, claudeResult]) {
    const ids = new Set(result.cases.map((item) => item.id));
    for (const item of evals.cases) if (!ids.has(item.id)) throw new Error(`${result.platform}: result missing ${item.id}`);
  }
  fs.rmSync(smokeRoot, { recursive: true, force: true });
  console.log(`PASS adapter manifests: ${count}`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) runAdapterTests();
