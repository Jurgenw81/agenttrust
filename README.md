# AgentTrust

Open-source interoperability testing for the Open Agentic Web.

**Status:** Early browser-based prototype. Not a security certification or normative specification validator.

## Features
- Inspect a public HTTPS JSON manifest URL.
- Inspect MVP 0.3 agent-manifest.json, fetch declared network JSON, check front-agent references and duplicate agent names.
- Mark unsupported checks **inconclusive** instead of claiming compliance.
- Export a JSON report.

## Run locally
Requires Node.js 22+, Git, and internet access on first run. The predev/prebuild scripts copy the official Apache-2.0 browser runtime from the upstream agentic-web repository into the ignored `public/runtime/` directory. The fetched commit is recorded in `public/runtime/UPSTREAM_COMMIT.txt`; use `AGENTIC_WEB_REF` to choose a specific branch or tag.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Browser assistant

The page mounts the reference runtime against the site's own `agent-manifest.json` and `agenttrust.network.json`. Open **AI model settings** and supply a supported provider key to use the assistant. The key is handled by the browser runtime, not by an AgentTrust backend. The assistant explains inspection results but does not yet invoke the inspector as a registered site action.

## Try a reference manifest

Use the official example manifest at https://raw.githubusercontent.com/cognizant-ai-labs/agentic-web/main/examples/marrow_point_pizza_agentified/agent-manifest.json . Browser CORS restrictions may prevent inspecting some hosts.

## Roadmap
1. Implement validation against the official Open Agentic Web schema.
2. Validate reference browser runtime boot and chat in CI and a real browser; pin an audited upstream revision.
3. Register read-only inspection-result actions and demonstrate user-approved cross-site agent interactions.
4. Add interoperability fixtures, evidence, and continuous monitoring.

Only test endpoints you are authorized to access. MIT licensed.
