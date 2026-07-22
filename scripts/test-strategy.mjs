import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCanonicalYaml } from "./lib/canonical-yaml.mjs";
import { validateJsonSchema, validateSupportedSchemaKeywords } from "./lib/json-schema.mjs";
import { validateBriefBundle } from "./test-brief.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SIGNATURES = {
  "verified-value-window": ["promotional-hero", "offer-led", "factual-offer", "offer-proof-action", "supporting", "product-clarity", "lead", "offer", "offer"],
  "product-editorial-launch": ["product-editorial", "product-proof-led", "feature-reveal", "story-tension-resolution", "supporting", "product-clarity", "secondary", "product-proof", "primary"],
  "maintainable-choice": ["feature-led-technical", "product-proof-led", "feature-reveal", "problem-feature-offer", "central", "technical-evidence", "close", "product-proof", "primary"],
  "confidence-guide": ["educational-guide", "decision-support-led", "reader-question", "question-steps-proof", "decision-point", "instructional-cues", "context", "eligibility", "offer"],
  "lifestyle-outcome": ["lifestyle-story", "lifestyle-outcome-led", "story-scene", "story-tension-resolution", "supporting", "lifestyle-context", "secondary", "lifestyle-scene", "primary"],
  "comparison-decision": ["product-comparison", "comparison-led", "comparison-frame", "comparison-criteria-choice", "decision-point", "comparison-support", "context", "comparison", "primary"],
  "educational-path": ["educational-guide", "education-led", "how-to-promise", "teach-apply-act", "closing", "instructional-cues", "none", "guide-step", "primary"],
};
const SIGNATURE_FIELDS = ["suggested_archetype", "message_emphasis_id", "opening_idea_id", "narrative_pattern_id", "proof_role_id", "imagery_role_id", "offer_role_id"];
const ASSERTION_TAGS = {
  framing: { "timely-choice": ["time-bound"], "evidence-led-confidence": ["feature-proof"], "problem-solution": ["feature-proof"], "comparison-decision": ["product-fit"], "education-first": ["education"] },
  angle: { "verified-value": ["verified-value"], "maintainable-choice": ["maintainability"], "selection-confidence": ["selection-confidence"], "feature-proof": ["feature-proof"], "lifestyle-outcome": ["lifestyle-outcome"], "guided-decision": ["eligibility-clarity"] },
  value: { "verified-value": ["verified-value"], maintainability: ["maintainability"], "selection-confidence": ["selection-confidence"], "product-fit": ["product-fit"], "ease-of-use": ["ease-of-use"], education: ["education"] },
  risk: { "eligibility-clarity": ["eligibility-clarity"], "terms-clarity": ["terms-clarity"], "limitation-clarity": ["limitation-clarity"], "return-policy": ["return-policy"] },
};
function validateSemanticBindings(strategy, claims, file) {
  const issues = [];
  const groups = [
    ["core_message", strategy.core_message?.framing_id, strategy.core_message?.assertion_refs, ASSERTION_TAGS.framing],
    ["campaign_angle", strategy.campaign_angle?.angle_id, strategy.campaign_angle?.assertion_refs, ASSERTION_TAGS.angle],
    ["primary_value_proposition", strategy.primary_value_proposition?.value_id, strategy.primary_value_proposition?.assertion_refs, ASSERTION_TAGS.value],
    ...((strategy.supporting_value_propositions ?? []).map((value, index) => [`supporting_value_propositions.${index}`, value.value_id, value.assertion_refs, ASSERTION_TAGS.value])),
    ["risk_reversal", strategy.risk_reversal?.risk_reversal_id, strategy.risk_reversal?.assertion_refs, ASSERTION_TAGS.risk],
  ];
  for (const [field, id, refs, map] of groups) {
    const available = new Set((refs ?? []).flatMap((ref) => claims.get(ref)?.assertion_tags ?? []));
    for (const required of map[id] ?? []) if (!available.has(required)) issues.push(problem("STRATEGY_ASSERTION_BINDING", file, `${field} ${id} lacks required semantic evidence tag ${required}`));
  }
  const sequence = strategy.offer_sequence;
  const sequenceClaims = (sequence?.assertion_refs ?? []).map((ref) => claims.get(ref)).filter(Boolean);
  const types = new Set(sequenceClaims.map((claim) => claim.source_type));
  const tags = new Set(sequenceClaims.flatMap((claim) => claim.assertion_tags ?? []));
  if (["product-then-offer", "offer-then-proof"].includes(sequence?.sequence_id) && !(types.has("product") && types.has("offer"))) issues.push(problem("STRATEGY_ASSERTION_BINDING", file, "offer sequence requires both Product and Offer evidence"));
  if (sequence?.sequence_id === "question-then-evidence" && !sequenceClaims.some((claim) => claim.role === "primary")) issues.push(problem("STRATEGY_ASSERTION_BINDING", file, "question sequence requires primary evidence"));
  if (sequence?.sequence_id === "comparison-then-choice" && !(tags.has("comparison-support") || tags.has("product-fit"))) issues.push(problem("STRATEGY_ASSERTION_BINDING", file, "comparison sequence lacks comparison evidence"));
  if (sequence?.sequence_id === "teach-then-act" && !tags.has("education")) issues.push(problem("STRATEGY_ASSERTION_BINDING", file, "education sequence lacks educational evidence"));
  return issues;
}
function parseFile(file) { return parseCanonicalYaml(fs.readFileSync(file, "utf8")); }
function load(relative) { return parseFile(path.join(root, relative)); }
function same(left, right) { return JSON.stringify(left) === JSON.stringify(right); }
function problem(code, file, message) { return { code, file, message }; }
function artifactToken(id, version) { return `${id}-v${version}`; }
function assertionGroups(strategy) { return [strategy.core_message, strategy.campaign_angle, strategy.primary_value_proposition, ...(strategy.supporting_value_propositions ?? []), strategy.offer_sequence, strategy.risk_reversal].filter(Boolean); }
function sourceToken(value) {
  const id = value.artifact_id ?? value.brand_id ?? value.product_id ?? value.audience_id ?? value.offer_id;
  return id && value.version ? artifactToken(id, value.version) : null;
}

