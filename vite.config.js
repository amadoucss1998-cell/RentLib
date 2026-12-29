import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { APP_NAME, TAGLINE } from './src/lib/brand.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), { name: 'brand', transformIndexHtml: (html) => html.replaceAll('%APP_NAME%', APP_NAME).replaceAll('%TAGLINE%', TAGLINE) }],
})
