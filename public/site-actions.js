// Official runtime loads this module from agent-manifest.json.
// The read-only action invokes the exact same inspector used by the page.
export function registerActions(actions) {
  actions.register({
    name: "inspect_agent_manifest",
    description: "Inspect a public agentic website URL or agent-manifest.json URL. Returns evidence-based PASS, FAIL, and INCONCLUSIVE checks. Use when the visitor asks to inspect, validate, or check an agentic website. Do not claim security certification or complete compliance.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["url"],
      properties: {
        url: { type: "string", description: "HTTPS website or manifest URL to inspect." }
      }
    },
    async execute(args) {
      const inspect = window.agenttrustInspect;
      if (typeof inspect !== "function") return { ok: false, error: "Inspector is not ready. Reload the page." };
      try {
        return { ok: true, report: await inspect(args.url) };
      } catch (error) {
        return { ok: false, error: String(error) };
      }
    }
  });
}
