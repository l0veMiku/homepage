// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://home.39miku.space',
  devToolbar: { enabled: false },
  integrations: [sitemap()],
});
