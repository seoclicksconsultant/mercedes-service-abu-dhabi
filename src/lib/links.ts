import { BIZ } from '../data/business';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Site-relative link that respects `base`: link('contact/') */
export const link = (path = '') => `${base}/${path}`;
/** Absolute URL, for canonical tags and schema */
export const abs = (path = '') => new URL(link(path), import.meta.env.SITE).href;

export const waLink = (text: string) => `https://wa.me/${BIZ.wa}?text=${encodeURIComponent(text)}`;
// One friendly, generic message about a Mercedes: no business name, no service name, no mention of a website.
export const WA_TEXT = 'Hello! 👋 My Mercedes needs some attention. Could you let me know your next available slot?';
export const WA_BOOK = waLink(WA_TEXT);
export const waFrom = (area: string) => waLink(`Hello! 👋 I'm in ${area} and my Mercedes needs some attention. Could you help me out?`);
export const BUSINESS_ID = new URL('#business', abs()).href;

const plain = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<');
export type Faq = [question: string, answer: string];
export const faqSchema = (items: Faq[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: plain(q), acceptedAnswer: { '@type': 'Answer', text: plain(a) } })),
});
/** Lower-case for use mid-sentence, keeping acronyms such as AC or ABS. */
export const lower = (s: string) => s.replace(/\b[A-Z][a-z]+\b/g, (w) => w.toLowerCase());
