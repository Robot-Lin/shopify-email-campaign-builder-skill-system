import fs from "node:fs";
import path from "node:path";
import { parseCanonicalYaml } from "./canonical-yaml.mjs";
import { validateJsonSchema } from "./json-schema.mjs";

export const REQUIRED_SKILL_SECTIONS = [
  "Purpose",
  "Required inputs",
  "Existing context files",
  "Workflow",
  "Decision points",
  "Output contract",
  "Validation",
  "Failure handling",
  "Human approval point",
  "Memory capture",
  "Definition of done",
  "Related skills",
  "Version and changelog",
  "Reference provenance",
];

export const REQUIRED_PROVENANCE_FIELDS = [
  "schema_version",
  "source_id",
  "title",
  "source_type",
  "source_kind",
  "canonical_url",
  "repository",
  "exact_paths_reviewed",
  "license",
  "pinned_commit",
  "last_verified",
  "verification_state",
  "relevant_capabilities",
  "concepts_to_borrow",
  "content_not_to_copy",
  "platform_assumptions",
  "known_issues",
  "security_risks",
  "compatibility_risks",
  "adoption_decision",
];

function problem(code, file, message) {
  return { code, file: file.replaceAll("\\", "/"), message };
}

export function readText(file) {
  return fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
}

export function validateJsonText(text, file = "<json>") {
  try {
    JSON.parse(text);
    return [];
  } catch (error) {
    return [problem("JSON_PARSE", file, error.message)];
  }
}

export function validateJsonlText(text, file = "<jsonl>") {
  const issues = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((line, index) => {
    if (!line.trim()) return;
    try {
      const value = JSON.parse(line);
      if (!value || Array.isArray(value) || typeof value !== "object") {
        issues.push(problem("JSONL_OBJECT", file, `line ${index + 1} is not an object`));
      }
    } catch (error) {
      issues.push(problem("JSONL_PARSE", file, `line ${index + 1}: ${error.message}`));
    }
  });
  return issues;
}

export function getTopLevelYamlKeys(text) {
  const value = parseCanonicalYaml(text);
  return value && typeof value === "object" && !Array.isArray(value) ? Object.keys(value) : [];
}

export function getYamlScalar(text, key) {
  const value = parseCanonicalYaml(text);
  return value && typeof value === "object" && !Array.isArray(value) ? value[key] : undefined;
}

export function validateBasicYamlText(text, file = "<yaml>") {
  try {
    parseCanonicalYaml(text);
    return [];
  } catch (error) {
    const code = /duplicate key/.test(error.message) ? "YAML_DUPLICATE_KEY" : "YAML_PARSE";
    return [problem(code, file, error.message)];
  }
}

export function validateRequiredYamlFields(text, required, file = "<yaml>") {
  const issues = validateBasicYamlText(text, file);
  if (issues.length) return issues;
  const value = parseCanonicalYaml(text);
  const keys = new Set(Object.keys(value));
  for (const key of required) {
    if (!keys.has(key)) issues.push(problem("YAML_REQUIRED", file, `missing top-level key: ${key}`));
  }
  return issues;
}

