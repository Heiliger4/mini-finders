import dns from "node:dns";
import net from "node:net";

dns.setDefaultResultOrder("ipv4first");
if (typeof net.setDefaultAutoSelectFamily === "function") {
  net.setDefaultAutoSelectFamily(true);
}
if (typeof net.setDefaultAutoSelectFamilyAttemptTimeout === "function") {
  net.setDefaultAutoSelectFamilyAttemptTimeout(250);
}

const originalLookup = dns.lookup.bind(dns) as (...args: unknown[]) => unknown;

dns.lookup = ((hostname: string, options: unknown, callback?: unknown) => {
  if (typeof options === "function") {
    return originalLookup(hostname, { family: 4, all: false }, options);
  }
  const opts = typeof options === "number" ? { family: 4 } : { ...(options as object), family: 4 };
  return originalLookup(hostname, opts, callback);
}) as typeof dns.lookup;
