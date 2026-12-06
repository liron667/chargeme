// Cloudflare Worker: the app's only backend. Holds the NAP OCPI token (a secret) and caches the feed.
// Setup once the Ministry approves your third-party access:
//   wrangler secret put NAP_TOKEN
//   set NAP_LOCATIONS_URL / NAP_TARIFFS_URL in wrangler.toml (from the NAP's OCPI /versions endpoint)
// ponytail: refetches the full list every 30s; switch to OCPI date_from deltas if the NAP rate-limits.

async function getAll(url, token) {
  const out = [];
  while (url) {
    const r = await fetch(url, { headers: { Authorization: `Token ${token}` } });
    if (!r.ok) throw new Error(`${url} -> HTTP ${r.status}`);
    const body = await r.json();
    if (body.status_code !== 1000) throw new Error(`OCPI ${body.status_code}: ${body.status_message}`);
    out.push(...body.data);
    url = r.headers.get('Link')?.match(/<([^>]+)>;\s*rel="next"/)?.[1]; // OCPI pagination
  }
  return out;
}

export default {
  async fetch(req, env, ctx) {
    if (new URL(req.url).pathname !== '/feed') return new Response('Not found', { status: 404 });
    const cache = caches.default;
    const hit = await cache.match(req);
    if (hit) return hit;
    const token = btoa(env.NAP_TOKEN); // OCPI 2.2+ sends the credentials token base64-encoded
    const [locations, tariffs] = await Promise.all([
      getAll(env.NAP_LOCATIONS_URL, token),
      getAll(env.NAP_TARIFFS_URL, token),
    ]);
    const res = Response.json(
      { locations: locations.filter((l) => l.publish !== false), tariffs },
      { headers: { 'Cache-Control': 'public, max-age=30' } },
    );
    ctx.waitUntil(cache.put(req, res.clone()));
    return res;
  },
};
