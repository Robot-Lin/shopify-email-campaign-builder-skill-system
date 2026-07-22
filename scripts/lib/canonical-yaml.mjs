export class CanonicalYamlError extends Error {
  constructor(message, line) {
    super(line ? `line ${line}: ${message}` : message);
    this.name = "CanonicalYamlError";
  }
}

export function parseCanonicalYaml(text) {
  const records = [];
  const rawLines = text.replace(/^\uFEFF/, "").split(/\r?\n/);

  rawLines.forEach((raw, index) => {
    const line = index + 1;
    if (/\t/.test(raw)) throw new CanonicalYamlError("tabs are not allowed", line);
    if (/[ \t]+$/.test(raw)) throw new CanonicalYamlError("trailing whitespace is not allowed", line);
    if (!raw.trim() || /^\s*#/.test(raw)) return;
    const indent = /^ */.exec(raw)[0].length;
    if (indent % 2 !== 0) throw new CanonicalYamlError("indentation must use two-space increments", line);
    const content = raw.slice(indent);
    if (content === "---" || content === "...") {
      throw new CanonicalYamlError("document markers are not allowed in project YAML", line);
    }
    if (/^[&*!]|^(?:<<):/.test(content)) {
      throw new CanonicalYamlError("anchors, aliases, tags, and merge keys are not allowed", line);
    }
    records.push({ indent, content, line });
  });

  if (!records.length) throw new CanonicalYamlError("document is empty");
  if (records[0].indent !== 0) throw new CanonicalYamlError("root must start at indentation zero", records[0].line);

  const parsed = parseBlock(records, 0, 0);
  if (parsed.next !== records.length) {
    throw new CanonicalYamlError("unexpected trailing content", records[parsed.next].line);
  }
  return parsed.value;
}

function parseBlock(records, start, indent) {
  const record = records[start];
  if (!record || record.indent !== indent) {
    throw new CanonicalYamlError(`expected indentation ${indent}`, record?.line);
  }
  return record.content === "-" || record.content.startsWith("- ")
    ? parseSequence(records, start, indent)
    : parseMapping(records, start, indent);
}

function parseMapping(records, start, indent) {
  const result = {};
  let index = start;

  while (index < records.length) {
    const record = records[index];
    if (record.indent < indent) break;
    if (record.indent > indent) throw new CanonicalYamlError("unexpected indentation", record.line);
    if (record.content === "-" || record.content.startsWith("- ")) break;

    const entry = parseMappingEntry(record.content, record.line);
    if (Object.hasOwn(result, entry.key)) {
      throw new CanonicalYamlError(`duplicate key: ${entry.key}`, record.line);
    }
    index += 1;
    if (entry.rawValue === "") {
      const child = records[index];
      if (!child || child.indent !== indent + 2) {
        throw new CanonicalYamlError(`key ${entry.key} requires an indented value`, record.line);
      }
      const parsed = parseBlock(records, index, indent + 2);
      result[entry.key] = parsed.value;
      index = parsed.next;
    } else {
      result[entry.key] = parseScalar(entry.rawValue, record.line);
    }
  }

  return { value: result, next: index };
}

function parseSequence(records, start, indent) {
  const result = [];
  let index = start;

  while (index < records.length) {
    const record = records[index];
    if (record.indent < indent) break;
    if (record.indent > indent) throw new CanonicalYamlError("unexpected sequence indentation", record.line);
    if (!(record.content === "-" || record.content.startsWith("- "))) break;

    const rest = record.content === "-" ? "" : record.content.slice(2);
    index += 1;
    if (!rest) {
      const child = records[index];
      if (!child || child.indent !== indent + 2) {
        throw new CanonicalYamlError("sequence item requires an indented value", record.line);
      }
      const parsed = parseBlock(records, index, indent + 2);
      result.push(parsed.value);
      index = parsed.next;
      continue;
    }

    if (/^[A-Za-z_][A-Za-z0-9_-]*:(?:\s|$)/.test(rest)) {
      const item = {};
      const first = parseMappingEntry(rest, record.line);
      const virtualIndent = indent + 2;
      if (first.rawValue === "") {
        const child = records[index];
        if (!child || child.indent !== virtualIndent + 2) {
          throw new CanonicalYamlError(`key ${first.key} requires an indented value`, record.line);
        }
        const parsed = parseBlock(records, index, virtualIndent + 2);
        item[first.key] = parsed.value;
        index = parsed.next;
      } else {
        item[first.key] = parseScalar(first.rawValue, record.line);
      }
      if (records[index]?.indent === virtualIndent && !records[index].content.startsWith("- ")) {
        const continuation = parseMapping(records, index, virtualIndent);
        for (const [key, value] of Object.entries(continuation.value)) {
          if (Object.hasOwn(item, key)) {
            throw new CanonicalYamlError(`duplicate key: ${key}`, records[index].line);
          }
          item[key] = value;
        }
        index = continuation.next;
      }
      result.push(item);
    } else {
      result.push(parseScalar(rest, record.line));
    }
  }

  return { value: result, next: index };
}

function parseMappingEntry(content, line) {
  const match = /^([A-Za-z_][A-Za-z0-9_-]*):(?:\s*(.*))?$/.exec(content);
  if (!match) throw new CanonicalYamlError("expected an unquoted mapping key", line);
  return { key: match[1], rawValue: match[2] ?? "" };
}

function parseScalar(raw, line) {
  if (raw.startsWith('"')) {
    if (!raw.endsWith('"') || raw.length < 2) throw new CanonicalYamlError("unclosed double-quoted scalar", line);
    try {
      return JSON.parse(raw);
    } catch (error) {
      throw new CanonicalYamlError(`invalid double-quoted scalar: ${error.message}`, line);
    }
  }
  if (raw.startsWith("'")) {
    if (!raw.endsWith("'") || raw.length < 2) throw new CanonicalYamlError("unclosed single-quoted scalar", line);
    return raw.slice(1, -1).replaceAll("''", "'");
  }
  if (/^[&*!]/.test(raw) || /(?:^|\s)[&*!][A-Za-z0-9_-]+/.test(raw)) {
    throw new CanonicalYamlError("anchors, aliases, and tags are not allowed", line);
  }
  if (/^null$/i.test(raw) || raw === "~") return null;
  if (/^(true|false)$/i.test(raw)) return raw.toLowerCase() === "true";
  if (/^-?(?:0|[1-9]\d*)$/.test(raw)) return Number(raw);
  if (/^-?(?:0|[1-9]\d*)\.\d+$/.test(raw)) return Number(raw);
  if (raw.startsWith("[")) {
    if (!raw.endsWith("]")) throw new CanonicalYamlError("unclosed flow sequence", line);
    const inner = raw.slice(1, -1).trim();
    if (!inner) return [];
    const values = splitFlowSequence(inner, line).map((value) => value.trim());
    if (values.some((value) => /^[\[{]/.test(value))) {
      throw new CanonicalYamlError("nested flow collections are not allowed", line);
    }
    return values.map((value) => parseScalar(value, line));
  }
  if (/[\[\]{}]/.test(raw)) throw new CanonicalYamlError("flow collections must be balanced and sequences only", line);
  if (/^[>|]/.test(raw)) throw new CanonicalYamlError("block scalars are not allowed", line);
  if (/\s#/.test(raw)) throw new CanonicalYamlError("inline comments are not allowed; quote the value", line);
  if (/:[ \t]/.test(raw)) throw new CanonicalYamlError("plain scalars containing ': ' must be quoted", line);
  return raw;
}

function splitFlowSequence(text, line) {
  const result = [];
  let quote = null;
  let current = "";
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quote) {
      current += character;
      if (character === quote && text[index - 1] !== "\\") quote = null;
    } else if (character === '"' || character === "'") {
      quote = character;
      current += character;
    } else if (character === ",") {
      if (!current.trim()) throw new CanonicalYamlError("empty flow sequence item", line);
      result.push(current);
      current = "";
    } else {
      current += character;
    }
  }
  if (quote) throw new CanonicalYamlError("unclosed quote in flow sequence", line);
  if (!current.trim()) throw new CanonicalYamlError("empty flow sequence item", line);
  result.push(current);
  return result;
}
