"use client";
import { useState, type FormEvent } from "react";

type Probe = { label: string; status: "pass" | "fail" | "inconclusive"; evidence: string };
type Manifest = { networks?: Array<{ name?: string; front_man?: string; hocon?: string }> };

export default function PeerProbe() {
  const [url, setUrl] = useState("");
  const [checks, setChecks] = useState<Probe[]>([]);
  const [busy, setBusy] = useState(false);
  async function run(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const results: Probe[] = [];
    const add = (label: string, status: Probe["status"], evidence: string) => {
      results.push({ label, status, evidence });
      setChecks([...results]);
    };
    try {
      const entered = new URL(url);
      if (entered.protocol !== "https:" || entered.username || entered.password || entered.port) {
        throw new Error("Enter a public HTTPS URL without credentials or a custom port.");
      }
      const manifestUrl = entered.pathname.endsWith(".json") ? entered :
        new URL("agent-manifest.json", entered.pathname.endsWith("/") ? entered : entered.href + "/");
      if (manifestUrl.origin === location.origin) throw new Error("Use a different origin to test cross-site access.");
      if (manifestUrl.search || manifestUrl.hash) throw new Error("Query strings and fragments are unsupported.");
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      try {
        // Browser-enforced CORS is essential here: a server-side proxy would hide failures.
        const response = await fetch(manifestUrl, { mode: "cors", credentials: "omit", redirect: "error", signal: controller.signal });
        if (!response.ok) {
          add("Cross-origin manifest fetch", response.status === 404 || response.status === 410 ? "fail" : "inconclusive", "HTTP " + response.status);
          return;
        }
        const text = await response.text();
        if (text.length > 1024 * 1024) throw new Error("Manifest exceeds 1 MiB.");
        const manifest = JSON.parse(text) as Manifest;
        add("Cross-origin manifest fetch", "pass", "Browser retrieved " + manifestUrl.href + " with CORS.");
        const entry = manifest.networks?.[0];
        if (!entry || !entry.name || !entry.front_man || !entry.hocon) {
          add("Network discovery", "fail", "No usable first network with name, front_man and hocon.");
          return;
        }
        add("Network discovery", "pass", entry.name + " (front: " + entry.front_man + ")");
        const networkUrl = new URL(entry.hocon, manifestUrl);
        if (networkUrl.protocol !== "https:" || networkUrl.username || networkUrl.password || networkUrl.port ||
            networkUrl.search || networkUrl.hash) {
          add("Network URL", "fail", "Network URL is not an allowed public HTTPS URL.");
          return;
        }
        const networkResponse = await fetch(networkUrl, { mode: "cors", credentials: "omit", redirect: "error", signal: controller.signal });
        if (!networkResponse.ok) {
          add("Cross-origin network fetch", networkResponse.status === 404 || networkResponse.status === 410 ? "fail" : "inconclusive", "HTTP " + networkResponse.status);
          return;
        }
        const graphText = await networkResponse.text();
        if (graphText.length > 1024 * 1024) throw new Error("Network exceeds 1 MiB.");
        const graph = JSON.parse(graphText) as { tools?: Array<{ name?: string }> };
        add("Cross-origin network fetch", "pass", "Browser retrieved " + networkUrl.href + " with CORS.");
        add("Front agent resolution", graph.tools?.some(agent => agent.name === entry.front_man) ? "pass" : "fail",
          "Front agent " + entry.front_man + (graph.tools?.some(agent => agent.name === entry.front_man) ? " exists." : " was not found."));
        add("Remote execution and consent", "inconclusive", "This probe verifies browser discovery only. It does not invoke a remote agent or test consent.");
      } finally { clearTimeout(timer); }
    } catch (error) {
      add("Cross-origin browser access", "inconclusive", String(error) + ". Browser network and CORS errors may be indistinguishable.");
    } finally { setBusy(false); }
  }
  return <section className="card">
    <h2>Cross-site interoperability probe</h2>
    <p>Test whether your browser can discover a different site's public agent manifest and network graph. No API key is sent and no agent is executed.</p>
    <form onSubmit={run}>
      <input type="url" required aria-label="Peer website URL" placeholder="https://peer.example/agent-manifest.json" value={url} onChange={event => setUrl(event.target.value)} />
      <button disabled={busy}>{busy ? "Testing…" : "Test browser interoperability"}</button>
    </form>
    {checks.length > 0 && <ul aria-live="polite">{checks.map((check, index) =>
      <li key={index}><strong className={check.status}>{check.status.toUpperCase()}</strong> — {check.label}<br /><small>{check.evidence}</small></li>
    )}</ul>}
  </section>;
}
