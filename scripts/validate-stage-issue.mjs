import path from "node:path";
import { validateStageIssueBundle } from "./test-strategy.mjs";

const args = process.argv.slice(2);
function one(flag) { const index = args.indexOf(flag); return index >= 0 ? args[index + 1] : null; }
function many(flag) { const values = []; for (let index = 0; index < args.length; index += 1) if (args[index] === flag) values.push(args[index + 1]); return values; }
const file = one("--file");
const sources = many("--source");
if (!file || !sources.length) {
  console.error("Usage: node scripts/validate-stage-issue.mjs --file <stage-issue.yaml> --source <artifact.yaml> [--source <artifact.yaml>]");
  process.exitCode = 2;
} else {
  const issues = validateStageIssueBundle(path.resolve(file), sources.map((entry) => path.resolve(entry)));
  if (issues.length) {
    for (const issue of issues) console.error(`${issue.code} ${issue.file}: ${issue.message ?? "validation failed"}`);
    process.exitCode = 1;
  } else console.log(`PASS Stage Issue: ${path.resolve(file)}`);
}
