import { defineConfig } from 'astro/config';

// Live address: https://mercedeworkshop.com (served by the Cloudflare Worker in wrangler.jsonc).
// Canonicals, schema, llms.txt and sitemap.xml are all built from `site`. The Worker sends every other
// host (www, http, workers.dev) to this one in a single 301.
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://mercedeworkshop.com',
  base: process.env.SITE_BASE ?? '/',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
});