export function validateStrategyValue(strategy, brief, contexts, file = "<strategy>", schemaRoot = root) {
  const schema = JSON.parse(fs.readFileSync(path.join(schemaRoot, "schemas", "message-strategy.schema.json"), "utf8"));
  const issues = [...validateJsonSchema(strategy, schema, file)];
  if (brief.status !== "approved" || brief.approval?.state !== "approved") issues.push(problem("STRATEGY_BRIEF_NOT_APPROVED", file, "source Brief is not approved"));
  if (strategy.campaign_id !== brief.campaign_id) issues.push(problem("STRATEGY_CAMPAIGN_MISMATCH", file, "campaign ID differs from Brief"));
  if (strategy.source_brief?.artifact_id !== brief.artifact_id || strategy.source_brief?.version !== brief.version || strategy.source_brief?.approved_by !== brief.approval?.approved_by || strategy.source_brief?.approved_at !== brief.approval?.approved_at) issues.push(problem("STRATEGY_SOURCE_BRIEF", file, "source Brief identity or approval evidence differs"));
  const expectedLock = { goal: brief.goal, primary_action: brief.primary_action, audience: brief.audience, customer_state: brief.customer_state, awareness_stage: brief.awareness_stage, customer_ref: brief.customer_ref, product_refs: brief.product_refs, offer_ref: brief.offer_ref, reason_to_send_now: brief.reason_to_send_now, primary_motivation: brief.primary_motivation, primary_objections: brief.primary_objections, proof: brief.proof, must_include: brief.must_include, prohibited_claims: brief.prohibited_claims, constraints: brief.constraints };
  if (!same(strategy.locked_brief, expectedLock)) issues.push(problem("STRATEGY_LOCKED_BRIEF_DRIFT", file, "locked Brief fields differ from approved Brief"));
  if (strategy.awareness_stage !== brief.awareness_stage || strategy.primary_motivation !== brief.primary_motivation || strategy.primary_cta?.intent !== brief.primary_action || !brief.primary_objections.includes(strategy.primary_barrier?.brief_objection)) issues.push(problem("STRATEGY_UPSTREAM_DRIFT", file, "awareness motivation barrier or primary action differs from Brief"));
  if (strategy.updated_at && strategy.created_at && Date.parse(strategy.updated_at) < Date.parse(strategy.created_at)) issues.push(problem("STRATEGY_TIMESTAMP_ORDER", file, "updated_at precedes created_at"));
  if (strategy.created_at && brief.approval?.approved_at && Date.parse(strategy.created_at) < Date.parse(brief.approval.approved_at)) issues.push(problem("STRATEGY_BEFORE_BRIEF_APPROVAL", file, "Strategy predates Brief approval"));
  if (["approved", "rejected"].includes(strategy.status) && strategy.approval?.approved_at && Date.parse(strategy.approval.approved_at) < Date.parse(strategy.created_at)) issues.push(problem("STRATEGY_APPROVAL_TIME", file, "approval event predates Strategy"));
  if (strategy.status === "needs-approval" && strategy.approval?.state !== "pending") issues.push(problem("STRATEGY_APPROVAL_STATE", file, "needs-approval requires pending approval"));
  if (strategy.status === "approved" && (strategy.approval?.state !== "approved" || !strategy.approval?.approved_by?.trim() || !strategy.approval?.approved_at)) issues.push(problem("STRATEGY_APPROVAL_EVIDENCE", file, "approved Strategy requires actor and time"));
  if (strategy.status === "rejected" && (strategy.approval?.state !== "rejected" || !strategy.approval?.approved_by?.trim() || !strategy.approval?.approved_at || !strategy.issues?.length)) issues.push(problem("STRATEGY_REJECTION_EVIDENCE", file, "rejected Strategy requires actor time and Issue"));
  if (["needs-approval", "approved"].includes(strategy.status) && strategy.issues?.some((issue) => issue.severity === "blocking")) issues.push(problem("STRATEGY_BLOCKING_ISSUE", file, "downstream-ready Strategy cannot contain blocking Issues"));
  if (strategy.approval?.approved_at && strategy.updated_at && Date.parse(strategy.updated_at) < Date.parse(strategy.approval.approved_at)) issues.push(problem("STRATEGY_EVENT_AFTER_UPDATED", file, "approval or rejection occurs after updated_at"));

  const expectedSources = [artifactToken(brief.artifact_id, brief.version), artifactToken(contexts.brand.brand_id, contexts.brand.version), artifactToken(contexts.customer.audience_id, contexts.customer.version), ...contexts.products.map((entry) => artifactToken(entry.product_id, entry.version))];
  if (contexts.offer) expectedSources.push(artifactToken(contexts.offer.offer_id, contexts.offer.version));
  if (!same([...(strategy.source_artifacts ?? [])].sort(), expectedSources.sort())) issues.push(problem("STRATEGY_SOURCE_ARTIFACTS", file, "source artifact inventory does not match validated bundle"));

  const claims = strategy.claim_map ?? [];
  const claimIds = claims.map((claim) => claim.strategy_claim_id);
  if (new Set(claimIds).size !== claimIds.length) issues.push(problem("STRATEGY_DUPLICATE_CLAIM_ID", file, "strategy claim IDs must be unique"));
  const products = new Map((contexts.products ?? []).map((product) => [product.product_id, product]));
  for (const claim of claims) {
    if (claim.source_type === "product") {
      const product = products.get(claim.source_ref);
      const sourceClaim = product?.claims?.find((entry) => entry.claim_id === claim.source_claim_id);
      if (!brief.product_refs.includes(claim.source_ref)) issues.push(problem("STRATEGY_PRODUCT_SCOPE", file, `product is outside approved Brief: ${claim.source_ref}`));
      if (!product || claim.source_version !== product.version || !sourceClaim || sourceClaim.verification_status !== "verified" || sourceClaim.statement !== claim.statement || !claim.evidence_refs.every((ref) => sourceClaim.evidence_refs.includes(ref)) || !claim.assertion_tags.every((tag) => sourceClaim.assertion_tags?.includes(tag))) issues.push(problem("STRATEGY_CLAIM_EVIDENCE", file, `product claim is not verified: ${claim.strategy_claim_id}`));
    } else if (claim.source_type === "offer") {
      const offer = contexts.offer;
      const sourceAssertion = offer?.assertions?.find((entry) => entry.assertion_id === claim.source_claim_id);
      const sourceFieldMatches = sourceAssertion && (sourceAssertion.source_field === "value" ? sourceAssertion.statement === offer.value : sourceAssertion.source_field === "eligibility" ? sourceAssertion.statement === offer.eligibility : sourceAssertion.source_field === "urgency_basis" ? sourceAssertion.statement === offer.urgency_basis : sourceAssertion.source_field === "term" ? offer.terms.includes(sourceAssertion.statement) : false);
      if (!offer || brief.offer_ref !== claim.source_ref || claim.source_ref !== offer.offer_id || claim.source_version !== offer.version || !sourceAssertion || !sourceFieldMatches || claim.statement !== sourceAssertion.statement || !claim.evidence_refs.every((ref) => sourceAssertion.evidence_refs.includes(ref) && offer.evidence.includes(ref)) || !claim.assertion_tags.every((tag) => sourceAssertion.assertion_tags.includes(tag))) issues.push(problem("STRATEGY_CLAIM_EVIDENCE", file, `offer claim is not verified: ${claim.strategy_claim_id}`));
    }
  }
  if (claims.filter((claim) => claim.role === "primary").length !== 1) issues.push(problem("STRATEGY_PRIMARY_CLAIM", file, "exactly one primary claim is required"));
  issues.push(...validateSemanticBindings(strategy, new Map(claims.map((claim) => [claim.strategy_claim_id, claim])), file));
  const argumentIds = (strategy.argument_order ?? []).map((step) => step.step_id);
  if (new Set(argumentIds).size !== argumentIds.length) issues.push(problem("STRATEGY_ARGUMENT_ID", file, "argument step IDs must be unique"));
  const referenced = new Set([...assertionGroups(strategy).flatMap((entry) => entry.assertion_refs ?? []), ...(strategy.argument_order ?? []).flatMap((step) => step.claim_refs ?? [])]);
  for (const ref of referenced) if (!claimIds.includes(ref)) issues.push(problem("STRATEGY_UNMAPPED_ASSERTION", file, `unknown claim reference: ${ref}`));
  for (const id of claimIds) if (!referenced.has(id)) issues.push(problem("STRATEGY_UNUSED_CLAIM", file, `claim is unused: ${id}`));
  return issues;
}

