import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { analyticsTag } from './src/analytics.js';

// Only in builds, so local development isn't counted.
const analytics = {
  name: 'analytics',
  apply: 'build',
  transformIndexHtml: (html) => html.replace('</body>', () => `${analyticsTag()}</body>`),
};

// BASE_PATH is set by the deploy workflow (e.g. "/cricstats/" for a GitHub Pages project site).
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react(), analytics],
});
