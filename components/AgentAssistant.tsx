"use client";
import { useEffect } from "react";

export default function AgentAssistant() {
  useEffect(() => {
    const scriptId = "agenttrust-boot-module";
    if (!document.getElementById(scriptId)) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.type = "module";
      script.src = "/agenttrust-boot.js";
      document.body.appendChild(script);
    } else {
      window.dispatchEvent(new Event("agenttrust:mount"));
    }
  }, []);
  return <section className="card" aria-labelledby="agenttrust-assistant-title">
    <h2 id="agenttrust-assistant-title">Ask the AgentTrust assistant</h2>
    <p>Runs the published AgentTrust network in your browser using the reference runtime. Choose your own AI provider and API key in settings; AgentTrust does not receive your key.</p>
    <p id="agenttrust-agent-status" role="status">Loading browser agent runtime…</p>
    <div id="agenttrust-agent-app">
      <div data-ns-slot="header" />
      <div data-ns-slot="agents" />
      <details><summary>⚙ AI model settings</summary><div data-ns-slot="settings" /></details>
      <div data-ns-slot="chat" />
    </div>
  </section>;
}
