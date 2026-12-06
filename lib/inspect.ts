// Open Agentic Web MVP 0.3 publication checks.
// These checks are deliberately narrower than normative conformance or runtime execution.
export type Status = "pass" | "fail" | "inconclusive";
export type Check = { id: string; label: string; status: Status; evidence: string };
export type Report = { target: string; checkedAt: string; checks: Check[]; disclaimer: string; networks: string[] };
export class HttpStatusError extends Error {
  constructor(public readonly status: number) { super("HTTP " + status); this.name = "HttpStatusError"; }
}
type RecordValue = Record<string, unknown>;
const isRecord = (x: unknown): x is RecordValue => !!x && typeof x === "object" && !Array.isArray(x);
const check = (checks: Check[], id: string, label: string, ok: boolean, evidence: string) =>
  checks.push({ id, label, status: ok ? "pass" : "fail", evidence });
const note = (checks: Check[], id: string, label: string, evidence: string) =>
  checks.push({ id, label, status: "inconclusive", evidence });
const safeUrl = (value: string): URL => {
  const u = new URL(value);
  if (u.search || u.hash) throw new Error("Manifest URLs must not contain query parameters or fragments.");
  if (u.protocol !== "https:" && !(u.protocol === "http:" && ["localhost", "127.0.0.1"].includes(u.hostname)))
    throw new Error("HTTPS required except for localhost.");
  if (u.username || u.password) throw new Error("URL credentials are unsupported.");
  return u;
};
async function getJson(url: URL): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url.toString(), { signal: controller.signal, credentials: "omit" });
    if (!response.ok) throw new HttpStatusError(response.status);
    const length = Number(response.headers.get("content-length") || 0);
    if (length > 1024 * 1024) throw new Error("Response exceeds 1 MiB.");
    const body = await response.text();
    if (body.length > 1024 * 1024) throw new Error("Response exceeds 1 MiB.");
    return JSON.parse(body) as unknown;
  } finally { clearTimeout(timeout); }
}
export async function inspectManifest(input: string, loadJson: (url: URL) => Promise<unknown> = getJson): Promise<Report> {
  const checks: Check[] = [];
  const networks: string[] = [];
  const report = (target: string): Report => ({
    target, checkedAt: new Date().toISOString(), checks, networks,
    disclaimer: "Publication checks for MVP 0.3 only. Not a complete specification validation, runtime test, or security certification."
  });
  let url: URL;
  try {
    const supplied = safeUrl(input);
    // A site root or directory resolves to its published manifest.
    url = supplied.pathname.endsWith(".json") ? supplied :
      new URL("agent-manifest.json", supplied.pathname.endsWith("/") ? supplied : new URL(supplied.pathname + "/", supplied));
    safeUrl(url.toString());
    check(checks, "url", "Manifest URL", true, url.toString());
  } catch (e) {
    check(checks, "url", "Manifest URL", false, String(e));
    return report(input);
  }
  let manifest: unknown;
  try {
    manifest = await loadJson(url);
    check(checks, "fetch", "Manifest fetch and JSON", true, "Fetched and parsed public JSON.");
  } catch (e) {
    if (e instanceof HttpStatusError && (e.status === 404 || e.status === 410))
      check(checks, "fetch", "Manifest publication at checked URL", false, "HTTP " + e.status + ": manifest not published at this URL.");
    else note(checks, "fetch", "Manifest fetch and JSON", String(e) + ". Fetch failure does not establish noncompliance.");
    return report(url.toString());
  }
  if (!isRecord(manifest)) {
    check(checks, "root", "Manifest object", false, "Expected a JSON object.");
    return report(url.toString());
  }
  check(checks, "root", "Manifest object", true, "Top-level object found.");
  const router = manifest.llm_router;
  check(checks, "router", "Site inference router metadata",
    isRecord(router) && (typeof router.base_url === "string" || typeof router.byok_router === "string"),
    "Expected llm_router with a default base_url or a BYOK router endpoint.");
  const policy = manifest.peer_policy;
  check(checks, "peer-policy", "Peer policy declaration",
    isRecord(policy) && typeof policy.mode === "string",
    "Expected peer_policy object with a mode string.");
  if (manifest.allowed_peers !== undefined) {
    check(checks, "allowed-peers", "Allowed peer origin list",
      Array.isArray(manifest.allowed_peers) && manifest.allowed_peers.every(p => typeof p === "string"),
      "allowed_peers, when present, must be an array of strings.");
  }
  if (manifest.actions !== undefined) {
    const actions = manifest.actions;
    check(checks, "actions", "Site action metadata",
      isRecord(actions) && (actions.agentTools === undefined ||
        Array.isArray(actions.agentTools) && actions.agentTools.every(x => typeof x === "string")),
      "Optional actions.agentTools must be an array of action names.");
  }
  const entries = manifest.networks;
  if (!Array.isArray(entries) || entries.length === 0) {
    check(checks, "networks", "Published networks", false, "Expected a non-empty networks array.");
    return report(url.toString());
  }
  check(checks, "networks", "Published networks", true, entries.length + " network(s) declared.");
  const seen = new Set<string>();
  if (entries.length > 32) {
    check(checks, "network-limit", "Inspection network limit", false, "More than 32 networks declared; inspection is capped at 32 to bound server requests.");
  }
  for (const [index, raw] of entries.slice(0, 32).entries()) {
    const prefix = "network-" + index;
    if (!isRecord(raw)) {
      check(checks, prefix, "Network entry", false, "Entry is not an object.");
      continue;
    }
    const name = raw.name;
    const front = raw.front_man;
    const hocon = raw.hocon;
    const fieldsOk = typeof name === "string" && name.length > 0 &&
      typeof front === "string" && front.length > 0 &&
      typeof hocon === "string" && hocon.length > 0;
    check(checks, prefix + "-fields", "Network publication fields", fieldsOk,
      fieldsOk ? String(name) + " → " + String(hocon) : "Expected non-empty name, front_man and hocon strings.");
    if (!fieldsOk) continue;
    const networkName = name as string;
    networks.push(networkName);
    check(checks, prefix + "-unique", "Unique network name", !seen.has(networkName), networkName);
    seen.add(networkName);
    let definitionUrl: URL;
    try {
      definitionUrl = safeUrl(new URL(hocon as string, url).toString());
      if (definitionUrl.origin !== url.origin) {
        note(checks, prefix + "-definition-url", "Cross-origin network definition", "Cross-origin network definitions are permitted by the specification but are not fetched by this conservative inspector.");
        continue;
      }
    } catch (e) {
      check(checks, prefix + "-definition-url", "Network definition URL", false, String(e));
      continue;
    }
    let definition: unknown;
    try {
      definition = await loadJson(definitionUrl);
      check(checks, prefix + "-definition-fetch", "Network definition fetch", true, definitionUrl.toString());
    } catch (e) {
      if (e instanceof HttpStatusError && (e.status === 404 || e.status === 410))
        check(checks, prefix + "-definition-fetch", "Network definition publication", false, "HTTP " + e.status + ": declared network definition unavailable.");
      else note(checks, prefix + "-definition-fetch", "Network definition fetch", String(e));
      continue;
    }
    if (!isRecord(definition) || !Array.isArray(definition.tools)) {
      check(checks, prefix + "-graph", "Network graph structure", false, "Expected a JSON object with tools array.");
      continue;
    }
    const llm = definition.llm_config;
    check(checks, prefix + "-model", "Network model configuration",
      isRecord(llm) && typeof llm.model_name === "string" && llm.model_name.length > 0,
      "Expected llm_config.model_name to identify the network model.");
    check(checks, prefix + "-agents", "Agent tool entries",
      definition.tools.every(agent => isRecord(agent) && typeof agent.name === "string" &&
        isRecord(agent.function) && typeof agent.function.description === "string"),
      "Expected each agent entry to have a name and function.description.");
    const agents = definition.tools.filter(isRecord);
    const agentNames = agents.map(agent => agent.name).filter((value): value is string => typeof value === "string");
    check(checks, prefix + "-front", "Front agent reference", agentNames.includes(front as string),
      "front_man " + String(front) + (agentNames.includes(front as string) ? " found." : " missing from tools."));
    check(checks, prefix + "-agent-unique", "Unique agent names",
      new Set(agentNames).size === agentNames.length && agentNames.length === definition.tools.length,
      agentNames.join(", ") || "No named agents.");
    note(checks, prefix + "-runtime", "Browser runtime execution", "Requires official runtime integration and an actual agent invocation.");
  }
  note(checks, "consent", "Peer consent and isolation", "Cannot verify consent, credential isolation, or cross-site execution by static inspection.");
  return report(url.toString());
}
