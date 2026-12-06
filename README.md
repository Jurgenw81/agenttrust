# AgentTrust

Open-source interoperability testing for the Open Agentic Web.

**Status:** Early browser-based prototype. Not a security certification or normative specification validator.

## Features
- Inspect a public HTTPS JSON manifest URL.
- Inspect MVP 0.3 agent-manifest.json, fetch declared network JSON, check front-agent references and duplicate agent names.
- Mark unsupported checks **inconclusive** instead of claiming compliance.
- Export a JSON report.

## Run locally
Requires Node.js 20.9+.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Try a reference manifest

Use the official example manifest at https://raw.githubusercontent.com/cognizant-ai-labs/agentic-web/main/examples/marrow_point_pizza_agentified/agent-manifest.json . Browser CORS restrictions may prevent inspecting some hosts.

## Roadmap
1. Implement validation against the official Open Agentic Web schema.
2. Integrate the official browser agent runtime.
3. Demonstrate user-approved cross-site agent interactions.
4. Add interoperability fixtures, evidence, and continuous monitoring.

Only test endpoints you are authorized to access. MIT licensed.
