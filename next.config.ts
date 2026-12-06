import type { NextConfig } from "next";
const publicAgentFiles = ["/agent-manifest.json", "/agenttrust.network.json"];
const nextConfig: NextConfig = {
  async headers() {
    return publicAgentFiles.map(source => ({
      source,
      headers: [
        { key: "Access-Control-Allow-Origin", value: "*" },
        { key: "Access-Control-Allow-Methods", value: "GET, HEAD, OPTIONS" }
      ]
    }));
  }
};
export default nextConfig;