export function validateDirectionsValue(directions, strategy, contexts, file = "<directions>", schemaRoot = root) {
  const schema = JSON.parse(fs.readFileSync(path.join(schemaRoot, "schemas", "creative-directions.schema.json"), "utf8"));
  const issues = [...validateJsonSchema(directions, schema, file)];
  if (!["needs-approval", "approved"].includes(strategy.status)) issues.push(problem("DIRECTIONS_STRATEGY_NOT_ELIGIBLE", file, "source Strategy is not downstream-eligible"));
  if (directions.status === "approved" && strategy.status !== "approved") issues.push(problem("DIRECTIONS_STRATEGY_NOT_APPROVED", file, "approved Directions require an approved Strategy"));
  if (directions.campaign_id !== strategy.campaign_id || directions.source_strategy?.artifact_id !== strategy.artifact_id || directions.source_strategy?.version !== strategy.version) issues.push(problem("DIRECTIONS_SOURCE_STRATEGY", file, "source Strategy does not match"));
  if (!same(directions.source_artifacts, [artifactToken(strategy.artifact_id, strategy.version)])) issues.push(problem("DIRECTIONS_SOURCE_ARTIFACTS", file, "source artifact inventory does not match Strategy"));
  if ((directions.directions?.length ?? 0) > 3) issues.push(problem("DIRECTIONS_COUNT", file, "at most three directions are allowed"));
  const ids = (directions.directions ?? []).map((entry) => entry.direction_id);
  const concepts = (directions.directions ?? []).map((entry) => entry.concept_id);
  if (new Set(ids).size !== ids.length) issues.push(problem("DIRECTIONS_DUPLICATE_ID", file, "direction IDs must be unique"));
  if (new Set(concepts).size !== concepts.length) issues.push(problem("DIRECTIONS_DUPLICATE_CONCEPT", file, "direction concepts must be unique"));
  const claims = new Map((strategy.claim_map ?? []).map((claim) => [claim.strategy_claim_id, claim]));
  const voices = new Set(contexts?.brand?.voice ?? []);
  for (const direction of directions.directions ?? []) {
    const signature = SIGNATURES[direction.concept_id];
    if (signature) {
      const actual = SIGNATURE_FIELDS.map((field) => direction[field]);
      if (!same(actual, signature.slice(0, 7)) || direction.module_sequence?.[0]?.module_id !== signature[7] || claims.get(direction.claim_priority?.[0])?.role !== signature[8]) issues.push(problem("DIRECTIONS_SIGNATURE_MISMATCH", file, `${direction.direction_id} does not match its controlled concept signature`));
    }
    const refs = [...(direction.claim_priority ?? []), ...(direction.module_sequence ?? []).flatMap((step) => step.claim_refs ?? [])];
    for (const ref of refs) if (!claims.has(ref)) issues.push(problem("DIRECTIONS_CLAIM_REF", file, `${direction.direction_id} references unknown claim ${ref}`));
    for (const voice of direction.brand_voice_refs ?? []) if (!voices.has(voice)) issues.push(problem("DIRECTIONS_BRAND_VOICE", file, `${direction.direction_id} uses unknown brand voice ${voice}`));
    if (!(direction.module_sequence ?? []).some((step) => step.module_id === "action")) issues.push(problem("DIRECTIONS_ACTION_MODULE", file, `${direction.direction_id} needs an action module`));
  }
  for (let left = 0; left < (directions.directions?.length ?? 0); left += 1) for (let right = left + 1; right < directions.directions.length; right += 1) {
    const differences = ["concept_id", ...SIGNATURE_FIELDS].filter((field) => directions.directions[left][field] !== directions.directions[right][field]).length;
    if (differences < 3) issues.push(problem("DIRECTIONS_NOT_DISTINCT", file, `${ids[left]} and ${ids[right]} differ on fewer than three controlled fields`));
  }
  if (directions.updated_at && directions.created_at && Date.parse(directions.updated_at) < Date.parse(directions.created_at)) issues.push(problem("DIRECTIONS_TIMESTAMP_ORDER", file, "updated_at precedes created_at"));
  if (directions.created_at && strategy.created_at && Date.parse(directions.created_at) < Date.parse(strategy.created_at)) issues.push(problem("DIRECTIONS_BEFORE_STRATEGY", file, "Directions predate Strategy"));
  if (directions.status === "needs-approval" && (directions.selection?.state !== "pending" || directions.selection?.selected_direction_id !== null || directions.selection?.rationale !== null || directions.approval?.state !== "pending")) issues.push(problem("DIRECTIONS_GATE_STATE", file, "needs-approval Directions must remain unselected and pending"));
  if (directions.status === "approved") {
    if (directions.selection?.state !== "selected" || !ids.includes(directions.selection?.selected_direction_id) || !directions.selection?.rationale?.trim() || directions.approval?.state !== "approved" || !directions.approval?.approved_by?.trim() || !directions.approval?.approved_at) issues.push(problem("DIRECTIONS_APPROVAL_EVIDENCE", file, "approved Directions require valid selection rationale actor and time"));
    if (directions.approval?.approved_at && (Date.parse(directions.approval.approved_at) < Date.parse(directions.created_at) || (strategy.approval?.approved_at && Date.parse(directions.approval.approved_at) < Date.parse(strategy.approval.approved_at)))) issues.push(problem("DIRECTIONS_APPROVAL_TIME", file, "Directions approval must follow creation and Strategy approval"));
  }
  if (directions.status === "rejected" && (directions.selection?.state !== "rejected" || directions.selection?.selected_direction_id !== null || !directions.selection?.rationale?.trim() || directions.approval?.state !== "rejected" || !directions.approval?.approved_by?.trim() || !directions.approval?.approved_at || !directions.issues?.length)) issues.push(problem("DIRECTIONS_REJECTION_EVIDENCE", file, "rejected Directions require rationale actor time and Issue"));
  if (["needs-approval", "approved"].includes(directions.status) && directions.issues?.some((issue) => issue.severity === "blocking")) issues.push(problem("DIRECTIONS_BLOCKING_ISSUE", file, "downstream-ready Directions cannot contain blocking Issues"));
  if (["approved", "rejected"].includes(directions.status) && directions.approval?.approved_at && (Date.parse(directions.approval.approved_at) < Date.parse(directions.created_at) || Date.parse(directions.updated_at) < Date.parse(directions.approval.approved_at))) issues.push(problem("DIRECTIONS_EVENT_TIME", file, "approval or rejection must occur between creation and updated_at"));
  return issues;
}

