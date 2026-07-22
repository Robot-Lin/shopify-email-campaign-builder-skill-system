import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCanonicalYaml } from "./lib/canonical-yaml.mjs";
import { validateJsonSchema, validateSupportedSchemaKeywords } from "./lib/json-schema.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const parseFile = (file) => parseCanonicalYaml(fs.readFileSync(file, "utf8"));
const load = (relative) => parseFile(path.join(root, relative));
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const issue = (code, file, message) => ({ code, file, message });
const token = (id, version) => `${id}-v${version}`;
const blank = (value) => typeof value !== "string" || !value.trim();
const blocking = (value) => (value.issues ?? []).some((entry) => entry.severity === "blocking");
const within = (time, start, end) => Boolean(time && start && end && Date.parse(time) >= Date.parse(start) && Date.parse(time) <= Date.parse(end));

const DESIGN_SIGNATURES = {
  "verified-value-window": { archetype:"promotional-hero", firstType:"hero", visual:"product-led", claimRole:"offer", requiredTags:["verified-value"], anyTags:["time-bound","eligibility-clarity"], material:"offer-placement", ctaAboveFold:true },
  "product-editorial-launch": { archetype:"product-editorial", firstType:"hero", visual:"product-led", claimRole:"primary", material:"editorial-rhythm", ctaAboveFold:true },
  "maintainable-choice": { archetype:"feature-led-technical", firstType:"product-proof", visual:"evidence-led", claimRole:"primary", material:"evidence-visualization", ctaAboveFold:true },
  "lifestyle-outcome": { archetype:"lifestyle-story", firstType:"hero", visual:"lifestyle-led", claimRole:"primary", material:"scene-role", ctaAboveFold:true },
  "comparison-decision": { archetype:"product-comparison", firstType:"comparison", visual:"comparison-led", claimRole:"primary", material:"comparison-logic", ctaAboveFold:true },
  "educational-path": { archetype:"educational-guide", firstType:"guide-step", visual:"instruction-led", claimRole:"primary", material:"instructional-sequence", ctaAboveFold:true },
  "confidence-guide": { archetype:"educational-guide", firstType:"guide-step", visual:"instruction-led", claimRole:"offer", requiredTags:["eligibility-clarity"], material:"instructional-sequence", ctaAboveFold:true }
};

function approvedArtifact(value, requireSelection = false) {
  if (value.status !== "approved" || value.approval?.state !== "approved" || blank(value.approval?.approved_by) || !within(value.approval?.approved_at, value.created_at, value.updated_at) || blocking(value)) return false;
  if (requireSelection && (value.selection?.state !== "selected" || blank(value.selection?.selected_direction_id) || blank(value.selection?.rationale) || !(value.directions ?? []).some((entry) => entry.direction_id === value.selection.selected_direction_id))) return false;
  return true;
}

function materialDecisionObserved(name, design, modules, strategy) {
  const offerClaims = new Set((strategy.claim_map ?? []).filter((c) => c.role === "offer").map((c) => c.strategy_claim_id));
  const firstClaims = new Set(modules.filter((m) => design.first_screen?.module_ids?.includes(m.module_id)).flatMap((m) => m.claim_refs ?? []));
  return {
    "offer-placement": [...firstClaims].some((id) => offerClaims.has(id)) || modules.some((m) => m.module_type === "offer"),
    "product-crop-logic": modules.some((m) => m.visual_role === "product-led" && ["informative","supporting"].includes(m.image_policy)),
    "evidence-visualization": modules.some((m) => m.visual_role === "evidence-led" && ["informative","supporting"].includes(m.image_policy)),
    "editorial-rhythm": design.layout_system?.spacing_rhythm === "editorial" || design.layout_system?.background_strategy === "editorial-contrast",
    "comparison-logic": modules.some((m) => m.module_type === "comparison" && m.visual_role === "comparison-led"),
    "instructional-sequence": modules.some((m) => m.module_type === "guide-step" && m.visual_role === "instruction-led"),
    "scene-role": modules.some((m) => m.visual_role === "lifestyle-led"),
    "typography-contrast": design.typography?.type_role_count >= 3
  }[name] ?? false;
}

