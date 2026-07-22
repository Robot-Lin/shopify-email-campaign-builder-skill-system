import path from "node:path";
import { validateStrategyBundle } from "./test-strategy.mjs";

const args = process.argv.slice(2);
function one(flag) { const index = args.indexOf(flag); return index >= 0 ? args[index + 1] : null; }
function many(flag) { const values = []; for (let index = 0; index < args.length; index += 1) if (args[index] === flag) values.push(args[index + 1]); return values; }
const files = { brief: one("--brief"), strategy: one("--strategy"), directions: one("--directions"), brand: one("--brand"), customer: one("--customer"), products: many("--product"), offer: one("--offer") };
if (!files.brief || !files.strategy || !files.directions || !files.brand || !files.customer || !files.products.length) {
  console.error("Usage: node scripts/validate-strategy-artifacts.mjs --brief <brief.yaml> --strategy <strategy.yaml> --directions <directions.yaml> --brand <brand.yaml> --customer <customer.yaml> --product <product.yaml> [--product <product.yaml>] [--offer <offer.yaml>]");
  process.exitCode = 2;
} else {
  for (const key of ["brief", "strategy", "directions", "brand", "customer", "offer"]) if (files[key]) files[key] = path.resolve(files[key]);
  files.products = files.products.map((file) => path.resolve(file));
  const issues = validateStrategyBundle(files);
  if (issues.length) {
    for (const issue of issues) console.error(`${issue.code} ${issue.file}: ${issue.message ?? "validation failed"}`);
    process.exitCode = 1;
  } else console.log(`PASS Strategy artifacts: ${files.strategy}`);
}
