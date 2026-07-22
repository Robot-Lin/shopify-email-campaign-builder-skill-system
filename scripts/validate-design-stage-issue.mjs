import path from "node:path";
import { validateDesignIssueBundle } from "./test-design.mjs";
const args = process.argv.slice(2); const one = (flag) => { const index = args.indexOf(flag); return index >= 0 ? args[index + 1] : null; }; const many = (flag) => args.flatMap((entry, index) => entry === flag ? [args[index + 1]] : []);
const file = one("--file"), sources = many("--source");
if (!file || !sources.length) { console.error("Usage: node scripts/validate-design-stage-issue.mjs --file <issue.yaml> --source <artifact.yaml> [--source <artifact.yaml>]"); process.exitCode = 2; }
else { const issues = validateDesignIssueBundle(path.resolve(file), sources.map((entry) => path.resolve(entry))); if (issues.length) { for (const item of issues) console.error(`${item.code} ${item.file}: ${item.message}`); process.exitCode = 1; } else console.log(`PASS Design Stage Issue: ${path.resolve(file)}`); }
