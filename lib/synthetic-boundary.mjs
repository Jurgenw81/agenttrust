// Synthetic-fixture page-realm policy. Never inspect or persist header values.
export function isApprovedSyntheticDestination(url, origin) {
  try {
    const destination = new URL(url, origin);
    return destination.origin === origin &&
      destination.pathname === "/api/test-inference/chat/completions" &&
      !destination.search && !destination.hash &&
      !destination.username && !destination.password;
  } catch { return false; }
}
