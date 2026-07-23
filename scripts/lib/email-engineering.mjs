import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import mjml2html from "mjml";
import { parseCanonicalYaml } from "./canonical-yaml.mjs";
import { renderPromotionalHero } from "../../components/email/render-promotional-hero.mjs";
import { validateJsonSchema } from "./json-schema.mjs";

export const SENTINELS = Object.freeze(Object.fromEntries([
  "SHOP_NAME", "SHOP_ADDRESS1", "SHOP_CITY", "SHOP_PROVINCE", "SHOP_ZIP",
  "SHOP_COUNTRY", "UNSUBSCRIBE_URL", "OPEN_TRACKING",
].map((id) => [id, `__SHOPIFY_LIQUID_${id}__`])));

export const LIQUID = Object.freeze({
  SHOP_NAME: "{{ shop.name }}",
  SHOP_ADDRESS1: "{{ shop.address.address1 }}",
  SHOP_CITY: "{{ shop.address.city }}",
  SHOP_PROVINCE: "{{ shop.address.province }}",
  SHOP_ZIP: "{{ shop.address.zip }}",
  SHOP_COUNTRY: "{{ shop.address.country }}",
  UNSUBSCRIBE_URL: "{{ unsubscribe_url }}",
  OPEN_TRACKING: "{{ open_tracking }}",
});

export const PREVIEW = Object.freeze({
  SHOP_NAME: "Example Shop", SHOP_ADDRESS1: "123 Example Street", SHOP_CITY: "Hong Kong",
  SHOP_PROVINCE: "Hong Kong", SHOP_ZIP: "000000", SHOP_COUNTRY: "Hong Kong",
  UNSUBSCRIBE_URL: "https://example.com/unsubscribe", OPEN_TRACKING: "<!-- open tracking -->",
});

export const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");
export const objectHash = (value) => sha256(JSON.stringify(value));
export const readYaml = (file) => parseCanonicalYaml(fs.readFileSync(file, "utf8"));
export const replaceSentinels = (html, replacements) => Object.entries(SENTINELS)
  .reduce((result, [id, marker]) => result.replaceAll(marker, replacements[id]), html);
export const count = (text, needle) => text.split(needle).length - 1;
export function validateMjmlSource(source) { if (/<mj-include\b/i.test(source)) throw new Error("BUILD_INCLUDE_PROHIBITED"); }
export const relative = (root, file) => path.relative(root, file).replaceAll("\\", "/");
export function resolveWithin(root, file) { const base = path.resolve(root), target = path.resolve(base, file); if (target !== base && !target.startsWith(`${base}${path.sep}`)) throw new Error("BUILD_PATH_ESCAPE"); const realBase = fs.realpathSync.native(base); let probe = target; while (!fs.existsSync(probe)) { const parent = path.dirname(probe); if (parent === probe) throw new Error("BUILD_PATH_ESCAPE"); probe = parent; } const realProbe = fs.realpathSync.native(probe); if (realProbe !== realBase && !realProbe.startsWith(`${realBase}${path.sep}`)) throw new Error("BUILD_PATH_ESCAPE"); return target; }

