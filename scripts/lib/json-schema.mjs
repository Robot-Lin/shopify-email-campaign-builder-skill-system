const SUPPORTED_KEYWORDS = new Set([
  "$schema", "$id", "$ref", "$defs", "title", "type", "const", "enum",
  "properties", "required", "additionalProperties", "items", "minItems",
  "uniqueItems", "minLength", "maxLength", "pattern", "format", "minimum",
  "maximum", "allOf", "oneOf", "if", "then", "else",
]);

export function validateSupportedSchemaKeywords(schema, file = "<schema>") {
  const issues = [];
  walkSchema(schema, "$", file, issues);
  return issues;
}

function walkSchema(schema, pointer, file, issues) {
  if (!schema || typeof schema !== "object" || Array.isArray(schema)) return;
  for (const key of Object.keys(schema)) {
    if (!SUPPORTED_KEYWORDS.has(key)) {
      issues.push(issue("SCHEMA_KEYWORD", file, pointer, `unsupported keyword: ${key}`));
    }
  }
  if (schema.properties) {
    for (const [key, value] of Object.entries(schema.properties)) walkSchema(value, `${pointer}/properties/${key}`, file, issues);
  }
  if (schema.$defs) {
    for (const [key, value] of Object.entries(schema.$defs)) walkSchema(value, `${pointer}/$defs/${key}`, file, issues);
  }
  if (schema.items) walkSchema(schema.items, `${pointer}/items`, file, issues);
  for (const keyword of ["allOf", "oneOf"]) {
    if (Array.isArray(schema[keyword])) schema[keyword].forEach((value, index) => walkSchema(value, `${pointer}/${keyword}/${index}`, file, issues));
  }
  for (const keyword of ["if", "then", "else"]) {
    if (schema[keyword]) walkSchema(schema[keyword], `${pointer}/${keyword}`, file, issues);
  }
}

export function validateJsonSchema(value, schema, file = "<value>") {
  const issues = [];
  evaluate(value, schema, schema, "$", file, issues);
  return issues;
}

