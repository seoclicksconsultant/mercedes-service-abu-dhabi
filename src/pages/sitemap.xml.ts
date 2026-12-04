import { getCollection } from 'astro:content';
import { abs } from '../lib/links';

export async function GET() {
  const services = await getCollection('services');
  const paths = ['', 'about-us/', 'contact-us/', 'privacy-policy/', 'terms-conditions/', ...services.map((s) => `${s.id}/`)];
  const today = new Date().toISOString().slice(0, 10);
  const urls = paths.map((p) => `  <url><loc>${abs(p)}</loc><lastmod>${today}</lastmod></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml' } });
}
