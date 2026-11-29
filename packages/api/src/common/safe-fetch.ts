import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

// Fetching a URL that a visitor supplied lets them aim the server at things only
// the server can reach: localhost, the database, the cloud metadata address,
// other services in the cluster. Everything here refuses those destinations.

export class UnsafeUrlError extends Error {}

function privateV4(ip: string) {
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

export function privateAddress(ip: string): boolean {
  if (isIP(ip) === 4) return privateV4(ip);
  const lowered = ip.toLowerCase();
  const mapped = lowered.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return privateV4(mapped[1]);
  return (
    lowered === "::" ||
    lowered === "::1" ||
    lowered.startsWith("fc") ||
    lowered.startsWith("fd") ||
    /^fe[89ab]/.test(lowered) ||
    lowered.startsWith("ff")
  );
}

function hostOf(value?: string | null) {
  if (!value) return null;
  try {
    return new URL(value).host.toLowerCase();
  } catch {
    return null;
  }
}

// Hosts we run ourselves and may fetch even when they are on a private address,
// such as local MinIO in development.
export function ownStorageHosts() {
  return [hostOf(process.env.R2_PUBLIC_BASE_URL), hostOf(process.env.R2_ENDPOINT)].filter(Boolean) as string[];
}

export async function assertPublicUrl(raw: string, allowHosts: string[] = []) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UnsafeUrlError("Not a valid URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new UnsafeUrlError("Only http and https URLs are allowed");
  if (url.username || url.password) throw new UnsafeUrlError("URLs with credentials are not allowed");
  if (allowHosts.includes(url.host.toLowerCase())) return url;
  const name = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(name) ? [name] : (await lookup(name, { all: true }).catch(() => [])).map((entry) => entry.address);
  if (addresses.length === 0) throw new UnsafeUrlError("Host could not be resolved");
  if (addresses.some((address) => privateAddress(address))) throw new UnsafeUrlError("That address is not reachable from here");
  return url;
}

// fetch() for visitor-supplied URLs. Each redirect is checked too, so a public
// page cannot bounce the request to an internal address.
export async function safeFetch(raw: string, init: RequestInit = {}, opts: { allowHosts?: string[]; maxRedirects?: number } = {}) {
  let target = raw;
  for (let hop = 0; hop <= (opts.maxRedirects ?? 3); hop++) {
    const url = await assertPublicUrl(target, opts.allowHosts);
    const res = await fetch(url, { ...init, redirect: "manual" });
    const location = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
    if (!location) return res;
    target = new URL(location, url).toString();
  }
  throw new UnsafeUrlError("Too many redirects");
}