export function validateDesignValue(design, strategy, directions, brand, file = "<design>", schemaRoot = root) {
  const schema = JSON.parse(fs.readFileSync(path.join(schemaRoot, "schemas", "design-brief.schema.json"), "utf8"));
  const strategySchema = JSON.parse(fs.readFileSync(path.join(schemaRoot, "schemas", "message-strategy.schema.json"), "utf8"));
  const directionsSchema = JSON.parse(fs.readFileSync(path.join(schemaRoot, "schemas", "creative-directions.schema.json"), "utf8"));
  const issues = [...validateJsonSchema(design, schema, file), ...validateJsonSchema(strategy, strategySchema, "<source-strategy>"), ...validateJsonSchema(directions, directionsSchema, "<source-directions>")];
  if (!approvedArtifact(strategy)) issues.push(issue("DESIGN_STRATEGY_NOT_APPROVED", file, "source Strategy needs valid approval evidence and no blocking Issues"));
  if (!approvedArtifact(directions, true)) issues.push(issue("DESIGN_DIRECTIONS_NOT_APPROVED", file, "source Directions need approval evidence, selection rationale, and no blocking Issues"));
  if (design.campaign_id !== strategy.campaign_id || design.campaign_id !== directions.campaign_id) issues.push(issue("DESIGN_CAMPAIGN_MISMATCH", file, "campaign IDs differ"));
  if (design.source_strategy?.artifact_id !== strategy.artifact_id || design.source_strategy?.version !== strategy.version || design.source_strategy?.approved_at !== strategy.approval?.approved_at) issues.push(issue("DESIGN_SOURCE_STRATEGY", file, "Strategy identity or approval differs"));
  if (design.source_directions?.artifact_id !== directions.artifact_id || design.source_directions?.version !== directions.version || design.source_directions?.selected_direction_id !== directions.selection?.selected_direction_id || design.source_directions?.approved_at !== directions.approval?.approved_at) issues.push(issue("DESIGN_SOURCE_DIRECTIONS", file, "Directions identity, selection, or approval differs"));
  const expectedSources = [token(strategy.artifact_id, strategy.version), token(directions.artifact_id, directions.version), token(brand.brand_id, brand.version)];
  if (!same([...(design.source_artifacts ?? [])].sort(), expectedSources.sort())) issues.push(issue("DESIGN_SOURCE_ARTIFACTS", file, "source inventory differs"));
  const expectedLock = { audience: strategy.locked_brief?.audience, primary_cta_intent: strategy.primary_cta?.intent, claim_ids: (strategy.claim_map ?? []).map((claim) => claim.strategy_claim_id), offer_ref: strategy.locked_brief?.offer_ref };
  if (!same(design.locked_strategy, expectedLock)) issues.push(issue("DESIGN_LOCKED_STRATEGY_DRIFT", file, "locked Strategy decisions differ"));
  const selected = (directions.directions ?? []).find((entry) => entry.direction_id === directions.selection?.selected_direction_id);
  if (!selected) issues.push(issue("DESIGN_SELECTED_DIRECTION", file, "selected Direction does not resolve"));
  else if (design.archetype !== selected.suggested_archetype || design.design_concept_id !== selected.concept_id) issues.push(issue("DESIGN_ARCHETYPE_MISMATCH", file, "archetype or concept differs from selected Direction"));
  if (design.created_at && strategy.approval?.approved_at && Date.parse(design.created_at) < Date.parse(strategy.approval.approved_at)) issues.push(issue("DESIGN_BEFORE_STRATEGY_APPROVAL", file, "Design predates Strategy approval"));
  if (design.created_at && directions.approval?.approved_at && Date.parse(design.created_at) < Date.parse(directions.approval.approved_at)) issues.push(issue("DESIGN_BEFORE_DIRECTION_APPROVAL", file, "Design predates Direction approval"));
  if (design.updated_at && design.created_at && Date.parse(design.updated_at) < Date.parse(design.created_at)) issues.push(issue("DESIGN_TIMESTAMP_ORDER", file, "updated_at precedes created_at"));
  if (design.status === "needs-approval" && design.approval?.state !== "pending") issues.push(issue("DESIGN_GATE_STATE", file, "needs-approval requires pending approval"));
  if (design.status === "approved" && (design.approval?.state !== "approved" || blank(design.approval?.approved_by) || !design.approval?.approved_at)) issues.push(issue("DESIGN_APPROVAL_EVIDENCE", file, "approved Design requires actor and time"));
  if (design.status === "rejected" && (design.approval?.state !== "rejected" || blank(design.approval?.approved_by) || !design.approval?.approved_at || !design.issues?.length)) issues.push(issue("DESIGN_REJECTION_EVIDENCE", file, "rejected Design requires Issue actor and time"));
  if (["needs-approval", "approved"].includes(design.status) && blocking(design)) issues.push(issue("DESIGN_BLOCKING_ISSUE", file, "downstream-ready Design cannot contain blocking Issues"));
  if (design.approval?.approved_at && !within(design.approval.approved_at, design.created_at, design.updated_at)) issues.push(issue("DESIGN_EVENT_TIME", file, "approval or rejection must fall within artifact timestamps"));
  if (["needs-approval","approved"].includes(design.status) && design.dark_mode?.transparent_asset_risk === "requires-asset-revision") issues.push(issue("DESIGN_ASSET_REVISION_REQUIRED", file, "asset revision must be resolved before the approval gate"));

  const voice = new Set(brand.voice ?? []), visuals = new Set(brand.visual_identity ?? []);
  for (const ref of design.brand_expression?.voice_refs ?? []) if (!voice.has(ref)) issues.push(issue("DESIGN_BRAND_REF", file, `unknown brand voice ${ref}`));
  for (const ref of design.brand_expression?.visual_identity_refs ?? []) if (!visuals.has(ref)) issues.push(issue("DESIGN_BRAND_REF", file, `unknown visual identity ${ref}`));
  const requiredElementChecks = { "legal-footer": () => (design.modules ?? []).some((m) => m.module_type === "footer") };
  for (const required of brand.required_elements ?? []) { const check=requiredElementChecks[required]; if (!check || !check()) issues.push(issue("DESIGN_BRAND_REQUIRED_ELEMENT", file, `missing or unsupported Brand required element: ${required}`)); }
  const claimIds = new Set((strategy.claim_map ?? []).map((claim) => claim.strategy_claim_id));
  const modules = design.modules ?? [], moduleIds = modules.map((entry) => entry.module_id);
  if (new Set(moduleIds).size !== moduleIds.length) issues.push(issue("DESIGN_DUPLICATE_MODULE", file, "module IDs must be unique"));
  for (const module of modules) {
    for (const ref of module.claim_refs ?? []) if (!claimIds.has(ref)) issues.push(issue("DESIGN_CLAIM_REF", file, `${module.module_id} references unknown Claim ${ref}`));
    if (module.module_type !== "footer" && !(module.claim_refs ?? []).length) issues.push(issue("DESIGN_EMPTY_MODULE_CLAIMS", file, `${module.module_id} needs a Claim`));
    if (["informative", "supporting"].includes(module.image_policy) && module.image_off_fallback === "not-needed") issues.push(issue("DESIGN_IMAGE_FALLBACK", file, `${module.module_id} lacks image-off fallback`));
    if (["none", "decorative"].includes(module.image_policy) && module.image_off_fallback !== "not-needed") issues.push(issue("DESIGN_IMAGE_FALLBACK", file, `${module.module_id} has an inconsistent image fallback`));
    if (module.module_type === "cta" && !module.primary_cta) issues.push(issue("DESIGN_SECONDARY_CTA", file, "a CTA module cannot be non-primary"));
  }
  const expectedOrder = [...modules].sort((a,b)=>a.mobile_order-b.mobile_order).map((entry)=>entry.module_id);
  if (!same(expectedOrder, design.mobile?.module_order) || !same(expectedOrder, design.image_off?.fallback_order) || !same(modules.map((e)=>e.mobile_order).sort((a,b)=>a-b), modules.map((_,i)=>i+1))) issues.push(issue("DESIGN_MOBILE_ORDER", file, "mobile and image-off orders must be complete, consecutive, and identical"));
  for (const id of design.first_screen?.module_ids ?? []) if (!moduleIds.includes(id)) issues.push(issue("DESIGN_FIRST_SCREEN_MODULE", file, `unknown first-screen module ${id}`));
  const firstModules = modules.filter((entry) => design.first_screen?.module_ids?.includes(entry.module_id));
  const firstClaims = new Set(firstModules.flatMap((entry) => entry.claim_refs ?? []));
  for (const ref of design.first_screen?.claim_refs ?? []) if (!firstClaims.has(ref)) issues.push(issue("DESIGN_FIRST_SCREEN_CLAIM", file, `first-screen Claim is not in a first-screen module: ${ref}`));
  const ctaModules = modules.filter((entry) => entry.primary_cta);
  if (ctaModules.length !== 1) issues.push(issue("DESIGN_PRIMARY_CTA", file, "exactly one primary CTA location is required"));
  if (design.first_screen?.primary_cta_visible && !ctaModules.some((entry) => design.first_screen.module_ids.includes(entry.module_id))) issues.push(issue("DESIGN_FIRST_SCREEN_CTA", file, "first-screen CTA flag does not match module plan"));
  const usedClaims = new Set(modules.flatMap((entry) => entry.claim_refs ?? []));
  for (const ref of selected?.claim_priority ?? []) if (!usedClaims.has(ref)) issues.push(issue("DESIGN_DIRECTION_CLAIM", file, `selected-direction Claim is missing: ${ref}`));
  for (const ref of (selected?.module_sequence ?? []).flatMap((entry) => entry.claim_refs ?? [])) if (!usedClaims.has(ref)) issues.push(issue("DESIGN_DIRECTION_CLAIM", file, `selected-direction module Claim is missing: ${ref}`));

  const signature = DESIGN_SIGNATURES[design.design_concept_id];
  const roleClaims = new Set((strategy.claim_map ?? []).filter((c)=>c.role===signature?.claimRole).map((c)=>c.strategy_claim_id));
  const firstTags = new Set((strategy.claim_map ?? []).filter((c)=>firstClaims.has(c.strategy_claim_id)).flatMap((c)=>c.assertion_tags??[]));
  const tagMatch = (signature?.requiredTags??[]).every((tag)=>firstTags.has(tag)) && (!(signature?.anyTags?.length) || signature.anyTags.some((tag)=>firstTags.has(tag)));
  if (!signature || !tagMatch || design.archetype !== signature.archetype || firstModules[0]?.module_type !== signature.firstType || firstModules[0]?.visual_role !== signature.visual || ![...firstClaims].some((id)=>roleClaims.has(id)) || (signature.ctaAboveFold && !design.first_screen?.primary_cta_visible) || !(design.anti_template?.material_decisions ?? []).includes(signature.material)) issues.push(issue("DESIGN_CONCEPT_SIGNATURE", file, "Design hierarchy does not materially implement the selected concept"));
  if (design.archetype === "product-comparison" && design.mobile?.comparison_fallback === "not-applicable") issues.push(issue("DESIGN_ARCHETYPE_RULE", file, "Comparison requires a mobile fallback"));
  for (const decision of design.anti_template?.material_decisions ?? []) if (!materialDecisionObserved(decision, design, modules, strategy)) issues.push(issue("DESIGN_MATERIAL_DECISION", file, `material decision is not observable: ${decision}`));
  if (!design.anti_template?.excluded_patterns?.includes("image-only-message")) issues.push(issue("DESIGN_ANTI_TEMPLATE", file, "image-only message exclusion is required"));
  const signatures = new Map();
  for (const module of modules.filter((m)=>m.module_type!=="footer")) { const key=JSON.stringify([module.module_type,module.purpose_id,module.visual_role,module.image_policy,module.content_density]); signatures.set(key,(signatures.get(key)??0)+1); }
  if ([...signatures.values()].some((count)=>count>=3)) issues.push(issue("DESIGN_GENERIC_TEMPLATE", file, "three equal-weight repeated modules are not a material email design"));
  return issues;
}

