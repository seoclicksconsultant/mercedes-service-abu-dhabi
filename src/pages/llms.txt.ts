import { getCollection } from 'astro:content';
import { abs } from '../lib/links';
import { BIZ } from '../data/business';

// llms.txt (https://llmstxt.org): a short, plain guide to the site for AI assistants, with absolute links on the live domain.
export async function GET() {
  const services = (await getCollection('services')).sort((a, b) => a.data.order - b.data.order);
  const body = `# ${BIZ.name}

> Independent Mercedes workshop in Musaffah M-37, Abu Dhabi, UAE. A branch of ${BIZ.group}, operating as ${BIZ.operator} since June 2016.
> Servicing, diagnostics and repairs for Mercedes cars, with a written quote before any work starts. Not a Mercedes-Benz dealer or affiliate.

- Address: ${BIZ.address}
- Phone and WhatsApp: ${BIZ.phone}
- Email: ${BIZ.email}
- Hours: Mon–Sat 9 AM–10 PM, Sun 9 AM–7 PM
- Google rating: ${BIZ.rating} from ${BIZ.reviews} reviews

## Main pages

- [Mercedes service and repair in Abu Dhabi](${abs()}): home page, services, 360-degree check, models, areas served and FAQs
- [About us](${abs('about-us/')}): story since 2016, standards, team and workshop
- [Contact us](${abs('contact-us/')}): phone, WhatsApp, email, opening hours and directions

## Services

${services.map((s) => `- [Mercedes ${s.data.short}](${abs(`${s.id}/`)}): ${s.data.blurb}`).join('\n')}

## Policies

- [Privacy policy](${abs('privacy-policy/')})
- [Terms and conditions](${abs('terms-conditions/')})

## Optional

- [Sitemap](${abs('sitemap.xml')})
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
