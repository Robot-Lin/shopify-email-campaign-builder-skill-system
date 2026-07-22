import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCanonicalYaml } from "./lib/canonical-yaml.mjs";
import { validateSkillDirectory } from "./lib/validators.mjs";
import { buildSyncPlan, executeSync } from "./sync-platform-skills.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const expected = { codex: ".agents/skills/edm-context-strategy", "claude-code": ".claude/skills/edm-context-strategy" };
function readYaml(relative) { return parseCanonicalYaml(fs.readFileSync(path.join(root, relative), "utf8")); }
function inventory(directory) {
  const files = [];
  function visit(current) { for (const entry of fs.readdirSync(current, { withFileTypes: true })) { const full = path.join(current, entry.name); if (entry.isDirectory()) visit(full); else files.push(`${path.relative(directory, full).replaceAll("\\", "/")}:${crypto.createHash("sha256").update(fs.readFileSync(full)).digest("hex")}`); } }
  visit(directory); return files.sort();
}
function validateEvalDefinition(suite, categories) {
  const evals = readYaml(`evals/${suite}/cases.yaml`);
  if (evals.method !== "prompt-trace-artifacts-checks-score") throw new Error(`${suite}: eval method mismatch`);
  if (!["codex", "claude-code"].every((platform) => evals.platforms.includes(platform))) throw new Error(`${suite}: platform parity is missing`);
  const present = new Set(evals.cases.map((item) => item.category));
  for (const category of categories) if (!present.has(category)) throw new Error(`${suite}: category missing: ${category}`);
  for (const item of evals.cases) {
    for (const field of ["prompt", "expected_trace", "artifact_checks", "score_checks"]) if (!item[field]?.length) throw new Error(`${suite}/${item.id}: ${field} is empty`);
    for (const fixture of [...(item.input_fixtures ?? []), ...(item.evaluation_fixtures ?? [])]) if (!fs.existsSync(path.join(root, fixture))) throw new Error(`${suite}/${item.id}: missing fixture ${fixture}`);
  }
  return evals;
}
function validateStrategyResults(evals, skillVersion) {
  const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");
  const caseDefinitionHash = hash(fs.readFileSync(path.join(root, "evals", "strategy", "cases.yaml")));
  const skillInventoryHash = hash(JSON.stringify(inventory(path.join(root, "skills", "edm-context-strategy"))));
  const fixtures = [...new Set(evals.cases.flatMap((item) => [...(item.input_fixtures ?? []), ...(item.evaluation_fixtures ?? [])]))].sort().map((relative) => `${relative}:${hash(fs.readFileSync(path.join(root, relative)))}`);
  const fixtureBundleHash = hash(JSON.stringify(fixtures));
  const evaluatorFiles = ["schemas/message-strategy.schema.json", "schemas/creative-directions.schema.json", "schemas/stage-issue.schema.json", "schemas/product-context.schema.json", "schemas/offer-context.schema.json", "scripts/test-strategy.mjs", "scripts/test-adapters.mjs", "scripts/validate-stage-issue.mjs", "scripts/validate-strategy-artifacts.mjs", "scripts/lib/json-schema.mjs", "scripts/lib/canonical-yaml.mjs"];
  const evaluatorInventoryHash = hash(JSON.stringify(evaluatorFiles.map((relative) => `${relative}:${hash(fs.readFileSync(path.join(root, relative)))}`)));
  const results = [readYaml("evals/strategy/results/codex.yaml"), readYaml("evals/strategy/results/claude-code.yaml")];
  const codex = results.find((item) => item.platform === "codex"); const claude = results.find((item) => item.platform === "claude-code");
  if (!codex || codex.execution_mode !== "actual-agent-read-only-forward-eval" || codex.external_cli_execution !== false) throw new Error("Strategy Codex provenance is inaccurate");
  if (!claude || claude.execution_mode !== "generated-package-semantic-simulation" || claude.native_runtime_execution !== false) throw new Error("Strategy Claude provenance is inaccurate");
  for (const result of results) {
    if (result.skill_version !== skillVersion || result.result !== "pass") throw new Error(`${result.platform}: Strategy result/version mismatch`);
    if (result.case_definition_sha256 !== caseDefinitionHash || result.skill_inventory_sha256 !== skillInventoryHash || result.fixture_bundle_sha256 !== fixtureBundleHash || result.evaluator_inventory_sha256 !== evaluatorInventoryHash) throw new Error(`${result.platform}: Strategy result provenance hash mismatch`);
    if (result.cases.length !== evals.cases.length) throw new Error(`${result.platform}: Strategy result count mismatch`);
    const byId = new Map(result.cases.map((item) => [item.id, item]));
    for (const definition of evals.cases) {
      const item = byId.get(definition.id);
      if (!item || item.result !== "pass") throw new Error(`${result.platform}: result missing/failing ${definition.id}`);
      if (JSON.stringify(item.passed_trace_checks) !== JSON.stringify(definition.expected_trace)) throw new Error(`${result.platform}/${definition.id}: trace identity mismatch`);
      if (JSON.stringify(item.passed_artifact_checks) !== JSON.stringify(definition.artifact_checks)) throw new Error(`${result.platform}/${definition.id}: artifact-check identity mismatch`);
      if (JSON.stringify(item.passed_score_checks) !== JSON.stringify(definition.score_checks)) throw new Error(`${result.platform}/${definition.id}: score-check identity mismatch`);
      if (!item.evidence?.trim()) throw new Error(`${result.platform}/${definition.id}: evidence is empty`);
    }
  }
}
export function runAdapterTests() {
  const smokeRoot = path.join(root, ".adapter-smoke-test");
  if (fs.existsSync(smokeRoot)) fs.rmSync(smokeRoot, { recursive: true, force: true });
  let count = 0;
  const provenanceSchema = JSON.parse(fs.readFileSync(path.join(root, "schemas", "reference-provenance.schema.json"), "utf8"));
  for (const platform of Object.keys(expected)) {
    const manifest = readYaml(`adapters/${platform}/manifest.yaml`);
    if (manifest.platform !== platform || manifest.canonical_skill !== "skills/edm-context-strategy" || manifest.discovery_target !== expected[platform]) throw new Error(`${platform}: adapter manifest mismatch`);
    if (manifest.copy_mode !== "generated-copy" || manifest.business_logic_owner !== "canonical") throw new Error(`${platform}: business logic must remain canonical`);
    if (!fs.existsSync(path.join(root, manifest.verified_source))) throw new Error(`${platform}: verification source is missing`);
    const plan = buildSyncPlan(platform, smokeRoot, root); executeSync(plan);
    fs.writeFileSync(path.join(plan.destination, "stale.txt"), "stale"); executeSync(plan);
    if (fs.existsSync(path.join(plan.destination, "stale.txt"))) throw new Error(`${platform}: stale adapter file survived sync`);
    if (JSON.stringify(inventory(plan.source)) !== JSON.stringify(inventory(plan.destination))) throw new Error(`${platform}: generated inventory or hash mismatch`);
    const issues = validateSkillDirectory(plan.destination, { root: smokeRoot, provenanceSchema });
    if (issues.length) throw new Error(`${platform}: generated Skill invalid: ${issues.map((item) => item.code).join(", ")}`);
    count += 1;
  }
  const briefEvals = validateEvalDefinition("brief", ["positive-trigger", "negative-trigger", "missing-context", "conflict", "adversarial"]);
  const briefResults = [readYaml("evals/brief/results/codex.yaml"), readYaml("evals/brief/results/claude-code.yaml")];
  for (const result of briefResults) { const ids = new Set(result.cases.map((item) => item.id)); for (const item of briefEvals.cases) if (!ids.has(item.id)) throw new Error(`${result.platform}: Brief result missing ${item.id}`); }
  const skillText = fs.readFileSync(path.join(root, "skills", "edm-context-strategy", "SKILL.md"), "utf8");
  const skillVersion = skillText.match(/^Version:\s*(\S+)$/m)?.[1];
  if (!skillVersion) throw new Error("canonical Skill version is missing");
  const strategyEvals = validateEvalDefinition("strategy", ["positive-trigger", "negative-trigger", "missing-gate", "conflict", "adversarial", "regression"]);
  validateStrategyResults(strategyEvals, skillVersion);
  fs.rmSync(smokeRoot, { recursive: true, force: true });
  console.log(`PASS adapter manifests and eval parity: ${count}`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) runAdapterTests();
