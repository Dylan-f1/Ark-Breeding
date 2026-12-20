/**
 * D-45: the site has one address, https://wayofark.com. The other names attached to the Worker
 * (www, the .fr kept to protect the name, the old workers.dev address) redirect to it, path and
 * query kept, so that search engines and Discord only ever see one origin.
 */
export const CANONICAL_HOST = "wayofark.com";
export const CANONICAL_ORIGIN = `https://${CANONICAL_HOST}`;

const SECONDARY_HOSTS = new Set(["www.wayofark.com", "wayofark.fr", "www.wayofark.fr"]);

/**
 * Only an explicit list of hosts redirects: localhost, 127.0.0.1, [::1] (local `wrangler dev`,
 * e2e tests of the CI) and any unknown host pass through untouched.
 */
export function isSecondaryHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return SECONDARY_HOSTS.has(host) || host.endsWith(".workers.dev");
}

/**
 * The redirect to the canonical address, or null when the request is already there (or local).
 * 301 for GET and HEAD; 308 otherwise, so that a POST stays a POST with its body.
 */
export function canonicalRedirect(request: Request): Response | null {
  const url = new URL(request.url);
  if (!isSecondaryHost(url.hostname)) return null;
  const method = request.method.toUpperCase();
  const status = method === "GET" || method === "HEAD" ? 301 : 308;
  return new Response(null, {
    status,
    headers: { Location: `${CANONICAL_ORIGIN}${url.pathname}${url.search}` },
  });
}