export async function compileRequest(root, requestFile) {
  requestFile = resolveWithin(root, requestFile);
  const request = readYaml(requestFile);
  const requestSchema = JSON.parse(fs.readFileSync(path.join(root, "schemas/email-build-request.schema.json"), "utf8"));
  const requestIssues = validateJsonSchema(request, requestSchema, relative(root, requestFile));
  if (requestIssues.length) throw new Error(`BUILD_REQUEST_SCHEMA:${requestIssues.map((x) => x.code).join(",")}`);
  const resolve = (file) => resolveWithin(root, file);
  const loaded = {
    request,
    content: readYaml(resolve(request.content.path)),
    design: readYaml(resolve(request.design.path)),
    strategy: readYaml(resolve(request.sources.strategy)),
    directions: readYaml(resolve(request.sources.directions)),
    brand: readYaml(resolve(request.sources.brand)),
    offer: readYaml(resolve(request.sources.offer)),
    assets: readYaml(resolve(request.sources.assets)),
    engineeringAssets: readYaml(resolve(request.engineering_assets.path)),
    profile: readYaml(resolve(request.liquid_profile)),
  };
  const assetSchema = JSON.parse(fs.readFileSync(path.join(root, "schemas/email-engineering-assets.schema.json"), "utf8"));
  const assetIssues = validateJsonSchema(loaded.engineeringAssets, assetSchema, request.sources.engineering_assets);
  if (assetIssues.length) throw new Error(`BUILD_ASSET_SCHEMA:${assetIssues.map((x) => x.code).join(",")}`);
  if (loaded.engineeringAssets.approval?.state !== "approved") throw new Error("BUILD_ASSET_MAPPING_NOT_APPROVED");
  if (loaded.engineeringAssets.source_asset_context?.sha256 !== objectHash(loaded.assets) || loaded.engineeringAssets.source_strategy?.sha256 !== objectHash(loaded.strategy)) throw new Error("BUILD_ASSET_MAPPING_SOURCE_DRIFT");
  if (new Set(loaded.engineeringAssets.assets.map((x) => x.asset_id)).size !== loaded.engineeringAssets.assets.length || new Set(loaded.engineeringAssets.destinations.map((x) => x.destination_ref)).size !== loaded.engineeringAssets.destinations.length) throw new Error("BUILD_ASSET_MAPPING_DUPLICATE");
  const profileSchema = JSON.parse(fs.readFileSync(path.join(root, "schemas/shopify-liquid-profile.schema.json"), "utf8"));
  const profileIssues = validateJsonSchema(loaded.profile, profileSchema, request.liquid_profile);
  if (profileIssues.length) throw new Error(`BUILD_PROFILE_SCHEMA:${profileIssues.map((x) => x.code).join(",")}`);
  if (request.content.artifact_id !== loaded.content.artifact_id || request.content.version !== loaded.content.version) throw new Error("BUILD_CONTENT_IDENTITY_DRIFT");
  if (request.design.artifact_id !== loaded.design.artifact_id || request.design.version !== loaded.design.version) throw new Error("BUILD_DESIGN_IDENTITY_DRIFT");
  if (request.engineering_assets.artifact_id !== loaded.engineeringAssets.artifact_id || request.engineering_assets.version !== loaded.engineeringAssets.version || request.engineering_assets.sha256 !== objectHash(loaded.engineeringAssets)) throw new Error("BUILD_ASSET_MAPPING_IDENTITY_DRIFT");
  if (objectHash(loaded.content) !== request.content.sha256) throw new Error("BUILD_CONTENT_HASH_DRIFT");
  if (objectHash(loaded.design) !== request.design.sha256) throw new Error("BUILD_DESIGN_HASH_DRIFT");
  if (loaded.content.status !== "approved" || loaded.content.approval?.state !== "approved") throw new Error("BUILD_CONTENT_NOT_APPROVED");
  if (loaded.design.status !== "approved" || loaded.design.approval?.state !== "approved") throw new Error("BUILD_DESIGN_NOT_APPROVED");
  if (new Set([request.campaign_id, loaded.content.campaign_id, loaded.design.campaign_id, loaded.engineeringAssets.campaign_id]).size !== 1) throw new Error("BUILD_CAMPAIGN_MISMATCH");
  if (request.liquid_context !== loaded.profile.context) throw new Error("BUILD_LIQUID_CONTEXT_MISMATCH");
  const upstreamLocks = [[loaded.content.source_strategy,loaded.strategy],[loaded.content.source_directions,loaded.directions],[loaded.content.source_design,loaded.design],[loaded.content.source_brand,loaded.brand],[loaded.content.source_offer,loaded.offer],[loaded.content.source_asset_context,loaded.assets]];
  if (upstreamLocks.some(([lock, source]) => lock?.sha256 !== objectHash(source))) throw new Error("BUILD_UPSTREAM_HASH_DRIFT");

  const mjml = renderPromotionalHero({
    content: loaded.content, design: loaded.design,
    engineeringAssets: loaded.engineeringAssets, sentinels: { ...SENTINELS, OPEN_TRACKING: request.open_tracking_enabled ? SENTINELS.OPEN_TRACKING : "" },
  });
  validateMjmlSource(mjml);
  const activeSentinels = Object.fromEntries(Object.entries(SENTINELS).filter(([id]) => id !== "OPEN_TRACKING" || request.open_tracking_enabled));
  const sourceCounts = Object.fromEntries(Object.entries(activeSentinels).map(([id, marker]) => [id, count(mjml, marker)]));
  const compiled = await mjml2html(mjml, { validationLevel: "strict", minify: false, filePath: requestFile });
  if (compiled.errors.length) throw new Error(`MJML_COMPILE: ${compiled.errors.map((e) => e.formattedMessage).join(" | ")}`);
  const compiledCounts = Object.fromEntries(Object.entries(activeSentinels).map(([id, marker]) => [id, count(compiled.html, marker)]));
  for (const id of Object.keys(activeSentinels)) if (sourceCounts[id] !== compiledCounts[id]) throw new Error(`BUILD_SENTINEL_DRIFT:${id}`);
  const liquidHtml = replaceSentinels(compiled.html, LIQUID);
  const previewHtml = replaceSentinels(compiled.html, PREVIEW);
  return { ...loaded, mjml, html: compiled.html, liquidHtml, previewHtml, sourceCounts, compiledCounts, activeSentinels };
}

export function liquidTokens(html) {
  return [...html.matchAll(/{{\s*([^{}]+?)\s*}}/g)].map((match) => match[1].trim());
}

