// Cloudflare Worker in front of the static build (see wrangler.jsonc).
// 1. One canonical address: any other host or scheme (http, www, workers.dev) and any non-canonical path
//    (/index.html, missing trailing slash, the old /contact/) is sent to its final URL in ONE 301 hop.
// 2. URLs with s, q, search or query parameters get "X-Robots-Tag: noindex, follow".
const SEARCH_PARAMS = ['s', 'q', 'search', 'query'];
const MOVED = { '/contact/': '/contact-us/' };

function finalPath(path) {
  path = path.replace(/\/index\.html$/, '/');
  if (!path.endsWith('/') && !/\.[a-z0-9]+$/i.test(path.split('/').pop())) path += '/';
  return MOVED[path] || path;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const canonical = new URL(env.CANONICAL_ORIGIN || 'https://mercedeworkshop.com');
    const target = new URL(finalPath(url.pathname) + url.search, canonical);
    if (target.href !== url.href) return Response.redirect(target.href, 301);

    let res = await env.ASSETS.fetch(request);
    if (SEARCH_PARAMS.some((k) => url.searchParams.has(k))) {
      res = new Response(res.body, res);
      res.headers.set('X-Robots-Tag', 'noindex, follow');
    }
    return res;
  },
};
