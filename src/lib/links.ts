import { BIZ } from '../data/business';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Site-relative link that respects `base`: link('contact/') */
export const link = (path = '') => `${base}/${path}`;
/** Absolute URL, for canonical tags and schema */
export const abs = (path = '') => new URL(link(path), import.meta.env.SITE).href;

export const waLink = (text: string) => `https://wa.me/${BIZ.wa}?text=${encodeURIComponent(text)}`;
export const WA_BOOK = waLink('Hello Mercedes Service Abu Dhabi, I would like to book my Mercedes in.');
export const BUSINESS_ID = new URL('#business', abs()).href;

const plain = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<');
export type Faq = [question: string, answer: string];
export const faqSchema = (items: Faq[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: plain(q), acceptedAnswer: { '@type': 'Answer', text: plain(a) } })),
});