function sourceToken(value) { const id=value.artifact_id??value.brand_id; return id&&value.version?token(id,value.version):null; }
export function validateDesignIssueBundle(issueFile, sourceFiles, schemaRoot = root) {
  const value=parseFile(issueFile); const schema=JSON.parse(fs.readFileSync(path.join(schemaRoot,"schemas","design-stage-issue.schema.json"),"utf8")); const issues=[...validateJsonSchema(value,schema,issueFile)];
  const allowed=value.status==="needs-input"?new Set(["human-input","evidence","asset"]):new Set(["upstream-revision","authorization","evidence","asset"]); if(!allowed.has(value.required_resolution)) issues.push(issue("DESIGN_ISSUE_RESOLUTION",issueFile,"resolution is incompatible with status"));
  if((value.issues??[]).some((entry)=>entry.severity!=="blocking")) issues.push(issue("DESIGN_ISSUE_SEVERITY",issueFile,"Design Stage Issue entries must be blocking"));
  const sources=sourceFiles.map((file)=>({file,value:parseFile(file),sha256:crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex")})); const byToken=new Map(sources.map((entry)=>[sourceToken(entry.value),entry]));
  if(!same([...(value.source_artifacts??[])].sort(),(value.source_snapshots??[]).map((entry)=>entry.source_token).sort())) issues.push(issue("DESIGN_ISSUE_SNAPSHOT_SET",issueFile,"snapshot set differs from source tokens"));
  for(const snapshot of value.source_snapshots??[]){const source=byToken.get(snapshot.source_token);if(!source){issues.push(issue("DESIGN_ISSUE_SOURCE_REF",issueFile,`unresolved source ${snapshot.source_token}`));continue;}const actual=source.value;if(snapshot.artifact_type!==actual.artifact_type||snapshot.status!==actual.status||snapshot.updated_at!==actual.updated_at||snapshot.approval_state!==actual.approval?.state||snapshot.sha256!==source.sha256)issues.push(issue("DESIGN_ISSUE_SOURCE_SNAPSHOT",issueFile,`source snapshot differs: ${snapshot.source_token}`));}
  const codes=new Set((value.issues??[]).map((entry)=>entry.code));
  const strategies=sources.filter((e)=>e.value.artifact_type==="message-strategy"), directionSets=sources.filter((e)=>e.value.artifact_type==="creative-directions"), designs=sources.filter((e)=>e.value.artifact_type==="design-brief");
  if(codes.has("STRATEGY_NOT_APPROVED")&&(!strategies.length||strategies.some((e)=>approvedArtifact(e.value))))issues.push(issue("DESIGN_ISSUE_SOURCE_STATE",issueFile,"STRATEGY_NOT_APPROVED requires a non-approved Strategy"));
  if(codes.has("DIRECTIONS_NOT_APPROVED")&&(!directionSets.length||directionSets.some((e)=>approvedArtifact(e.value,true))))issues.push(issue("DESIGN_ISSUE_SOURCE_STATE",issueFile,"DIRECTIONS_NOT_APPROVED requires non-approved Directions"));
  if(codes.has("DIRECTION_NOT_SELECTED")&&(!directionSets.length||directionSets.some((e)=>e.value.selection?.state==="selected"&&(e.value.directions??[]).some((d)=>d.direction_id===e.value.selection.selected_direction_id))))issues.push(issue("DESIGN_ISSUE_SOURCE_STATE",issueFile,"DIRECTION_NOT_SELECTED requires an unresolved selection"));
  if(codes.has("ASSET_REVISION_REQUIRED")&&(!designs.length||designs.some((e)=>e.value.dark_mode?.transparent_asset_risk!=="requires-asset-revision")||value.required_resolution!=="asset"))issues.push(issue("DESIGN_ISSUE_SOURCE_STATE",issueFile,"ASSET_REVISION_REQUIRED requires a matching Design and asset resolution"));
  return issues;
}

export function validateDesignBundle(files,schemaRoot=root){return validateDesignValue(parseFile(files.design),parseFile(files.strategy),parseFile(files.directions),parseFile(files.brand),files.design,schemaRoot);}
function mutate(design,descriptor){const copy=structuredClone(design);if(descriptor.mutation==="archetype")copy.archetype=descriptor.value;else if(descriptor.mutation==="modules.0.claim_refs")copy.modules[0].claim_refs=descriptor.value;else if(descriptor.mutation==="mobile.module_order")copy.mobile.module_order=descriptor.value;else if(descriptor.mutation==="modules.1.image_off_fallback")copy.modules[1].image_off_fallback=descriptor.value;else if(descriptor.mutation==="break-concept-signature")copy.modules[0].visual_role="text-led";else throw new Error(`unknown design mutation: ${descriptor.mutation}`);return copy;}

export function runDesignTests(){
  for(const name of ["design-brief.schema.json","design-stage-issue.schema.json"]){const schema=JSON.parse(fs.readFileSync(path.join(root,"schemas",name),"utf8"));if(validateSupportedSchemaKeywords(schema,`schemas/${name}`).length)throw new Error(`${name} uses unsupported schema keywords`);}
  const manifest=load("fixtures/design/cases.yaml"), brand=load(manifest.valid.brand), strategy=load(manifest.valid.strategy);
  const baseFiles={strategy:path.join(root,manifest.valid.strategy),directions:path.join(root,manifest.valid.directions),design:path.join(root,manifest.valid.design),brand:path.join(root,manifest.valid.brand)};
  if(validateDesignBundle(baseFiles).length)throw new Error(`valid Design bundle failed: ${validateDesignBundle(baseFiles).map((e)=>e.code).join(", ")}`);
  const baseDirections=load(manifest.valid.directions),baseDesign=load(manifest.valid.design);
  for(const relative of manifest.invalid){const descriptor=load(relative);const got=validateDesignValue(mutate(baseDesign,descriptor),strategy,baseDirections,brand,relative);if(!got.some((e)=>e.code===descriptor.expected_code))throw new Error(`${relative}: expected ${descriptor.expected_code}, got ${got.map((e)=>e.code).join(", ")||"none"}`);}
  for(const entry of manifest.archetypes){const directions=load(entry.directions),design=load(entry.design),got=validateDesignValue(design,strategy,directions,brand,entry.design);if(got.length)throw new Error(`${entry.concept}: valid archetype failed ${got.map((e)=>e.code).join(", ")}`);const descriptor=load(entry.invalid),bad=validateDesignValue(mutate(design,descriptor),strategy,directions,brand,entry.invalid);if(!bad.some((e)=>e.code===descriptor.expected_code))throw new Error(`${entry.concept}: adversarial signature probe failed`);}
  const badActor=structuredClone(strategy);badActor.approval.approved_by=null;if(!validateDesignValue(baseDesign,badActor,baseDirections,brand).some((e)=>e.code==="DESIGN_STRATEGY_NOT_APPROVED"))throw new Error("approval actor probe failed");
  const badRationale=structuredClone(baseDirections);badRationale.selection.rationale=null;if(!validateDesignValue(baseDesign,strategy,badRationale,brand).some((e)=>e.code==="DESIGN_DIRECTIONS_NOT_APPROVED"))throw new Error("selection rationale probe failed");
  const termsOnly=structuredClone(baseDesign);termsOnly.first_screen.claim_refs=["SCLAIM-OFFER-TERMS"];termsOnly.modules[0].claim_refs=["SCLAIM-OFFER-TERMS"];if(!validateDesignValue(termsOnly,strategy,baseDirections,brand).some((e)=>e.code==="DESIGN_CONCEPT_SIGNATURE"))throw new Error("verified-value assertion-tag probe failed");
  const noFooter=structuredClone(baseDesign);noFooter.modules=noFooter.modules.filter((m)=>m.module_type!=="footer");const nfOrder=noFooter.modules.map((m)=>m.module_id);noFooter.mobile.module_order=nfOrder;noFooter.image_off.fallback_order=nfOrder;if(!validateDesignValue(noFooter,strategy,baseDirections,brand).some((e)=>e.code==="DESIGN_BRAND_REQUIRED_ELEMENT"))throw new Error("Brand legal-footer probe failed");
  const secondary=structuredClone(baseDesign);secondary.modules[1].module_type="cta";if(!validateDesignValue(secondary,strategy,baseDirections,brand).some((e)=>e.code==="DESIGN_SECONDARY_CTA"))throw new Error("secondary CTA probe failed");
  const generic=structuredClone(baseDesign);generic.modules.splice(1,2,...[1,2,3].map((n)=>({module_id:`MOD-CARD-${n}`,module_type:"benefit",purpose_id:"establish-value",claim_refs:[n===1?"SCLAIM-REPLACEABLE":n===2?"SCLAIM-OFFER-VALUE":"SCLAIM-OFFER-WINDOW"],visual_role:"text-led",image_policy:"none",image_off_fallback:"not-needed",content_density:"medium",mobile_order:n+1,primary_cta:false})));generic.modules.at(-1).mobile_order=5;const order=generic.modules.map((m)=>m.module_id);generic.mobile.module_order=order;generic.image_off.fallback_order=order;if(!validateDesignValue(generic,strategy,baseDirections,brand).some((e)=>e.code==="DESIGN_GENERIC_TEMPLATE"))throw new Error("generic three-card probe failed");
  const asset=load("fixtures/design/invalid/asset-revision-design.yaml");if(!validateDesignValue(asset,strategy,baseDirections,brand).some((e)=>e.code==="DESIGN_ASSET_REVISION_REQUIRED"))throw new Error("asset gate probe failed");
  const issueCases=[
    ["fixtures/design/valid/unapproved-strategy-design-issue.yaml",["fixtures/strategy/valid/message-strategy.yaml"],manifest.valid.strategy],
    ["fixtures/design/valid/unapproved-directions-design-issue.yaml",["fixtures/strategy/valid/creative-directions.yaml"],manifest.valid.directions],
    ["fixtures/design/valid/unselected-direction-design-issue.yaml",["fixtures/design/upstream/unselected-directions.yaml"],manifest.valid.directions],
    ["fixtures/design/valid/asset-revision-design-issue.yaml",["fixtures/design/invalid/asset-revision-design.yaml"],manifest.valid.design]
  ];
  for(const [issueRel,sourceRels,staleRel] of issueCases){const issueFile=path.join(root,issueRel),sourceFiles=sourceRels.map((p)=>path.join(root,p));if(validateDesignIssueBundle(issueFile,sourceFiles).length)throw new Error(`${issueRel}: valid Issue failed ${validateDesignIssueBundle(issueFile,sourceFiles).map((e)=>e.code).join(", ")}`);if(!validateDesignIssueBundle(issueFile,[path.join(root,staleRel)]).some((e)=>["DESIGN_ISSUE_SOURCE_SNAPSHOT","DESIGN_ISSUE_SOURCE_STATE","DESIGN_ISSUE_SOURCE_REF"].includes(e.code)))throw new Error(`${issueRel}: stale Issue probe failed`);}
  const archetypes=fs.readFileSync(path.join(root,"skills","edm-creative-design","references","archetypes.md"),"utf8");for(const name of ["Promotional Hero","Product Editorial","Feature-led Technical","Lifestyle Story","Product Comparison","Educational Guide"])if(!archetypes.includes(`## ${name}`))throw new Error(`archetype reference missing ${name}`);
  console.log(`PASS Design fixtures: ${manifest.invalid.length+manifest.archetypes.length*2+11}`);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))runDesignTests();
