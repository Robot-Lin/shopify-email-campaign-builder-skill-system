import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCanonicalYaml } from "./lib/canonical-yaml.mjs";
import { validateSkillDirectory } from "./lib/validators.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const targets = { codex: ".agents/skills/edm-creative-design", "claude-code": ".claude/skills/edm-creative-design" };
const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");
const readYaml = (relative) => parseCanonicalYaml(fs.readFileSync(path.join(root, relative), "utf8"));
function inventory(directory) { const files = []; function visit(current) { for (const entry of fs.readdirSync(current, { withFileTypes: true })) { const full = path.join(current, entry.name); if (entry.isDirectory()) visit(full); else files.push(`${path.relative(directory, full).replaceAll("\\", "/")}:${hash(fs.readFileSync(full))}`); } } visit(directory); return files.sort(); }
function provenanceHashes(evals) {
  const caseDefinition = hash(fs.readFileSync(path.join(root, "evals", "design", "cases.yaml")));
  const skillInventory = hash(JSON.stringify(inventory(path.join(root, "skills", "edm-creative-design"))));
  const fixturePaths = [...new Set(evals.cases.flatMap((item) => [...(item.input_fixtures ?? []), ...(item.evaluation_fixtures ?? [])]))].sort();
  const fixtureBundle = hash(JSON.stringify(fixturePaths.map((relative) => `${relative}:${hash(fs.readFileSync(path.join(root, relative)))}`)));
  const evaluatorPaths = ["schemas/design-brief.schema.json", "schemas/design-stage-issue.schema.json", "scripts/test-design.mjs", "scripts/test-design-adapters.mjs", "scripts/validate-design-artifacts.mjs", "scripts/validate-design-stage-issue.mjs", "scripts/lib/json-schema.mjs", "scripts/lib/canonical-yaml.mjs"];
  const evaluatorInventory = hash(JSON.stringify(evaluatorPaths.map((relative) => `${relative}:${hash(fs.readFileSync(path.join(root, relative)))}`)));
  return { caseDefinition, skillInventory, fixtureBundle, evaluatorInventory };
}
export function runDesignAdapterTests() {
  const smoke = path.join(root, ".design-adapter-smoke"); if (fs.existsSync(smoke)) fs.rmSync(smoke, { recursive: true, force: true });
  const provenanceSchema = JSON.parse(fs.readFileSync(path.join(root, "schemas", "reference-provenance.schema.json"), "utf8"));
  const source = path.join(root, "skills", "edm-creative-design");
  for (const platform of Object.keys(targets)) {
    const manifest = readYaml(`adapters/${platform}/edm-creative-design.yaml`);
    if (manifest.platform !== platform || manifest.canonical_skill !== "skills/edm-creative-design" || manifest.discovery_target !== targets[platform] || manifest.copy_mode !== "generated-copy" || manifest.business_logic_owner !== "canonical") throw new Error(`${platform}: Design adapter manifest mismatch`);
    if (!fs.existsSync(path.join(root, manifest.verified_source))) throw new Error(`${platform}: Design verification source missing`);
    const destination = path.join(smoke, manifest.discovery_target); fs.mkdirSync(path.dirname(destination), { recursive: true }); fs.cpSync(source, destination, { recursive: true, force: true });
    fs.writeFileSync(path.join(destination, "stale.txt"), "stale"); fs.rmSync(destination, { recursive: true, force: true }); fs.cpSync(source, destination, { recursive: true, force: true });
    if (JSON.stringify(inventory(source)) !== JSON.stringify(inventory(destination))) throw new Error(`${platform}: Design generated package differs`);
    const issues = validateSkillDirectory(destination, { root: smoke, provenanceSchema }); if (issues.length) throw new Error(`${platform}: generated Design Skill invalid: ${issues.map((entry) => entry.code).join(", ")}`);
  }
  const evals = readYaml("evals/design/cases.yaml");
  if (evals.method !== "prompt-trace-artifacts-checks-score" || !["codex", "claude-code"].every((platform) => evals.platforms.includes(platform)) || evals.cases.length !== 7) throw new Error("Design eval definition coverage mismatch");
  const categories = new Set(evals.cases.map((entry) => entry.category)); for (const category of ["positive-trigger", "negative-trigger", "missing-gate", "conflict", "adversarial", "regression"]) if (!categories.has(category)) throw new Error(`Design eval category missing ${category}`);
  for (const item of evals.cases) { for (const field of ["prompt", "expected_trace", "artifact_checks", "score_checks"]) if (!item[field]?.length) throw new Error(`${item.id}: ${field} empty`); for (const fixture of [...(item.input_fixtures ?? []), ...(item.evaluation_fixtures ?? [])]) if (!fs.existsSync(path.join(root, fixture))) throw new Error(`${item.id}: fixture missing ${fixture}`); }
  const skillVersion = fs.readFileSync(path.join(source, "SKILL.md"), "utf8").match(/^Version:\s*(\S+)$/m)?.[1];
  const hashes = provenanceHashes(evals);
  const results = [readYaml("evals/design/results/codex.yaml"), readYaml("evals/design/results/claude-code.yaml")];
  for (const result of results) {
    if (result.skill_version !== skillVersion || result.result !== "pass") throw new Error(`${result.platform}: Design result/version mismatch`);
    if (result.case_definition_sha256 !== hashes.caseDefinition || result.skill_inventory_sha256 !== hashes.skillInventory || result.fixture_bundle_sha256 !== hashes.fixtureBundle || result.evaluator_inventory_sha256 !== hashes.evaluatorInventory) throw new Error(`${result.platform}: Design provenance hash mismatch`);
    if (result.platform === "codex" && (result.execution_mode !== "actual-agent-read-only-forward-eval" || result.external_cli_execution !== false)) throw new Error("Design Codex provenance inaccurate");
    if (result.platform === "claude-code" && (result.execution_mode !== "generated-package-semantic-simulation" || result.native_runtime_execution !== false)) throw new Error("Design Claude provenance inaccurate");
    const byId = new Map(result.cases.map((item) => [item.id, item])); if (byId.size !== evals.cases.length) throw new Error(`${result.platform}: Design result count mismatch`);
    for (const definition of evals.cases) { const item = byId.get(definition.id); if (!item || item.result !== "pass" || JSON.stringify(item.passed_trace_checks) !== JSON.stringify(definition.expected_trace) || JSON.stringify(item.passed_artifact_checks) !== JSON.stringify(definition.artifact_checks) || JSON.stringify(item.passed_score_checks) !== JSON.stringify(definition.score_checks) || !item.evidence?.trim()) throw new Error(`${result.platform}/${definition.id}: Design result binding mismatch`); }
  }
  fs.rmSync(smoke, { recursive: true, force: true }); console.log("PASS Design adapter manifests and eval parity: 2");
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) runDesignAdapterTests();
