import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCanonicalYaml } from "./lib/canonical-yaml.mjs";
import { validateJsonSchema, validateSupportedSchemaKeywords } from "./lib/json-schema.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
function load(relative, base = root) { return parseCanonicalYaml(fs.readFileSync(path.resolve(base, relative), "utf8")); }
export function validateBriefValue(value, file = "<brief>", schemaRoot = root) {
  const schema = JSON.parse(fs.readFileSync(path.join(schemaRoot, "schemas", "campaign-brief.schema.json"), "utf8"));
  const issues = [...validateJsonSchema(value, schema, file)];
  const blocking = value.issues?.some((item) => item.severity === "blocking") ?? false;
  if (blocking && value.status !== "blocked") issues.push({ code: "BRIEF_BLOCKING_STATUS", file });
  if (value.status === "blocked" && !blocking) issues.push({ code: "BRIEF_BLOCKED_WITHOUT_ISSUE", file });
  if (["needs-input", "needs-approval"].includes(value.status) && value.approval?.state !== "pending") issues.push({ code: "BRIEF_APPROVAL_STATE", file });
  if (value.status === "blocked" && !["pending", "rejected"].includes(value.approval?.state)) issues.push({ code: "BRIEF_APPROVAL_STATE", file });
  if (value.approval?.state === "rejected" && (!value.approval?.approved_by?.trim() || !value.approval?.approved_at)) issues.push({ code: "BRIEF_REJECTION_EVIDENCE", file });
  if (value.status === "approved") {
    if (value.approval?.state !== "approved") issues.push({ code: "BRIEF_APPROVAL_STATE", file });
    if (!value.approval?.approved_by?.trim() || !value.approval?.approved_at) issues.push({ code: "BRIEF_APPROVAL_EVIDENCE", file });
  }
  if (value.created_at && value.updated_at && Date.parse(value.updated_at) < Date.parse(value.created_at)) issues.push({ code: "BRIEF_TIMESTAMP_ORDER", file });
  return issues;
}
export function validateContextValue(value, schemaName, file = "<context>", schemaRoot = root) {
  const schema = JSON.parse(fs.readFileSync(path.join(schemaRoot, "schemas", schemaName), "utf8"));
  const issues = [...validateJsonSchema(value, schema, file)];
  if (schemaName === "offer-context.schema.json" && value.starts_at && value.ends_at && Date.parse(value.starts_at) >= Date.parse(value.ends_at)) issues.push({ code: "OFFER_TIME_ORDER", file });
  if (schemaName === "product-context.schema.json" && value.claims) {
    const ids = value.claims.map((claim) => claim.claim_id);
    if (new Set(ids).size !== ids.length) issues.push({ code: "PRODUCT_DUPLICATE_CLAIM_ID", file });
  }
  return issues;
}
export function validateBriefFile(file, schemaRoot = root) { return validateBriefValue(parseCanonicalYaml(fs.readFileSync(file, "utf8")), file, schemaRoot); }
export function validateBriefBundle(files, schemaRoot = root) {
  const brief = parseCanonicalYaml(fs.readFileSync(files.brief, "utf8"));
  const issues = validateBriefValue(brief, files.brief, schemaRoot);
  const brand = files.brand ? parseCanonicalYaml(fs.readFileSync(files.brand, "utf8")) : null;
  const customer = files.customer ? parseCanonicalYaml(fs.readFileSync(files.customer, "utf8")) : null;
  const products = (files.products ?? []).map((file) => parseCanonicalYaml(fs.readFileSync(file, "utf8")));
  const offer = files.offer ? parseCanonicalYaml(fs.readFileSync(files.offer, "utf8")) : null;
  if (brand) issues.push(...validateContextValue(brand, "brand-context.schema.json", files.brand, schemaRoot));
  if (customer) issues.push(...validateContextValue(customer, "customer-insight.schema.json", files.customer, schemaRoot));
  products.forEach((product, index) => issues.push(...validateContextValue(product, "product-context.schema.json", files.products[index], schemaRoot)));
  if (offer) issues.push(...validateContextValue(offer, "offer-context.schema.json", files.offer, schemaRoot));
  if (!brand || brand.brand_id !== brief.brand_ref) issues.push({ code: "BRIEF_BRAND_REF", file: files.brief });
  if (!customer || customer.audience_id !== brief.customer_ref) issues.push({ code: "BRIEF_CUSTOMER_REF", file: files.brief });
  const productIds = new Set(products.map((item) => item.product_id));
  for (const id of brief.product_refs ?? []) if (!productIds.has(id)) issues.push({ code: "BRIEF_PRODUCT_REF", file: files.brief });
  if (brief.offer_ref !== null && (!offer || offer.offer_id !== brief.offer_ref)) issues.push({ code: "BRIEF_OFFER_REF", file: files.brief });
  return issues;
}
export function runBriefTests() {
  const manifest = load("fixtures/brief/cases.yaml");
  let count = 0;
  for (const item of manifest.cases) {
    const schema = JSON.parse(fs.readFileSync(path.join(root, item.schema), "utf8"));
    if (validateSupportedSchemaKeywords(schema, item.schema).length) throw new Error(`${item.id}: schema uses unsupported keywords`);
    const value = load(item.file);
    const issues = item.schema.endsWith("campaign-brief.schema.json") ? validateBriefValue(value, item.file) : validateContextValue(value, path.basename(item.schema), item.file);
    if (item.expected === "pass" && issues.length) throw new Error(`${item.id}: expected pass, got ${issues.map((entry) => entry.code).join(", ")}`);
    if (item.expected === "fail" && !issues.some((entry) => entry.code === item.expected_code)) throw new Error(`${item.id}: expected ${item.expected_code}, got ${issues.map((entry) => entry.code).join(", ") || "no issues"}`);
    count += 1;
  }
  const brief = load("fixtures/brief/valid/campaign-brief-promotion.yaml");
  const probes = [
    [{ ...brief, status: "approved", approval: { ...brief.approval, state: "approved", approved_by: " ", approved_at: "2026-07-23T02:00:00+08:00" } }, "BRIEF_APPROVAL_EVIDENCE"],
    [{ ...brief, status: "blocked" }, "BRIEF_BLOCKED_WITHOUT_ISSUE"],
    [{ ...brief, approval: { ...brief.approval, state: "approved", approved_by: "owner", approved_at: "2026-07-23T02:00:00+08:00" } }, "BRIEF_APPROVAL_STATE"],
  ];
  for (const [value, code] of probes) if (!validateBriefValue(value).some((issue) => issue.code === code)) throw new Error(`gate probe did not detect ${code}`);
  const product = load("fixtures/brief/valid/product-context.yaml");
  const duplicate = { ...product, claims: [...product.claims, { ...product.claims[0], statement: "Another statement" }] };
  if (!validateContextValue(duplicate, "product-context.schema.json").some((issue) => issue.code === "PRODUCT_DUPLICATE_CLAIM_ID")) throw new Error("duplicate claim ID probe was not detected");
  const bundleIssues = validateBriefBundle({ brief: path.join(root, "fixtures/brief/valid/campaign-brief-promotion.yaml"), brand: path.join(root, "fixtures/brief/valid/brand-context.yaml"), customer: path.join(root, "fixtures/brief/valid/customer-insight.yaml"), products: [path.join(root, "fixtures/brief/valid/product-context.yaml")], offer: path.join(root, "fixtures/brief/valid/offer-context.yaml") });
  if (bundleIssues.length) throw new Error(`valid bundle failed: ${bundleIssues.map((issue) => issue.code).join(", ")}`);
  console.log(`PASS Brief fixtures: ${count}`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) runBriefTests();
