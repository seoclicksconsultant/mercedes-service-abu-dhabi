// Cloudflare Worker in front of the static build (see wrangler.jsonc).
// 1. Self-referencing canonicals on any address: the build writes absolute URLs (canonical, og:url, schema,
//    sitemap) with whatever origin it was built for. Here that origin is swapped for the origin the visitor
//    actually used, so workers.dev, a preview URL or the final custom domain all point at themselves.
// 2. URLs with s, q, search or query parameters get "X-Robots-Tag: noindex, follow".
const SEARCH_PARAMS = ['s', 'q', 'search', 'query'];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    let res = await env.ASSETS.fetch(request);
    const type = res.headers.get('content-type') || '';

    if (res.status === 200 && /text\/html|xml/.test(type)) {
      let body = await res.text();
      const built = (body.match(/<link rel="canonical" href="(https?:\/\/[^/"]+)/) || body.match(/<loc>(https?:\/\/[^/<]+)/) || [])[1];
      if (built && built !== url.origin) body = body.split(built).join(url.origin);
      res = new Response(body, res);
      res.headers.delete('content-length');
      res.headers.delete('etag');
    }

    if (SEARCH_PARAMS.some((k) => url.searchParams.has(k))) {
      res = new Response(res.body, res);
      res.headers.set('X-Robots-Tag', 'noindex, follow');
    }
    return res;
  },
};
