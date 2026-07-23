import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  REQUIRED_SKILL_SECTIONS,
  formatIssues,
  readText,
  validateJsonText,
  validateJsonlText,
  validateMarkdownContract,
  validateReferenceProvenanceText,
  validateSkillDirectory,
  walkFiles,
} from "./lib/validators.mjs";
import { parseCanonicalYaml } from "./lib/canonical-yaml.mjs";
import { validateJsonSchema, validateSupportedSchemaKeywords } from "./lib/json-schema.mjs";
import { runFixtureTests } from "./test-validators.mjs";
import { runBriefTests } from "./test-brief.mjs";
import { runStrategyTests } from "./test-strategy.mjs";
import { runDesignTests } from "./test-design.mjs";
import { runContentTests } from "./test-content.mjs";
import { runEngineeringTests } from "./test-email-engineering.mjs";
import { runEngineeringAdapterTests } from "./test-email-engineering-adapters.mjs";
import { runQualityTests } from "./test-quality-gate.mjs";
import { runAdapterTests } from "./test-adapters.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const defaultRoot = path.resolve(scriptDir, "..");
const HANDOFF_HEADINGS = ["Read first", "What happened", "Key decisions", "Next task", "Risks to carry forward"];
const SESSION_LABELS = ["Goal", "Completed", "Modified files", "Validation", "Decisions", "New issues", "Candidate learnings", "Unfinished", "Next recommendation", "Git"];
function rel(root, file) { return path.relative(root, file).replaceAll("\\", "/"); }

function validateTemplate(root) {
  const issues = [];
  const file = path.join(root, "skills", "_template", "SKILL.md.template");
  const label = rel(root, file);
  if (!fs.existsSync(file)) return [{ code: "TEMPLATE_FILE", file: label, message: "template is missing" }];
  const text = readText(file);
  if (fs.existsSync(path.join(root, "skills", "_template", "SKILL.md"))) issues.push({ code: "TEMPLATE_DISCOVERY", file: label, message: "template must not contain a discoverable SKILL.md" });
  if (fs.existsSync(path.join(root, "skills", "_template", "agents"))) issues.push({ code: "TEMPLATE_PORTABILITY", file: label, message: "canonical template must not contain platform UI metadata" });
  for (const token of ["{{skill-name}}", "{{bounded capability}}", "{{positive trigger}}"] ) if (!text.includes(token)) issues.push({ code: "TEMPLATE_TOKEN", file: label, message: `missing token: ${token}` });
  for (const section of REQUIRED_SKILL_SECTIONS) {
    const escaped = section.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const count = [...text.matchAll(new RegExp(`^## ${escaped}\\s*$`, "gmi"))].length;
    if (count !== 1) issues.push({ code: "TEMPLATE_SECTION", file: label, message: `section must appear exactly once: ${section}` });
  }
  return issues;
}

function validateState(root, schema) {
  const issues = [];
  const currentFile = path.join(root, "planning", "CURRENT_TASK.yaml");
  const backlogFile = path.join(root, "planning", "BACKLOG.yaml");
  let current;
  let backlog;
  try { current = parseCanonicalYaml(readText(currentFile)); } catch (error) { issues.push({ code: "YAML_PARSE", file: rel(root, currentFile), message: error.message }); }
  try { backlog = parseCanonicalYaml(readText(backlogFile)); } catch (error) { issues.push({ code: "YAML_PARSE", file: rel(root, backlogFile), message: error.message }); }
  if (!current || !backlog) return issues;
  issues.push(...validateJsonSchema(current, schema, rel(root, currentFile)));
  if (!Array.isArray(backlog.items)) return [...issues, { code: "BACKLOG_ITEMS", file: rel(root, backlogFile), message: "items must be an array" }];
  const ids = new Set();
  for (const item of backlog.items) {
    if (!item || typeof item !== "object" || Array.isArray(item)) { issues.push({ code: "BACKLOG_ITEM", file: rel(root, backlogFile), message: "each item must be a mapping" }); continue; }
    if (ids.has(item.id)) issues.push({ code: "BACKLOG_ID", file: rel(root, backlogFile), message: `duplicate task id: ${item.id}` });
    ids.add(item.id);
  }
  const active = backlog.items.filter((item) => item?.status === "in_progress");
  if (active.length > 1) issues.push({ code: "STATE_ACTIVE_COUNT", file: rel(root, backlogFile), message: "more than one Backlog item is in_progress" });
  if (current.status === "in_progress" && (active.length !== 1 || active[0].id !== current.id)) issues.push({ code: "STATE_SYNC", file: rel(root, backlogFile), message: "Current Task and Backlog active IDs do not match" });
  if (current.status !== "in_progress" && active.length !== 0) issues.push({ code: "STATE_SYNC", file: rel(root, backlogFile), message: "Backlog has an active item while Current Task is not active" });
  return issues;
}

