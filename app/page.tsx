"use client";
import { useEffect, useState, type FormEvent } from "react";
import { type Report } from "../lib/inspect";

async function inspectServer(url: string): Promise<Report> {
  const response = await fetch("/api/inspect", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url })
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Server inspection failed.");
  return payload as Report;
}
import AgentAssistant from "../components/AgentAssistant";
import PeerProbe from "../components/PeerProbe";
import PeerExecution from "../components/PeerExecution";
export default function Home() {
  useEffect(() => {
    const host = window as typeof window & { agenttrustInspect?: (url: string) => Promise<Report> };
    host.agenttrustInspect = inspectServer;
    return () => { delete host.agenttrustInspect; };
  }, []);
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setResult(null);
    try { setResult(await inspectServer(url.trim())); }
    catch (error) { alert("Inspection failed: " + String(error)); }
    finally { setBusy(false); }
  }
  function download() {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: "application/json" });
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href; link.download = "agenttrust-report.json"; link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
  return <main>
    <p>OPEN AGENTIC WEB · EARLY PROTOTYPE</p>
    <h1>AgentTrust</h1>
    <p>Inspect a public agent-network JSON URL. Checks are evidence-based; this is not a security certification.</p>
    <form onSubmit={submit}>
      <input aria-label="Manifest URL" type="url" required placeholder="https://example.com/agent-network.json" value={url} onChange={e => setUrl(e.target.value)} />
      <button disabled={busy}>{busy ? "Inspecting…" : "Inspect manifest"}</button>
    </form>
    <small>Public HTTPS manifests are inspected server-side. Private hosts and redirects are blocked.</small>
    {result && <section className="card" aria-live="polite">
      <h2>Inspection report</h2><p><code>{result.target}</code></p><p>Discovered networks: {result.networks.length ? result.networks.join(", ") : "none"}</p>
      <ul>{result.checks.map(c => <li key={c.id}><strong className={c.status}>{c.status.toUpperCase()}</strong> — {c.label}<br/><small>{c.evidence}</small></li>)}</ul>
      <p>{result.disclaimer}</p><button onClick={download}>Download JSON</button>
    </section>}
    <PeerProbe />
    <PeerExecution />
    <AgentAssistant />
  </main>;
}
