export function address(raw: string | null) {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase().replace(/\.$/, "");
    if (
      !["https:", "http:"].includes(u.protocol) ||
      u.username ||
      u.password ||
      u.port ||
      !/^[a-z0-9.-]+\.[a-z][a-z0-9-]+$/.test(host) ||
      /\.(localhost|local|internal|lan|home|invalid|onion)$/.test(host)
    )
      return null;
    return u;
  } catch {
    return null;
  }
}
