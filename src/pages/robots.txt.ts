import { abs } from '../lib/links';

// Whole site open to crawlers; search-style URLs are kept out of the index by X-Robots-Tag (worker/index.js).
export function GET() {
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${abs('sitemap.xml')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
