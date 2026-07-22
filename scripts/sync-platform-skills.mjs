import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCanonicalYaml } from "./lib/canonical-yaml.mjs";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function buildSyncPlan(platform, destinationRoot, root = repositoryRoot) {
  if (!platform || !destinationRoot) throw new Error("--platform and --destination-root are required");
  const manifestFile = path.join(root, "adapters", platform, "manifest.yaml");
  if (!fs.existsSync(manifestFile)) throw new Error(`unsupported platform: ${platform}`);
  const manifest = parseCanonicalYaml(fs.readFileSync(manifestFile, "utf8"));
  const source = path.resolve(root, manifest.canonical_skill);
  const destinationBase = path.resolve(destinationRoot);
  const destination = path.resolve(destinationBase, manifest.discovery_target);
  if (!destination.startsWith(`${destinationBase}${path.sep}`)) throw new Error("adapter target escapes destination root");
  if (!fs.existsSync(path.join(source, "SKILL.md"))) throw new Error("canonical Skill source is incomplete");
  return { platform, source, destinationBase, destination, manifest };
}

export function executeSync(plan) {
  if (!plan.destination.startsWith(`${plan.destinationBase}${path.sep}`)) throw new Error("refusing unsafe adapter destination");
  if (fs.existsSync(plan.destination)) fs.rmSync(plan.destination, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(plan.destination), { recursive: true });
  fs.cpSync(plan.source, plan.destination, { recursive: true, force: true });
  return plan.destination;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const valueAfter = (flag) => args[args.indexOf(flag) + 1];
  const plan = buildSyncPlan(valueAfter("--platform"), valueAfter("--destination-root"));
  if (args.includes("--dry-run")) console.log(JSON.stringify({ platform: plan.platform, source: plan.source, destination: plan.destination }, null, 2));
  else console.log(`Synced canonical Skill to ${executeSync(plan)}`);
}
