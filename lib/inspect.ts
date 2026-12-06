export type Status = "pass" | "fail" | "inconclusive";
export type Check = { id: string; label: string; status: Status; evidence: string };
export type Report = { target: string; checkedAt: string; checks: Check[]; disclaimer: string };

export async function inspectManifest(input: string): Promise<Report> {
  const checks: Check[] = [];
  const report = (target: string): Report => ({
    target, checkedAt: new Date().toISOString(), checks,
    disclaimer: "Basic browser inspection only; not specification conformance or a security certification."
  });
  let url: URL;
  try {
    url = new URL(input);
    if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)))
      throw new Error("HTTPS required except for localhost.");
    if (url.username || url.password) throw new Error("Embedded URL credentials are unsupported.");
    checks.push({ id: "url", label: "URL format", status: "pass", evidence: "Accepted URL." });
  } catch (e) {
    checks.push({ id: "url", label: "URL format", status: "fail", evidence: String(e) });
    return report(input);
  }
  let response: Response;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      response = await fetch(url.toString(), { signal: controller.signal, credentials: "omit" });
    } finally { clearTimeout(timeout); }
  } catch (e) {
    checks.push({ id: "fetch", label: "Browser fetch", status: "inconclusive", evidence: "Network, CORS or timeout: " + String(e) });
    return report(url.toString());
  }
  checks.push({ id: "http", label: "HTTP response", status: response.ok ? "pass" : "fail", evidence: "HTTP " + response.status });
  if (!response.ok) return report(url.toString());
  try {
    const body = await response.text();
    if (body.length > 1024 * 1024) throw new Error("Response exceeds 1 MiB inspection limit.");
    const json: unknown = JSON.parse(body);
    checks.push({ id: "json", label: "Valid JSON", status: "pass", evidence: "JSON parsed." });
    const object = json !== null && typeof json === "object" && !Array.isArray(json);
    checks.push({ id: "root", label: "JSON object root", status: object ? "pass" : "fail", evidence: object ? "Object root found." : "Root is not an object." });
  } catch (e) {
    checks.push({ id: "json", label: "Valid JSON", status: "fail", evidence: String(e) });
  }
  checks.push({ id: "schema", label: "Official schema validation", status: "inconclusive", evidence: "Not yet implemented." });
  checks.push({ id: "runtime", label: "Agent interoperability", status: "inconclusive", evidence: "Not yet implemented." });
  return report(url.toString());
}