function parseFrontmatter(text, file) {
  const issues = [];
  const lines = text.split(/\r?\n/);
  if (lines[0] !== "---") {
    return { values: {}, body: text, issues: [problem("SKILL_FRONTMATTER", file, "frontmatter must start on line 1")] };
  }
  const end = lines.indexOf("---", 1);
  if (end < 0) {
    return { values: {}, body: "", issues: [problem("SKILL_FRONTMATTER", file, "frontmatter closing delimiter is missing")] };
  }
  const values = {};
  for (let index = 1; index < end; index += 1) {
    const line = lines[index];
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const match = /^([a-z][a-z0-9-]*):\s*(.+)$/.exec(line);
    if (!match) {
      issues.push(problem("SKILL_FRONTMATTER", file, `unsupported frontmatter syntax on line ${index + 1}`));
      continue;
    }
    if (Object.hasOwn(values, match[1])) {
      issues.push(problem("SKILL_FRONTMATTER", file, `duplicate frontmatter key: ${match[1]}`));
    }
    values[match[1]] = match[2].replace(/^(["'])(.*)\1$/, "$2");
  }
  return { values, body: lines.slice(end + 1).join("\n"), issues };
}

export function validateSkillDirectory(skillDir, options = {}) {
  const skillFile = path.join(skillDir, "SKILL.md");
  const label = path.relative(options.root ?? process.cwd(), skillFile) || skillFile;
  if (!fs.existsSync(skillFile)) return [problem("SKILL_FILE", label, "SKILL.md is missing")];

  const text = readText(skillFile);
  const lines = text.split(/\r?\n/);
  const parsed = parseFrontmatter(text, label);
  const issues = [...parsed.issues];
  const allowedFields = new Set(["name", "description"]);

  for (const field of Object.keys(parsed.values)) {
    if (!allowedFields.has(field)) {
      issues.push(problem("SKILL_PORTABILITY", label, `canonical frontmatter field is not allowed: ${field}`));
    }
  }

  const name = parsed.values.name;
  const description = parsed.values.description;
  const folderName = path.basename(skillDir);
  if (!name) {
    issues.push(problem("SKILL_NAME", label, "name is required"));
  } else {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || name.length > 64) {
      issues.push(problem("SKILL_NAME", label, "name must be lowercase kebab-case and at most 64 characters"));
    }
    if (name !== folderName) issues.push(problem("SKILL_NAME", label, "name must match its parent directory"));
  }

  if (!description || description.length > 1024) {
    issues.push(problem("SKILL_DESCRIPTION", label, "description is required and must be at most 1024 characters"));
  } else {
    if (!/\bUse when\b/i.test(description)) issues.push(problem("SKILL_TRIGGER", label, "description must include 'Use when'"));
    if (!/\bDo not use when\b/i.test(description)) issues.push(problem("SKILL_NON_TRIGGER", label, "description must include 'Do not use when'"));
  }

  if (lines.length > 500) issues.push(problem("SKILL_LENGTH", label, "SKILL.md exceeds 500 lines"));
  for (const section of REQUIRED_SKILL_SECTIONS) {
    const count = countMatches(parsed.body, new RegExp(`^## ${escapeRegex(section)}\\s*$`, "gmi"));
    if (count !== 1) issues.push(problem("SKILL_SECTION", label, `section must appear exactly once: ${section}`));
  }

  if (/[A-Za-z]:[\\/]|~[\\/]|\\\\[^\s]+|(?:^|[\s`("'=])\/(?!\/)|(?:^|[\s`])\.(?:claude|agents)[\\/]/m.test(parsed.body)) {
    issues.push(problem("SKILL_PORTABILITY", label, "canonical instructions contain a platform or absolute path"));
  }

  const references = parsed.body.match(/references[\\/][A-Za-z0-9._/\\-]+/g) ?? [];
  for (const reference of new Set(references)) {
    if (reference.includes("\\")) {
      issues.push(problem("SKILL_REFERENCE", label, `reference must use forward slashes: ${reference}`));
      continue;
    }
    const resolved = path.resolve(skillDir, reference);
    const rootWithSeparator = `${path.resolve(skillDir)}${path.sep}`;
    const realRootWithSeparator = `${fs.realpathSync(skillDir)}${path.sep}`;
    if (!resolved.startsWith(rootWithSeparator)) {
      issues.push(problem("SKILL_REFERENCE", label, `reference escapes the Skill directory: ${reference}`));
      continue;
    }
    if (!fs.existsSync(resolved)) {
      issues.push(problem("SKILL_REFERENCE", label, `referenced file does not exist: ${reference}`));
      continue;
    }
    if (!fs.realpathSync(resolved).startsWith(realRootWithSeparator)) {
      issues.push(problem("SKILL_REFERENCE", label, `referenced file resolves outside the Skill directory: ${reference}`));
    }
  }

  const provenanceDir = path.join(skillDir, "references");
  const provenanceFiles = fs.existsSync(provenanceDir)
    ? fs.readdirSync(provenanceDir)
      .filter((name) => /^provenance-[a-z0-9-]+\.yaml$/.test(name))
      .map((name) => path.join(provenanceDir, name))
    : [];
  if (!provenanceFiles.length) {
    issues.push(problem("SKILL_PROVENANCE", label, "at least one references/provenance-<source-id>.yaml file is required"));
  } else if (!options.provenanceSchema) {
    issues.push(problem("SKILL_PROVENANCE", label, "provenance schema was not supplied to the validator"));
  } else {
    for (const provenanceFile of provenanceFiles) {
      issues.push(...validateReferenceProvenanceText(
        readText(provenanceFile),
        path.relative(options.root ?? process.cwd(), provenanceFile),
        options.provenanceSchema,
      ));
    }
  }

  return issues;
}

export function validateReferenceProvenanceText(text, file = "<provenance>", schema) {
  try {
    const value = parseCanonicalYaml(text);
    if (!schema) return [problem("PROVENANCE_SCHEMA", file, "reference provenance schema is required")];
    return validateJsonSchema(value, schema, file);
  } catch (error) {
    return [problem("YAML_PARSE", file, error.message)];
  }
}

export function validateMarkdownContract(text, required, kind, file) {
  const issues = [];
  for (const item of required) {
    const pattern = kind === "heading"
      ? new RegExp(`^## ${escapeRegex(item)}\\s*$`, "gmi")
      : new RegExp(`^- ${escapeRegex(item)}:`, "gmi");
    if (countMatches(text, pattern) !== 1) {
      issues.push(problem("MARKDOWN_CONTRACT", file, `${kind} must appear exactly once: ${item}`));
    }
  }
  return issues;
}

export function walkFiles(root) {
  if (!fs.existsSync(root)) return [];
  const result = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) result.push(...walkFiles(full));
    else result.push(full);
  }
  return result;
}

export function formatIssues(issues) {
  return issues.map((item) => `${item.code} ${item.file}: ${item.message}`).join("\n");
}

function countMatches(text, regex) {
  return [...text.matchAll(regex)].length;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
