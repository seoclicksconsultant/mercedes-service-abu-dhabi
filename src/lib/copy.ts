// Reads the structure of a service page's Markdown (headings, tables, lists)
// so each part can be shown with its own component.
export type Block =
  | { t: 'h'; n: number; x: string }
  | { t: 'p'; x: string }
  | { t: 'table'; head: string[]; rows: string[][] }
  | { t: 'ul'; items: string[] };
export type Table = Extract<Block, { t: 'table' }>;
export interface Section { id: string; h: string; blocks: Block[] }

function inline(s: string) {
  return s
    .replace(/\\([^\w\s])/g, '$1')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .trim();
}
const heading = (s: string) => inline(s.replace(/\*\*/g, '').trim().replace(/:\s*$/, '')).replace(/Abu Dhabi/g, 'Abu&nbsp;Dhabi');
const slug = (s: string) => s.toLowerCase().replace(/<[^>]+>|&amp;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function parse(md: string): Block[] {
  const out: Block[] = [];
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || /^\*\*\\?\[/.test(line)) continue; // blank lines and the copy's [Button] lines
    const h = line.match(/^(?:\*\s+|\d+\.\s+)?(#{1,4})\s+(.*)$/);
    const last = out.at(-1);
    if (h) out.push({ t: 'h', n: h[1].length, x: heading(h[2]) });
    else if (line.startsWith('|')) {
      if (/^\|[\s|:-]+\|$/.test(line) && line.includes('--')) continue;
      const cells = line.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(inline);
      if (last?.t === 'table') last.rows.push(cells);
      else out.push({ t: 'table', head: cells, rows: [] });
    } else if (/^\*\s/.test(line)) {
      const item = inline(line.slice(2));
      if (last?.t === 'ul') last.items.push(item);
      else out.push({ t: 'ul', items: [item] });
    } else out.push({ t: 'p', x: inline(line) });
  }
  return out;
}

export function readCopy(md = '') {
  const blocks = parse(md);
  const sections: Section[] = [];
  let h1 = '', lead = '';
  for (const b of blocks) {
    if (b.t === 'h' && b.n === 1) h1 = b.x;
    else if (b.t === 'h' && (b.n === 2 || /^Book Your/i.test(b.x))) sections.push({ id: slug(b.x), h: b.x, blocks: [] });
    else if (sections.length) sections.at(-1)!.blocks.push(b);
    else if (b.t === 'p' && !lead) lead = b.x;
  }
  return { h1, lead, sections };
}

/** Heading + the blocks under it */
export interface Item { title: string; level: number; body: Block[] }
export function groupItems(blocks: Block[]) {
  const items: Item[] = [], intro: Block[] = [];
  for (const b of blocks) {
    if (b.t === 'h') items.push({ title: b.x, level: b.n, body: [] });
    else if (items.length) items.at(-1)!.body.push(b);
    else intro.push(b);
  }
  return { intro, items };
}

export const textOf = (blocks: Block[]) => blocks.flatMap((b) => (b.t === 'p' ? [b.x] : b.t === 'ul' ? b.items : [])).join(' ');

/** 3 = stop driving, 2 = book now, 1 = book soon */
export const urgency = (s: string) => (/stop|switch off|pull over/i.test(s) ? 3 : /\bnow\b|right away|call us/i.test(s) ? 2 : 1);
export const hasUrgency = (t: Table) => /urgen|what to do/i.test(t.head[2] ?? '');
export const signsTable = (sections: Section[]) => sections.find((s) => /^(Warning )?Signs/i.test(s.h))?.blocks.find((b): b is Table => b.t === 'table');
