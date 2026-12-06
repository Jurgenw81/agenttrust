# AgentTrust

Open-source interoperability testing for the Open Agentic Web.

**Status:** Early prototype with browser AI assistant and server-side publication inspection. Not a security certification or normative specification validator.

## Features
- Inspect public HTTPS website manifests through a server-side endpoint with DNS/IP validation and redirect blocking.
- Inspect MVP 0.3 agent-manifest.json, fetch declared network JSON, check front-agent references and duplicate agent names.
- Report missing manifest or network JSON (HTTP 404/410) as **FAIL** at the checked URL; ambiguous transport errors remain **INCONCLUSIVE**.
- Export a JSON report.
- Test cross-origin browser discovery and experimental consent-gated peer execution in one interface.

## Run locally
Requires Node.js 22+, Git, and internet access on first run. The predev/prebuild scripts copy the official Apache-2.0 browser runtime from the upstream agentic-web repository into the ignored `public/runtime/` directory. The fetched commit is recorded in `public/runtime/UPSTREAM_COMMIT.txt`; use `AGENTIC_WEB_REF` to choose a specific branch or tag.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Browser assistant

The page mounts the reference runtime against the site's own `agent-manifest.json` and `agenttrust.network.json`. Open **AI model settings** and supply a supported provider key to use the assistant. The key is handled by the browser runtime, not by an AgentTrust backend. The assistant can invoke the read-only `website_inspect_agent_manifest` site action, which uses the server-side inspector.

## Try a reference manifest

Use the official example manifest at https://raw.githubusercontent.com/cognizant-ai-labs/agentic-web/main/examples/marrow_point_pizza_agentified/agent-manifest.json . Server-side inspection avoids browser CORS restrictions, but only public HTTPS hosts are allowed.

## Browser discovery and peer execution

The unified **Remote agent execution (experimental)** panel has two actions: **Test browser discovery** fetches the peer manifest and network definition with browser-enforced CORS and verifies the front-agent reference without running an agent. **Request peer execution** first discovers the network, then asks for one-time permission before loading and invoking it. Inference router URL and API key fields are under **Advanced inference settings**. The browser test does not send an API key to the peer's manifest endpoint.

## Experimental remote execution

The **Remote agent execution** panel discovers a published peer, asks for explicit one-time consent, then uses the official browser runtime to compile and invoke the selected peer front agent. The top-level AgentTrust inference router (or visitor-provided router/key) is used; the peer cannot choose a destination for the visitor's key. No credentials are sent to manifest discovery requests. A denial stops before execution. Nested peer consent is denied in this test harness. Provider usage may incur charges. This is an experimental execution check, not an isolation audit or certification; results depend on browser CORS, provider availability, and runtime compatibility.

## Roadmap
1. Implement validation against the official Open Agentic Web schema.
2. Validate reference browser runtime boot and chat in CI and a real browser; pin an audited upstream revision.
3. Demonstrate user-approved cross-site agent interactions.
4. Add interoperability fixtures, evidence, and continuous monitoring.

Only test endpoints you are authorized to access. MIT licensed.
