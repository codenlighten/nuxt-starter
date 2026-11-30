// https://nuxt.com/docs/api/configuration/nuxt-config
import { SECURITY_HEADERS } from './shared/core/api'

export default defineNuxtConfig({
  modules: ['@nuxt/eslint'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  css: ['~/assets/app.css'],
  app: { head: { title: 'Notes', htmlAttrs: { lang: 'en' }, meta: [{ name: 'description', content: 'Nuxt starter' }] } },
  routeRules: { '/**': { headers: SECURITY_HEADERS } },
  nitro: { preset: 'node-server' },
})
