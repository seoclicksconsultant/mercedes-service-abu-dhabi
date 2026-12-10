# Mercedes Star Forge

Astro landing site for Mercedes Star Forge, the Mercedes workshop of Al Zaabi Autocare, targeting "Mercedes service / repair Abu Dhabi". Workshop: Plot No. 69, Musaffah M-37, Abu Dhabi. Output is static HTML.

## Run it

Needs Node 22.23 or newer.

```bash
npm install
npm run dev       # http://localhost:4321/
npm run build     # writes dist/
npm run preview   # serves dist/
npm run check     # type check
```

## Where things are

| What | Where |
| --- | --- |
| Phone, email, address, form endpoint (`formEndpoint`), reviews | `src/data/business.ts` |
| Area distances and Google directions links | `src/data/areas.ts` |
| Copy for the nine service pages | `src/content/services/*.md` (frontmatter: meta title, description, menu order, photos) |
| Home, About, Contact, legal pages | `src/pages/*.astro` |
| Service page template | `src/pages/[service].astro`, with the copy read by `src/lib/copy.ts` |
| Header, footer, logo, symptom gauge, form and other parts | `src/components/` |
| Head tags, robots tag, business schema | `src/layouts/Base.astro` |
| 3D Mercedes-AMG GT by Yan Carvalho (CC BY 4.0; the licence requires credit, kept in `public/models/CREDITS.txt`) | `public/models/` |
| 3D parts built in code, and the stage (drag, X-ray, repair run, take apart) | `src/scripts/models.ts`, `src/scripts/stage.ts` |
| Gauge, menus, carousel, areas map, scroll bars, form | `src/scripts/site.ts` |
| Colours and styles | `src/styles/site.css` |
| Images | `src/assets/img/` (all from alzaabiautocare.com) |

Colours and font (Archivo) match alzaabiautocare.com: ink `#0b0c0e`, red `#c4282c`, bright red `#e1373b`, deep red `#8f1c20`, paper `#f5f5f4`.

## Content rules

- Always write the discount as "up to 35% off repairs".
- Workshop hours: Mon–Sat 9:00 AM–10:00 PM, Sunday 9:00 AM–7:00 PM. Never say the workshop is open 24 hours. Customer support is 24/7.
- Free pickup and drop-off always carries the service-contract condition. Free car wash is with service.
- Use only the supplied figures.
- Never write "service center". Use "service workshop" or "workshop".
- No breadcrumbs. Tables stay tables on phones.

## Deploy

The site sits at the root of its address. Until a custom domain is connected, GitHub Pages adds the repository name, so the workflow sets `SITE_BASE`. With a custom domain, remove that line and set `SITE_URL`.

Pages are `noindex, nofollow` (set in `src/layouts/Base.astro`). `.github/workflows/deploy.yml` builds and publishes to GitHub Pages on a push to `main`. Before the first push, set the repository's Settings → Pages → Source to "GitHub Actions". 

## SEO rules built in

- **Domain:** https://mercedeworkshop.com, set as `site` in `astro.config.mjs`. Canonicals, schema, `llms.txt`, `robots.txt` and `sitemap.xml` are built from it.
- **Canonical:** every page has a self-referencing canonical built from its own clean path (no query string, no hash). See `src/layouts/Base.astro`.
- **Redirects (Cloudflare Worker):** `worker/index.js`, wired up in `wrangler.jsonc`, runs before the static files.
  It sends http, www and workers.dev requests, `/index.html`, paths without a trailing slash and the old `/contact/` to the final `https://mercedeworkshop.com/.../` URL in one 301 hop.
  Keep Cloudflare's "Always Use HTTPS" off. If it is on, http://www gets two hops: Cloudflare's own redirect first, then the Worker's.
- **Search URLs:** any URL with `s`, `q`, `search` or `query` in its query string gets `X-Robots-Tag: noindex, follow` from the Worker.
  The robots meta switches to `noindex, follow` there too.
- **Robots:** the site is `index, follow` (`Base.astro`).
  `/contact/` is only a fallback redirect page and stays `noindex, follow`.
- **GitHub Pages:** no longer deployed automatically. The workflow only runs by hand, so the github.io copy does not compete with the live domain.

## 3D posters

Each hero 3D scene shows a still image (`src/assets/img/poster-*.webp`, plus `-m` for phones) until WebGL draws its first frame,
so the first view is never empty. If a model, its colour or its camera changes, re-capture the posters on a transparent background
at 1440×900 (scale 1.5) and 402×844 (scale 2), from the scene's first still pose.