function evaluate(value, schema, root, pointer, file, issues) {
  if (!schema || typeof schema !== "object") return;
  if (schema.$ref) {
    const resolved = resolveRef(root, schema.$ref);
    if (!resolved) {
      issues.push(issue("SCHEMA_REF", file, pointer, `unresolved reference: ${schema.$ref}`));
      return;
    }
    evaluate(value, resolved, root, pointer, file, issues);
    return;
  }

  if (schema.allOf) schema.allOf.forEach((entry) => evaluate(value, entry, root, pointer, file, issues));
  if (schema.oneOf) {
    const passing = schema.oneOf.filter((entry) => {
      const branchIssues = [];
      evaluate(value, entry, root, pointer, file, branchIssues);
      return branchIssues.length === 0;
    });
    if (passing.length !== 1) issues.push(issue("SCHEMA_ONE_OF", file, pointer, "must match exactly one schema"));
  }
  if (schema.if) {
    const conditionIssues = [];
    evaluate(value, schema.if, root, pointer, file, conditionIssues);
    if (conditionIssues.length === 0 && schema.then) evaluate(value, schema.then, root, pointer, file, issues);
    if (conditionIssues.length > 0 && schema.else) evaluate(value, schema.else, root, pointer, file, issues);
  }

  if (Object.hasOwn(schema, "const") && !deepEqual(value, schema.const)) {
    issues.push(issue("SCHEMA_CONST", file, pointer, `must equal ${JSON.stringify(schema.const)}`));
  }
  if (schema.enum && !schema.enum.some((entry) => deepEqual(value, entry))) {
    issues.push(issue("SCHEMA_ENUM", file, pointer, `must be one of ${schema.enum.join(", ")}`));
  }

  if (schema.type && !matchesType(value, schema.type)) {
    issues.push(issue("SCHEMA_TYPE", file, pointer, `must have type ${JSON.stringify(schema.type)}`));
    return;
  }

  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      issues.push(issue("SCHEMA_MIN_LENGTH", file, pointer, `must have at least ${schema.minLength} characters`));
    }
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      issues.push(issue("SCHEMA_MAX_LENGTH", file, pointer, `must have at most ${schema.maxLength} characters`));
    }
    if (schema.pattern) {
      try {
        if (!new RegExp(schema.pattern, "u").test(value)) issues.push(issue("SCHEMA_PATTERN", file, pointer, `does not match ${schema.pattern}`));
      } catch (error) {
        issues.push(issue("SCHEMA_PATTERN_INVALID", file, pointer, error.message));
      }
    }
    if (schema.format && !matchesFormat(value, schema.format)) {
      issues.push(issue("SCHEMA_FORMAT", file, pointer, `is not a valid ${schema.format}`));
    }
  }

  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) issues.push(issue("SCHEMA_MINIMUM", file, pointer, `must be >= ${schema.minimum}`));
    if (schema.maximum !== undefined && value > schema.maximum) issues.push(issue("SCHEMA_MAXIMUM", file, pointer, `must be <= ${schema.maximum}`));
  }

  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) issues.push(issue("SCHEMA_MIN_ITEMS", file, pointer, `must contain at least ${schema.minItems} items`));
    if (schema.uniqueItems) {
      const serialized = value.map((entry) => stableStringify(entry));
      if (new Set(serialized).size !== serialized.length) issues.push(issue("SCHEMA_UNIQUE", file, pointer, "must contain unique items"));
    }
    if (schema.items) value.forEach((entry, index) => evaluate(entry, schema.items, root, `${pointer}/${index}`, file, issues));
  }

  if (isObject(value)) {
    if (schema.required) {
      for (const key of schema.required) {
        if (!Object.hasOwn(value, key)) issues.push(issue("SCHEMA_REQUIRED", file, `${pointer}/${key}`, "is required"));
      }
    }
    if (schema.properties) {
      for (const [key, propertySchema] of Object.entries(schema.properties)) {
        if (Object.hasOwn(value, key)) evaluate(value[key], propertySchema, root, `${pointer}/${key}`, file, issues);
      }
    }
    if (schema.additionalProperties === false && schema.properties) {
      for (const key of Object.keys(value)) {
        if (!Object.hasOwn(schema.properties, key)) issues.push(issue("SCHEMA_ADDITIONAL", file, `${pointer}/${key}`, "additional property is not allowed"));
      }
    }
  }
}

function resolveRef(root, reference) {
  if (!reference.startsWith("#/")) return null;
  return reference.slice(2).split("/").reduce((value, token) => value?.[token.replaceAll("~1", "/").replaceAll("~0", "~")], root);
}

function matchesType(value, expected) {
  const types = Array.isArray(expected) ? expected : [expected];
  return types.some((type) => {
    if (type === "null") return value === null;
    if (type === "array") return Array.isArray(value);
    if (type === "object") return isObject(value);
    if (type === "integer") return Number.isInteger(value);
    if (type === "number") return typeof value === "number" && Number.isFinite(value);
    return typeof value === type;
  });
}

function matchesFormat(value, format) {
  if (format === "date") {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.valueOf())
      && date.getUTCFullYear() === Number(match[1])
      && date.getUTCMonth() + 1 === Number(match[2])
      && date.getUTCDate() === Number(match[3]);
  }
  if (format === "date-time") {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|([+-])(\d{2}):(\d{2}))$/.exec(value);
    if (!match) return false;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    const second = Number(match[6]);
    const offsetHour = Number(match[8] ?? 0);
    const offsetMinute = Number(match[9] ?? 0);
    if (month < 1 || month > 12 || hour > 23 || minute > 59 || second > 59 || offsetHour > 23 || offsetMinute > 59) return false;
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    if (day < 1 || day > daysInMonth) return false;
    return !Number.isNaN(Date.parse(value));
  }
  if (format === "uri") {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && Boolean(url.hostname);
    } catch {
      return false;
    }
  }
  return true;
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function deepEqual(left, right) {
  return stableStringify(left) === stableStringify(right);
}

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (isObject(value)) return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
  return JSON.stringify(value);
}

function issue(code, file, pointer, message) {
  return { code, file: file.replaceAll("\\", "/"), message: `${pointer} ${message}` };
}