export function validateStageIssueValue(value, file = "<stage-issue>", schemaRoot = root) {
  const schema = JSON.parse(fs.readFileSync(path.join(schemaRoot, "schemas", "stage-issue.schema.json"), "utf8"));
  const issues = [...validateJsonSchema(value, schema, file)];
  const allowed = value.status === "needs-input" ? new Set(["human-input", "evidence"]) : new Set(["upstream-revision", "authorization", "evidence"]);
  if (value.required_resolution && !allowed.has(value.required_resolution)) issues.push(problem("STAGE_ISSUE_RESOLUTION", file, "required resolution is incompatible with status"));
  return issues;
}
export function validateStageIssueBundle(issueFile, sourceFiles, schemaRoot = root) {
  const value = parseFile(issueFile);
  const issues = validateStageIssueValue(value, issueFile, schemaRoot);
  const sources = sourceFiles.map((file) => ({ file, value: parseFile(file), sha256: crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex") }));
  const byToken = new Map(sources.map((entry) => [sourceToken(entry.value), entry]));
  for (const expected of value.source_artifacts ?? []) if (!byToken.has(expected)) issues.push(problem("STAGE_ISSUE_SOURCE_REF", issueFile, `unresolved source artifact: ${expected}`));
  if (!same([...(value.source_snapshots ?? [])].map((entry) => entry.source_token).sort(), [...(value.source_artifacts ?? [])].sort())) issues.push(problem("STAGE_ISSUE_SNAPSHOT_SET", issueFile, "snapshot tokens must exactly match source artifacts"));
  for (const snapshot of value.source_snapshots ?? []) {
    const source = byToken.get(snapshot.source_token);
    if (!source) continue;
    const actual = source.value;
    if (snapshot.artifact_type !== actual.artifact_type || snapshot.status !== actual.status || snapshot.updated_at !== actual.updated_at || snapshot.approval_state !== actual.approval?.state || snapshot.sha256 !== source.sha256) issues.push(problem("STAGE_ISSUE_SOURCE_SNAPSHOT", issueFile, `source state snapshot differs: ${snapshot.source_token}`));
  }
  for (const source of sources) if (source.value.campaign_id && source.value.campaign_id !== value.campaign_id) issues.push(problem("STAGE_ISSUE_CAMPAIGN_MISMATCH", source.file, "source campaign differs from Stage Issue"));
  if ((value.issues ?? []).some((issue) => issue.code === "BRIEF_NOT_APPROVED")) {
    const briefs = sources.filter((source) => source.value.artifact_type === "brief");
    if (!briefs.length || briefs.some((source) => source.value.status === "approved" || source.value.approval?.state === "approved")) issues.push(problem("STAGE_ISSUE_SOURCE_STATE", issueFile, "BRIEF_NOT_APPROVED requires a resolved non-approved Brief snapshot"));
  }
  return issues;
}

export function validateStrategyBundle(files, schemaRoot = root) {
  const briefIssues = validateBriefBundle({ brief: files.brief, brand: files.brand, customer: files.customer, products: files.products, offer: files.offer }, schemaRoot);
  const brief = parseFile(files.brief); const strategy = parseFile(files.strategy); const directions = parseFile(files.directions);
  const contexts = { brand: parseFile(files.brand), customer: parseFile(files.customer), products: files.products.map(parseFile), offer: files.offer ? parseFile(files.offer) : null };
  return [...briefIssues, ...validateStrategyValue(strategy, brief, contexts, files.strategy, schemaRoot), ...validateDirectionsValue(directions, strategy, contexts, files.directions, schemaRoot)];
}

function mutateFromDescriptor(descriptor, strategy, directions) {
  if (descriptor.mutation === "locked_brief.audience") return { kind: "strategy", value: { ...strategy, locked_brief: { ...strategy.locked_brief, audience: descriptor.value } } };
  if (descriptor.mutation === "claim_map.0.evidence_refs") return { kind: "strategy", value: { ...strategy, claim_map: strategy.claim_map.map((claim, index) => index ? claim : { ...claim, evidence_refs: descriptor.value }) } };
  if (descriptor.mutation === "claim_map.offer_value.statement") return { kind: "strategy", value: { ...strategy, claim_map: strategy.claim_map.map((claim) => claim.strategy_claim_id === "SCLAIM-OFFER-VALUE" ? { ...claim, statement: descriptor.value } : claim) } };
  if (descriptor.mutation === "copy-direction-zero-into-direction-one") return { kind: "directions", value: { ...directions, directions: directions.directions.map((entry, index) => index === 1 ? { ...structuredClone(directions.directions[0]), direction_id: entry.direction_id, name: entry.name } : entry) } };
  throw new Error(`unknown fixture mutation: ${descriptor.mutation}`);
}

export function runStrategyTests() {
  const manifest = load("fixtures/strategy/cases.yaml");
  for (const name of ["message-strategy.schema.json", "creative-directions.schema.json", "stage-issue.schema.json"]) {
    const schema = JSON.parse(fs.readFileSync(path.join(root, "schemas", name), "utf8"));
    if (validateSupportedSchemaKeywords(schema, `schemas/${name}`).length) throw new Error(`${name} uses unsupported schema keywords`);
  }
  const files = { brief: path.join(root, manifest.valid.brief), strategy: path.join(root, manifest.valid.strategy), directions: path.join(root, manifest.valid.directions), brand: path.join(root, manifest.valid.brand), customer: path.join(root, manifest.valid.customer), products: manifest.valid.products.map((item) => path.join(root, item)), offer: path.join(root, manifest.valid.offer) };
  const validIssues = validateStrategyBundle(files);
  if (validIssues.length) throw new Error(`valid Strategy bundle failed: ${validIssues.map((entry) => entry.code).join(", ")}`);
  const brief = parseFile(files.brief); const strategy = parseFile(files.strategy); const directions = parseFile(files.directions);
  const contexts = { brand: parseFile(files.brand), customer: parseFile(files.customer), products: files.products.map(parseFile), offer: parseFile(files.offer) };
  for (const descriptorFile of manifest.invalid) {
    const descriptor = load(descriptorFile); const mutated = mutateFromDescriptor(descriptor, strategy, directions);
    const issues = mutated.kind === "strategy" ? validateStrategyValue(mutated.value, brief, contexts, descriptorFile) : validateDirectionsValue(mutated.value, strategy, contexts, descriptorFile);
    if (!issues.some((entry) => entry.code === descriptor.expected_code)) throw new Error(`${descriptorFile}: expected ${descriptor.expected_code}, got ${issues.map((entry) => entry.code).join(", ") || "none"}`);
  }
  const invalidBrief = { ...brief, status: "needs-approval", approval: { ...brief.approval, state: "pending", approved_by: null, approved_at: null } };
  if (!validateStrategyValue(strategy, invalidBrief, contexts).some((entry) => entry.code === "STRATEGY_BRIEF_NOT_APPROVED")) throw new Error("unapproved Brief probe failed");
  const extraProduct = { ...contexts.products[0], product_id: "unapproved-product" };
  const scoped = { ...strategy, claim_map: strategy.claim_map.map((claim, index) => index ? claim : { ...claim, source_ref: extraProduct.product_id }) };
  if (!validateStrategyValue(scoped, brief, { ...contexts, products: [...contexts.products, extraProduct] }).some((entry) => entry.code === "STRATEGY_PRODUCT_SCOPE")) throw new Error("product-scope probe failed");
  const badValue = structuredClone(strategy); badValue.primary_value_proposition.value_id = "ease-of-use";
  if (!validateStrategyValue(badValue, brief, contexts).some((entry) => entry.code === "STRATEGY_ASSERTION_BINDING")) throw new Error("unrelated value-to-Claim probe failed");
  const badRisk = structuredClone(strategy); badRisk.risk_reversal.risk_reversal_id = "return-policy";
  if (!validateStrategyValue(badRisk, brief, contexts).some((entry) => entry.code === "STRATEGY_ASSERTION_BINDING")) throw new Error("unrelated risk-to-Claim probe failed");
  const mislabeled = structuredClone(directions); mislabeled.directions[0].message_emphasis_id = "product-proof-led";
  if (!validateDirectionsValue(mislabeled, strategy, contexts).some((entry) => entry.code === "DIRECTIONS_SIGNATURE_MISMATCH")) throw new Error("dishonest direction signature probe failed");
  const premature = { ...directions, status: "approved", selection: { state: "selected", selected_direction_id: directions.directions[0].direction_id, rationale: "Owner selected this route." }, approval: { required: true, state: "approved", approved_by: "owner", approved_at: "2026-07-23T02:45:00+08:00" } };
  if (!validateDirectionsValue(premature, strategy, contexts).some((entry) => entry.code === "DIRECTIONS_STRATEGY_NOT_APPROVED")) throw new Error("premature Directions approval probe failed");
  const approvedStrategy = { ...strategy, status: "approved", updated_at: "2026-07-23T02:38:00+08:00", approval: { required: true, state: "approved", approved_by: "owner", approved_at: "2026-07-23T02:38:00+08:00" } };
  if (validateStrategyValue(approvedStrategy, brief, contexts).length) throw new Error("valid approved Strategy probe failed");
  const blockedApprovedStrategy = { ...approvedStrategy, issues: [{ id: "ISSUE-BLOCK", severity: "blocking", code: "BLOCK", message: "Blocking issue remains open.", field: "issues" }] };
  if (!validateStrategyValue(blockedApprovedStrategy, brief, contexts).some((entry) => entry.code === "STRATEGY_BLOCKING_ISSUE")) throw new Error("approved Strategy blocker probe failed");
  const staleApprovalStrategy = { ...approvedStrategy, updated_at: "2026-07-23T02:37:00+08:00" };
  if (!validateStrategyValue(staleApprovalStrategy, brief, contexts).some((entry) => entry.code === "STRATEGY_EVENT_AFTER_UPDATED")) throw new Error("Strategy event chronology probe failed");
  const approvedDirections = { ...premature, updated_at: "2026-07-23T02:45:00+08:00" };
  if (validateDirectionsValue(approvedDirections, approvedStrategy, contexts).length) throw new Error("valid approved Directions probe failed");
  const blockedApprovedDirections = { ...approvedDirections, issues: [{ id: "ISSUE-BLOCK", severity: "blocking", code: "BLOCK", message: "Blocking issue remains open.", field: "issues" }] };
  if (!validateDirectionsValue(blockedApprovedDirections, approvedStrategy, contexts).some((entry) => entry.code === "DIRECTIONS_BLOCKING_ISSUE")) throw new Error("approved Directions blocker probe failed");
  const earlyRejectedDirections = { ...directions, status: "rejected", updated_at: "2026-07-23T02:40:00+08:00", selection: { state: "rejected", selected_direction_id: null, rationale: "Owner rejected all routes." }, approval: { required: true, state: "rejected", approved_by: "owner", approved_at: "2026-07-23T02:39:00+08:00" }, issues: [{ id: "ISSUE-REJECT", severity: "warning", code: "REJECTED", message: "Owner rejected all routes.", field: "selection" }] };
  if (!validateDirectionsValue(earlyRejectedDirections, approvedStrategy, contexts).some((entry) => entry.code === "DIRECTIONS_EVENT_TIME")) throw new Error("Directions rejection chronology probe failed");
  const rejectedStrategy = { ...strategy, status: "rejected", approval: { required: true, state: "rejected", approved_by: null, approved_at: null }, issues: [{ id: "ISSUE-REJECT", severity: "warning", code: "REJECTED", message: "Human rejected the strategy.", field: "approval" }] };
  if (!validateStrategyValue(rejectedStrategy, brief, contexts).some((entry) => entry.code === "STRATEGY_REJECTION_EVIDENCE")) throw new Error("rejection-evidence probe failed");
  if (!validateDirectionsValue(directions, rejectedStrategy, contexts).some((entry) => entry.code === "DIRECTIONS_STRATEGY_NOT_ELIGIBLE")) throw new Error("rejected-source Strategy probe failed");
  const stageIssueFile = path.join(root, "fixtures/strategy/valid/unapproved-brief-stage-issue.yaml");
  const pendingBriefFile = path.join(root, "fixtures/brief/valid/campaign-brief-promotion.yaml");
  if (validateStageIssueBundle(stageIssueFile, [pendingBriefFile]).length) throw new Error("valid Stage Issue bundle failed");
  if (!validateStageIssueBundle(stageIssueFile, [files.brief]).some((entry) => ["STAGE_ISSUE_SOURCE_SNAPSHOT", "STAGE_ISSUE_SOURCE_STATE"].includes(entry.code))) throw new Error("stale Stage Issue source-state probe failed");
  if (!validateStageIssueBundle(stageIssueFile, []).some((entry) => entry.code === "STAGE_ISSUE_SOURCE_REF")) throw new Error("Stage Issue source resolution probe failed");
  const badResolution = { ...parseFile(stageIssueFile), status: "needs-input", required_resolution: "authorization" };
  if (!validateStageIssueValue(badResolution).some((entry) => entry.code === "STAGE_ISSUE_RESOLUTION")) throw new Error("Stage Issue resolution probe failed");
  const evals = load("evals/strategy/cases.yaml");
  if (!same(evals.platforms, ["codex", "claude-code"]) || evals.cases.length !== 7 || evals.cases.some((item) => !item.input_fixtures?.length)) throw new Error("Strategy eval definition coverage is incomplete");
  console.log(`PASS Strategy fixtures: ${manifest.invalid.length + 19}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) runStrategyTests();
