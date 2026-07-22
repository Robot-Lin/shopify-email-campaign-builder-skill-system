import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCanonicalYaml } from "./lib/canonical-yaml.mjs";
import { validateJsonSchema, validateSupportedSchemaKeywords } from "./lib/json-schema.mjs";
import {
  readText,
  validateBasicYamlText,
  validateJsonText,
  validateReferenceProvenanceText,
  validateSkillDirectory,
} from "./lib/validators.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const defaultRoot = path.resolve(scriptDir, "..");

function expectPass(label, issues) {
  if (issues.length) throw new Error(`${label} should pass but returned: ${JSON.stringify(issues)}`);
}

function expectFailure(label, issues, code) {
  if (!issues.some((item) => item.code === code)) {
    throw new Error(`${label} should fail with ${code} but returned: ${JSON.stringify(issues)}`);
  }
}

export function runFixtureTests(root = defaultRoot, log = true) {
  const fixtures = path.join(root, "fixtures", "validators");
  const provenanceSchema = JSON.parse(readText(path.join(root, "schemas", "reference-provenance.schema.json")));
  const currentTaskSchema = JSON.parse(readText(path.join(root, "schemas", "current-task.schema.json")));
  const decisionSchema = JSON.parse(readText(path.join(root, "schemas", "decision-record.schema.json")));
  const skillOptions = { root, provenanceSchema };
  const cases = [
    () => expectPass("valid JSON", validateJsonText(readText(path.join(fixtures, "valid.json")), "valid.json")),
    () => expectFailure("invalid JSON", validateJsonText(readText(path.join(fixtures, "invalid.json")), "invalid.json"), "JSON_PARSE"),
    () => expectPass("valid YAML", validateBasicYamlText(readText(path.join(fixtures, "valid.yaml")), "valid.yaml")),
    () => expectFailure("top-level duplicate YAML", validateBasicYamlText(readText(path.join(fixtures, "invalid-duplicate.yaml")), "invalid-duplicate.yaml"), "YAML_DUPLICATE_KEY"),
    () => expectFailure("nested duplicate YAML", validateBasicYamlText(readText(path.join(fixtures, "invalid-nested-duplicate.yaml")), "invalid-nested-duplicate.yaml"), "YAML_DUPLICATE_KEY"),
    () => expectFailure("unclosed flow YAML", validateBasicYamlText(readText(path.join(fixtures, "invalid-flow.yaml")), "invalid-flow.yaml"), "YAML_PARSE"),
    () => expectFailure("unclosed quote YAML", validateBasicYamlText(readText(path.join(fixtures, "invalid-quote.yaml")), "invalid-quote.yaml"), "YAML_PARSE"),
    () => expectFailure("YAML anchor", validateBasicYamlText(readText(path.join(fixtures, "invalid-anchor.yaml")), "invalid-anchor.yaml"), "YAML_PARSE"),
    () => expectFailure("YAML alias", validateBasicYamlText(readText(path.join(fixtures, "invalid-alias.yaml")), "invalid-alias.yaml"), "YAML_PARSE"),
    () => expectFailure("YAML tag", validateBasicYamlText(readText(path.join(fixtures, "invalid-tag.yaml")), "invalid-tag.yaml"), "YAML_PARSE"),
    () => expectFailure("nested flow YAML", validateBasicYamlText(readText(path.join(fixtures, "invalid-nested-flow.yaml")), "invalid-nested-flow.yaml"), "YAML_PARSE"),
    () => expectPass("valid Skill", validateSkillDirectory(path.join(fixtures, "valid-skill"), skillOptions)),
    () => expectFailure("invalid Skill trigger", validateSkillDirectory(path.join(fixtures, "invalid-skill"), skillOptions), "SKILL_NON_TRIGGER"),
    () => expectFailure("Skill path escape", validateSkillDirectory(path.join(fixtures, "invalid-path-skill"), skillOptions), "SKILL_REFERENCE"),
    () => expectFailure("Skill internal provenance", validateSkillDirectory(path.join(fixtures, "invalid-provenance-skill"), skillOptions), "SCHEMA_FORMAT"),
    () => expectPass("valid provenance", validateReferenceProvenanceText(readText(path.join(fixtures, "valid-provenance.yaml")), "valid-provenance.yaml", provenanceSchema)),
    () => expectFailure("missing provenance fields", validateReferenceProvenanceText(readText(path.join(fixtures, "invalid-provenance.yaml")), "invalid-provenance.yaml", provenanceSchema), "SCHEMA_REQUIRED"),
    () => expectFailure("schema-invalid provenance", validateReferenceProvenanceText(readText(path.join(fixtures, "invalid-provenance-schema.yaml")), "invalid-provenance-schema.yaml", provenanceSchema), "SCHEMA_ADDITIONAL"),
    () => expectFailure("invalid Current Task", validateJsonSchema(parseCanonicalYaml(readText(path.join(fixtures, "invalid-current-task.yaml"))), currentTaskSchema, "invalid-current-task.yaml"), "SCHEMA_ADDITIONAL"),
    () => expectFailure("impossible date-time", validateJsonSchema(parseCanonicalYaml(readText(path.join(fixtures, "invalid-datetime-current-task.yaml"))), currentTaskSchema, "invalid-datetime-current-task.yaml"), "SCHEMA_FORMAT"),
    () => expectFailure("unsupported schema keyword", validateSupportedSchemaKeywords({ type: "string", anyOf: [] }, "unsupported-schema"), "SCHEMA_KEYWORD"),
    () => expectFailure("invalid Decision Record", validateJsonSchema(JSON.parse(readText(path.join(fixtures, "invalid-decision.jsonl")).trim()), decisionSchema, "invalid-decision.jsonl"), "SCHEMA_ADDITIONAL"),
  ];

  cases.forEach((test) => test());
  if (log) console.log(`PASS validator fixtures: ${cases.length}`);
  return cases.length;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runFixtureTests();
}