function validateJsonlSchema(text, schema, file) {
  const issues = [];
  text.split(/\r?\n/).forEach((line, index) => {
    if (!line.trim()) return;
    try { issues.push(...validateJsonSchema(JSON.parse(line), schema, `${file}:${index + 1}`)); } catch { /* syntax reported separately */ }
  });
  return issues;
}

export function validateProject(root = defaultRoot) {
  const issues = [];
  const currentSchema = JSON.parse(readText(path.join(root, "schemas", "current-task.schema.json")));
  const decisionSchema = JSON.parse(readText(path.join(root, "schemas", "decision-record.schema.json")));
  const provenanceSchema = JSON.parse(readText(path.join(root, "schemas", "reference-provenance.schema.json")));
  for (const [name, schema] of Object.entries({ currentSchema, decisionSchema, provenanceSchema })) issues.push(...validateSupportedSchemaKeywords(schema, `schemas/${name}`));
  const jsonFiles = [...walkFiles(path.join(root, "schemas")).filter((file) => file.endsWith(".json")), path.join(root, "package.json")].filter((file) => fs.existsSync(file));
  for (const file of jsonFiles) issues.push(...validateJsonText(readText(file), rel(root, file)));
  const jsonlFiles = [path.join(root, "planning", "DECISION_LOG.jsonl"), ...walkFiles(path.join(root, "fixtures", "state-contracts")).filter((file) => file.endsWith(".jsonl"))].filter((file) => fs.existsSync(file));
  for (const file of jsonlFiles) {
    const text = readText(file);
    issues.push(...validateJsonlText(text, rel(root, file)));
    issues.push(...validateJsonlSchema(text, decisionSchema, rel(root, file)));
  }
  issues.push(...validateState(root, currentSchema));
  const handoff = path.join(root, "planning", "HANDOFF.md");
  issues.push(...validateMarkdownContract(readText(handoff), HANDOFF_HEADINGS, "heading", rel(root, handoff)));
  for (const file of walkFiles(path.join(root, "sessions"))) {
    if (!/p(?:[1-9]|[1-9][0-9]+)-\d+\.md$/i.test(file) || /p1-001\.md$/i.test(file)) continue;
    issues.push(...validateMarkdownContract(readText(file), SESSION_LABELS, "label", rel(root, file)));
  }
  for (const file of walkFiles(path.join(root, "references", "provenance")).filter((item) => item.endsWith(".yaml"))) issues.push(...validateReferenceProvenanceText(readText(file), rel(root, file), provenanceSchema));
  issues.push(...validateTemplate(root));
  const skillsRoot = path.join(root, "skills");
  if (fs.existsSync(skillsRoot)) {
    for (const entry of fs.readdirSync(skillsRoot, { withFileTypes: true })) if (entry.isDirectory() && !entry.name.startsWith("_")) issues.push(...validateSkillDirectory(path.join(skillsRoot, entry.name), { root, provenanceSchema }));
  }
  return issues;
}

export async function run(root = defaultRoot, all = false) {
  if (all) {
    runFixtureTests(root);
    runBriefTests();
    runStrategyTests();
    runDesignTests();
    runContentTests();
    await runEngineeringTests();
    runAdapterTests();
    runEngineeringAdapterTests();
    await runQualityTests();
  }
  const issues = validateProject(root);
  if (issues.length) {
    console.error(formatIssues(issues));
    console.error(`FAIL project validation: ${issues.length} issue(s)`);
    return 1;
  }
  console.log("PASS project validation");
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await run(defaultRoot, process.argv.includes("--all"));
