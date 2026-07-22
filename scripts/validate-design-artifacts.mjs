import path from "node:path";
import { validateDesignBundle } from "./test-design.mjs";
const args = process.argv.slice(2); const one = (flag) => { const index = args.indexOf(flag); return index >= 0 ? args[index + 1] : null; };
const files = { strategy: one("--strategy"), directions: one("--directions"), design: one("--design"), brand: one("--brand") };
if (Object.values(files).some((value) => !value)) { console.error("Usage: node scripts/validate-design-artifacts.mjs --strategy <strategy.yaml> --directions <directions.yaml> --design <design.yaml> --brand <brand.yaml>"); process.exitCode = 2; }
else { for (const key of Object.keys(files)) files[key] = path.resolve(files[key]); const issues = validateDesignBundle(files); if (issues.length) { for (const item of issues) console.error(`${item.code} ${item.file}: ${item.message}`); process.exitCode = 1; } else console.log(`PASS Design artifacts: ${files.design}`); }
