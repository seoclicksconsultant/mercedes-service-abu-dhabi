import { BIZ } from '../data/business';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Site-relative link that respects `base`: link('contact/') */
export const link = (path = '') => `${base}/${path}`;
/** Absolute URL, for canonical tags and schema */
export const abs = (path = '') => new URL(link(path), import.meta.env.SITE).href;

export const waLink = (text: string) => `https://wa.me/${BIZ.wa}?text=${encodeURIComponent(text)}`;
// Plain messages about a Mercedes: no brand name, no mention of a website.
export const waMessage = (topic?: string) => (topic ? `Hi, I need help with ${topic} for my Mercedes.` : "Hi, I'd like to book my Mercedes in for a service.");
export const waAbout = (topic: string) => waLink(waMessage(topic));
export const WA_BOOK = waLink(waMessage());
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
