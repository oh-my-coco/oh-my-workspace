import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwind from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
const ui = fileURLToPath(new URL('./ui', import.meta.url))
export default defineConfig({
  root: ui,
  plugins: [vue(), tailwind()],
  resolve: { alias: { '@': ui, '@omw/ui': ui + '/shared/index.ts' } },
  build: { target: 'safari16', outDir: '../dist', emptyOutDir: true },
  test: { environment: 'jsdom', include: ['**/*.spec.js'] },
})
