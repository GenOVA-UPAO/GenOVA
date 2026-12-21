import { defineConfig } from '@playwright/test'

// Config mínima para la auditoría axe-core (specs planos, sin BDD).
// Reusa el mismo webServer/baseURL que la suite e2e principal.
export default defineConfig({
  testDir: './a11y',
  timeout: 60000,
  workers: 1,
  globalSetup: './a11y/global-setup.js',
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:4200',
    // La interfaz detecta el idioma del navegador y los escenarios están en español.
    locale: 'es-PE',
    // axe mide el contraste de un frame: con las entradas animadas a mitad de
    // opacidad daría falsos positivos. La intro y la bienvenida ya no se muestran
    // bajo automatización (navigator.webdriver).
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
  },
  reporter: [['html', { outputFolder: 'playwright-report-a11y' }]],
  webServer: {
    command: 'pnpm --filter frontend dev',
    url: 'http://localhost:4200',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
})
