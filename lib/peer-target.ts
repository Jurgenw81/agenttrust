export type PublishedNetwork = { name?: unknown; front_man?: unknown; hocon?: unknown };
export type PublishedManifest = { networks?: unknown };

export function resolvePeerTarget(input: string, requestedName: string, manifest: PublishedManifest) {
  const url = new URL(input.trim());
  if (url.protocol !== "https:" || url.port || url.username || url.password || url.search || url.hash)
    throw new Error("Peer URL must be HTTPS without credentials, custom port, query or fragment.");
  if (url.pathname.endsWith(".json") && !url.pathname.endsWith("/agent-manifest.json"))
    throw new Error("Only agent-manifest.json is supported as a manifest URL.");
  const base = url.pathname.endsWith("/agent-manifest.json") ? new URL("./", url) :
    new URL(url.href.endsWith("/") ? url.href : url.href + "/");
  if (!Array.isArray(manifest.networks)) throw new Error("Manifest networks must be an array.");
  const networks = manifest.networks as PublishedNetwork[];
  const name = requestedName.trim();
  const entry = name ? networks.find(item => item && item.name === name) :
    networks.length === 1 ? networks[0] : undefined;
  if (!entry || typeof entry.name !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(entry.name) ||
      typeof entry.front_man !== "string" || !entry.front_man.trim() ||
      typeof entry.hocon !== "string" || !entry.hocon.trim())
    throw new Error("Select an exact published network with name, front_man and hocon.");
  const graphUrl = new URL(entry.hocon, base);
  if (graphUrl.protocol !== "https:" || graphUrl.port || graphUrl.username || graphUrl.password ||
      graphUrl.search || graphUrl.hash)
    throw new Error("Network definition URL must be HTTPS without credentials, custom port, query or fragment.");
  return { base, entry: { name: entry.name, front_man: entry.front_man, hocon: entry.hocon }, graphUrl,
    manifestUrl: new URL("agent-manifest.json", base), target: new URL(encodeURIComponent(entry.name), base) };
}
