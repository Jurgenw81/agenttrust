"use client";
import { useState, type FormEvent } from "react";

type Stage = { status: "pass" | "fail" | "inconclusive"; label: string; evidence: string };
type PeerManifest = { networks?: Array<{ name?: string; front_man?: string }> };

export default function PeerExecution() {
  const [site, setSite] = useState("");
  const [network, setNetwork] = useState("");
  const [message, setMessage] = useState("Hello. Identify your network and explain what you can do in one sentence.");
  const [router, setRouter] = useState("");
  const [key, setKey] = useState("");
  const [stages, setStages] = useState<Stage[]>([]);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastRun, setLastRun] = useState<{ peer: string; network: string; at: string } | null>(null);
  const add = (status: Stage["status"], label: string, evidence: string) =>
    setStages(current => [...current, { status, label, evidence }]);

  async function run(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setStages([]); setAnswer(""); setLastRun(null);
    try {
      const url = new URL(site.trim());
      if (url.protocol !== "https:" || url.port || url.username || url.password || url.search || url.hash)
        throw new Error("Use an HTTPS peer site URL without credentials, port, query or fragment.");
      const base = url.pathname.endsWith(".json") ? new URL("./", url) :
        new URL(url.href.endsWith("/") ? url.href : url.href + "/");
      if (base.origin === location.origin) throw new Error("Choose a different website for a peer test.");
      // Discovery precedes any consent to run. No model key is sent to this fetch.
      const response = await fetch(new URL("agent-manifest.json", base), {
        mode: "cors", credentials: "omit", redirect: "error", signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) throw new Error("Manifest HTTP " + response.status);
      const manifest = await response.json() as PeerManifest;
      const selected = manifest.networks?.find(item => item.name === network.trim()) ||
        (!network.trim() && manifest.networks?.length === 1 ? manifest.networks[0] : undefined);
      if (!selected?.name || !selected.front_man || !/^[a-zA-Z0-9_-]{1,100}$/.test(selected.name))
        throw new Error("Enter an exact published network name, or use a manifest containing one network.");
      add("pass", "Peer discovery", selected.name + " at " + base.href);
      const target = new URL(encodeURIComponent(selected.name), base);
      // A fresh explicit decision is required for every execution; denial sends no inference request.
      const approved = window.confirm(
        "Run the remote agent network '" + selected.name + "' from " + base.origin +
        " in this browser?\n\nYour prompt will be sent to the configured AI inference provider. " +
        "A BYOK credential, if supplied, is used only by the browser runtime. " +
        "Remote network instructions and tools will execute under runtime controls.\n\nContinue?"
      );
      if (!approved) {
        add("pass", "User consent", "Execution declined; no remote agent was invoked.");
        add("inconclusive", "Peer execution", "Not attempted after denial.");
        return;
      }
      add("pass", "User consent", "Explicit one-time approval for " + target.href);
      setLastRun({ peer: base.href, network: selected.name, at: new Date().toISOString() });
      const runtimeModule = "/peer-execution.js";
      const { Engine } = await import(/* webpackIgnore: true */ runtimeModule);
      const engine = new Engine({
        originUrl: new URL("/", location.href).href,
        sandboxWorkerUrl: new URL("/runtime/sandbox-worker.js", location.href).href,
        byokKey: key,
        routerOverride: router.trim()
      });
      // The publisher's closed policy remains intact. This approval is scoped to
      // this fresh engine instance and one peer origin, not persisted globally.
      await engine.loadTop();
      engine.runtimeAllowedPeers.add(base.href.replace(/\/$/, ""));
      engine.onConsent = async () => "decline"; // No nested peer hops are approved.
      const session = await engine.resolveRemote(target.href, [], undefined, engine.top.manifest);
      add("pass", "Peer runtime compilation", "Official browser runtime loaded and compiled " + selected.name);
      add("inconclusive", "Peer execution", "Invocation started; awaiting the inference provider.");
      const result = await session.invoke({ user_message: { text: message }, sly_data: {} });
      const output = typeof result === "string" ? result : result?.text;
      if (typeof output !== "string" || !output.trim() || output.startsWith("Error from "))
        throw new Error(output || "Peer returned no readable response.");
      setAnswer(output);
      setStages(current => current.filter(stage => !(stage.label === "Peer execution" && stage.evidence.startsWith("Invocation started"))));
      add("pass", "Peer agent execution", "Remote front agent returned a response.");
      add("inconclusive", "Credential isolation", "No automated credential-leak or sandbox isolation audit was performed.");
    } catch (error) {
      setStages(current => current.filter(stage => !(stage.label === "Peer execution" && stage.evidence.startsWith("Invocation started"))));
      add("inconclusive", "Peer execution", String(error));
    } finally { setBusy(false); setKey(""); }
  }
  return <section className="card">
    <h2>Remote agent execution (experimental)</h2>
    <p>Run a published peer agent in your browser using the official runtime. Each attempt requires explicit approval. The inference provider may charge for model usage.</p>
    <form onSubmit={run}>
      <input type="url" aria-label="Peer manifest or site URL" required placeholder="https://peer.example/agent-manifest.json" value={site} onChange={event => setSite(event.target.value)} />
      <input aria-label="Published network name" placeholder="Network name (optional for single-network sites)" value={network} onChange={event => setNetwork(event.target.value)} />
      <input aria-label="Inference router URL" type="url" placeholder="Inference router URL (optional)" value={router} onChange={event => setRouter(event.target.value)} />
      <input aria-label="Inference API key" type="password" autoComplete="off" placeholder="Inference API key (optional; kept in this component)" value={key} onChange={event => setKey(event.target.value)} />
      <textarea aria-label="Message to peer agent" maxLength={1000} required value={message} onChange={event => setMessage(event.target.value)} />
      <button disabled={busy}>{busy ? "Running peer…" : "Request peer execution"}</button>
    </form>
    {stages.length > 0 && <ul aria-live="polite">{stages.map((stage, index) =>
      <li key={index}><strong className={stage.status}>{stage.status.toUpperCase()}</strong> — {stage.label}<br /><small>{stage.evidence}</small></li>)}</ul>}
    {lastRun && <p><small>Last approved attempt: {lastRun.network} at {lastRun.peer} — {lastRun.at}</small></p>}
    {answer && <div><h3>Peer response</h3><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{answer}</pre></div>}
  </section>;
}
