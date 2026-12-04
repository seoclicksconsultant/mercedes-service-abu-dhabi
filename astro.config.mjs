import { defineConfig } from 'astro/config';

// The site lives at the root of its address: no slug in front of the home page.
// Until a custom domain is connected, GitHub Pages itself adds /mercedes-service-abu-dhabi/,
// so .github/workflows/deploy.yml passes that in as SITE_BASE for the live build only.
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://seoclicksconsultant.github.io',
  base: process.env.SITE_BASE ?? '/',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
});
