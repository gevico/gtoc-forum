import { fileURLToPath } from 'node:url'

const directory = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineNuxtConfig({
  compatibilityDate: '2026-12-03',
  devtools: { enabled: false },
  components: [{ path: '~/components', pathPrefix: false }],
  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      meta: [{ name: 'theme-color', content: '#071221' }],
    },
  },
  features: { noScripts: true },
  experimental: {
    // Nuxt would otherwise write <slug>.html/_payload.json beneath an existing file.
    payloadExtraction: false,
    appManifest: false,
    speculationRules: false,
  },
  nitro: {
    publicAssets: [
      { dir: directory('./app/assets/css/'), baseURL: '/assets', fallthrough: true },
      { dir: directory('../docs/'), baseURL: '/docs' },
      { dir: directory('../asserts/'), baseURL: '/asserts' },
    ],
    prerender: {
      crawlLinks: false,
      failOnError: true,
      ignore: ['/200.html', '/404.html'],
    },
  },
})