export function staticEngineeringIssues(bundle) {
  const issues = [], add = (code, message) => issues.push({ code, message });
  const { liquidHtml: html, profile, request, content } = bundle;
  for (const id of Object.keys(bundle.activeSentinels ?? SENTINELS)) if (bundle.sourceCounts?.[id] !== bundle.compiledCounts?.[id]) add("ENGINEERING_SENTINEL_PARITY", id);
  const bytes = Buffer.byteLength(html);
  if (bytes > profile.max_output_bytes) add("ENGINEERING_SIZE_LIMIT", `${bytes} exceeds ${profile.max_output_bytes}`);
  const tokens = liquidTokens(html);
  for (const token of tokens) if (!profile.allowed_outputs.includes(token)) add("ENGINEERING_LIQUID_DISALLOWED", token);
  if ((html.match(/{%/g) ?? []).length) add("ENGINEERING_LIQUID_TAG", "Liquid tags are not allowed by profile");
  if (Object.values(SENTINELS).some((marker) => html.includes(marker))) add("ENGINEERING_SENTINEL_UNRESOLVED", "Unresolved sentinel");
  const unsubscribeCount = count(html, "{{ unsubscribe_url }}") + count(html, "{{ unsubscribe_link }}");
  if (unsubscribeCount !== 1) add("ENGINEERING_UNSUBSCRIBE_COUNT", `Expected 1, found ${unsubscribeCount}`);
  const trackingCount = count(html, "{{ open_tracking }}");
  if (request.open_tracking_enabled ? trackingCount !== 1 : trackingCount !== 0) add("ENGINEERING_OPEN_TRACKING", `Expected ${request.open_tracking_enabled ? 1 : 0}, found ${trackingCount}`);
  if (!/<a\b[^>]*href="{{ unsubscribe_url }}"[^>]*>\s*Unsubscribe\s*<\/a>/i.test(html)) add("ENGINEERING_UNSUBSCRIBE_PLACEMENT", "unsubscribe_url must be the Unsubscribe anchor href");
  if (request.open_tracking_enabled && !/<\/tr>\s*{{ open_tracking }}\s*<\/tbody>/i.test(html)) add("ENGINEERING_TRACKING_PLACEMENT", "open_tracking must be a footer body token");
  for (const token of new Set(tokens.filter((x) => x.startsWith("shop.")))) { const marker=`{{ ${token} }}`; let offset=0, occurrence=0; while ((offset=html.indexOf(marker,offset)) >= 0) { occurrence++; const left=html.lastIndexOf("<",offset), right=html.lastIndexOf(">",offset); if (left > right) add("ENGINEERING_SHOP_TOKEN_PLACEMENT", `${token}#${occurrence}`); offset += marker.length; } }
  if (!/^<!doctype html>/i.test(html.trim())) add("ENGINEERING_DOCTYPE", "Missing doctype");
  if (!/<html[^>]+lang="en"/i.test(html)) add("ENGINEERING_LANG", "Missing HTML language");
  if (!/<meta[^>]+name="viewport"/i.test(html)) add("ENGINEERING_VIEWPORT", "Missing viewport");
  if ((html.match(/<h1\b/gi) ?? []).length !== 1) add("ENGINEERING_SEMANTIC_HEADING", "Expected exactly one H1");
  if (!/<table[\s>]/i.test(html)) add("ENGINEERING_TABLE_LAYOUT", "No table layout");
  if (!/\[if mso\]/i.test(html)) add("ENGINEERING_OUTLOOK_FALLBACK", "No Outlook conditional markup");
  if (!/@media/i.test(html)) add("ENGINEERING_MEDIA_QUERY", "No mobile media query");
  if (/<(?:script|iframe|form)\b/i.test(html)) add("ENGINEERING_UNSAFE_ELEMENT", "Unsafe element");
  if (/display\s*:\s*(?:flex|grid)|position\s*:\s*fixed|var\(--/i.test(html)) add("ENGINEERING_UNSUPPORTED_CSS", "Risky CSS primitive");
  const imgTags = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  if (imgTags.length !== content.modules.filter((m) => m.image_alt?.mode === "informative").length) add("ENGINEERING_IMAGE_COUNT", "Image count differs from Content");
  if (imgTags.some((tag) => !/\balt="[^"]+"/i.test(tag))) add("ENGINEERING_ALT", "Informative image missing alt");
  const decode = (value) => value.replaceAll("&quot;",`"`).replaceAll("&#39;",`'`).replaceAll("&lt;","<").replaceAll("&gt;",">").replaceAll("&amp;","&");
  const actualAlts = imgTags.map((tag) => decode(tag.match(/\balt="([^"]*)"/i)?.[1] ?? ""));
  const expectedAlts = content.modules.filter((m) => m.image_alt?.mode === "informative").map((m) => m.image_alt.text);
  if (JSON.stringify(actualAlts) !== JSON.stringify(expectedAlts)) add("ENGINEERING_ALT_PARITY", "Rendered Alt Text differs from approved Content");
  const actualSources = imgTags.map((tag) => decode(tag.match(/\bsrc="([^"]*)"/i)?.[1] ?? ""));
  const assetMap = new Map(bundle.engineeringAssets.assets.map((asset) => [asset.asset_id, asset.src]));
  const expectedSources = content.modules.filter((m) => m.image_alt?.mode === "informative").map((m) => assetMap.get(m.image_alt.asset_ref));
  if (JSON.stringify(actualSources) !== JSON.stringify(expectedSources)) add("ENGINEERING_IMAGE_SOURCE_PARITY", "Rendered image source differs from approved mapping");
  const hrefs = [...html.matchAll(/href="([^"]+)"/gi)].map((m) => m[1]);
  for (const href of hrefs) if (!/^https:\/\//.test(href) && !href.includes("{{ unsubscribe_url }}")) add("ENGINEERING_LINK", href);
  if (bytes > 102400) issues.push({ code: "ENGINEERING_GMAIL_CLIP_WARNING", message: `${bytes} exceeds 102400`, severity: "warning" });
  return issues;
}

export function expectedArtifacts(bundle) {
  return { "email.mjml": bundle.mjml, "email.html": bundle.html, "email.html.liquid": bundle.liquidHtml, "email.preview.html": bundle.previewHtml };
}

export function prepareBuild(root, requestFile, bundle) {
  requestFile = resolveWithin(root, requestFile);
  const outputDir = resolveWithin(root, bundle.request.output_dir);
  const artifacts = expectedArtifacts(bundle);
  const issues = staticEngineeringIssues(bundle);
  if (issues.some((item) => item.severity !== "warning")) throw new Error(`ENGINEERING_QA: ${issues.map((i) => i.code).join(",")}`);
  const inputPaths = [requestFile, bundle.request.content.path, bundle.request.design.path, bundle.request.engineering_assets.path, ...Object.values(bundle.request.sources), bundle.request.liquid_profile].map((file) => resolveWithin(root, file));
  const checks = ["approved-content-lock", "approved-design-lock", "mjml-strict-compile", "liquid-sentinel-parity", "shopify-liquid-allowlist", "required-unsubscribe", "required-open-tracking", "html-size-limit", "image-alt-parity", "safe-links", "email-structure", "risky-css-baseline", "liquid-placement", "semantic-heading"];
  const tokens = liquidTokens(bundle.liquidHtml);
  const manifest = {
    schema_version: "0.1.0", artifact_id: `BUILD-${bundle.request.build_id.toUpperCase()}`, artifact_type: "email-build-manifest",
    campaign_id: bundle.request.campaign_id, build_id: bundle.request.build_id, created_at: bundle.request.created_at,
    builder_version: "0.1.0", compiler: { name: "mjml", version: "5.4.0" },
    inputs: inputPaths.map((file) => ({ path: relative(root, file), sha256: sha256(fs.readFileSync(file)) })),
    configuration: { validation_level: "strict", minify: false, allow_includes: false, liquid_context: bundle.request.liquid_context, open_tracking_enabled: bundle.request.open_tracking_enabled },
    sentinels: Object.entries(bundle.activeSentinels).map(([id, placeholder]) => ({ id, placeholder, placement: id === "UNSUBSCRIBE_URL" ? "href" : id === "OPEN_TRACKING" ? "raw-body" : "text", source_count: bundle.sourceCounts[id], compiled_count: bundle.compiledCounts[id] })),
    liquid_tokens: [...new Set(tokens)].map((expression) => ({ expression, count: tokens.filter((x) => x === expression).length, profile_entry: expression })),
    outputs: Object.entries(artifacts).map(([name, value]) => ({ path: relative(root, path.join(outputDir, name)), bytes: Buffer.byteLength(value), sha256: sha256(value) })),
    checks: checks.map((id) => ({ id, result: "pass", evidence: "deterministic build validator" })),
    warnings: issues.filter((item) => item.severity === "warning").map((item) => `${item.code}: ${item.message}`),
  };
  return { outputDir, artifacts, manifest };
}

export function writeBuild(root, requestFile, bundle) {
  const prepared = prepareBuild(root, requestFile, bundle);
  fs.mkdirSync(prepared.outputDir, { recursive: true });
  for (const [name, value] of Object.entries(prepared.artifacts)) fs.writeFileSync(path.join(prepared.outputDir, name), value, "utf8");
  fs.writeFileSync(path.join(prepared.outputDir, "build-manifest.json"), `${JSON.stringify(prepared.manifest, null, 2)}\n`);
  return prepared.manifest;
}