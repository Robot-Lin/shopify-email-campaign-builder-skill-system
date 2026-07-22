import path from "node:path";
import { validateBriefBundle } from "./test-brief.mjs";
const args = process.argv.slice(2);
function one(flag) { const index = args.indexOf(flag); return index >= 0 ? args[index + 1] : null; }
function many(flag) { const values = []; for (let index = 0; index < args.length; index += 1) if (args[index] === flag) values.push(args[index + 1]); return values; }
const files = { brief: one("--file"), brand: one("--brand"), customer: one("--customer"), products: many("--product"), offer: one("--offer") };
if (!files.brief || !files.brand || !files.customer || !files.products.length) {
  console.error("Usage: node scripts/validate-brief-artifact.mjs --file <brief.yaml> --brand <brand.yaml> --customer <customer.yaml> --product <product.yaml> [--product <product.yaml>] [--offer <offer.yaml>]");
  process.exitCode = 2;
} else {
  for (const key of ["brief", "brand", "customer", "offer"]) if (files[key]) files[key] = path.resolve(files[key]);
  files.products = files.products.map((file) => path.resolve(file));
  const issues = validateBriefBundle(files);
  if (issues.length) {
    for (const issue of issues) console.error(`${issue.code} ${issue.file}: ${issue.message ?? "behavioral invariant failed"}`);
    process.exitCode = 1;
  } else console.log(`PASS Campaign Brief bundle: ${files.brief}`);
}
