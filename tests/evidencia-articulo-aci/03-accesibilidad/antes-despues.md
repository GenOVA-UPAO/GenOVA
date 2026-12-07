# Accesibilidad: auditoría axe-core antes y después de las correcciones

Herramienta: `@axe-core/playwright` (axe 4.14), 58 casos (pantallas × estados × escritorio, escritorio oscuro y móvil), definidos en `tests/a11y/screens.spec.js`. Se cuentan los casos con violaciones de gravedad serious o critical. Las reglas se configuran en `tests/a11y/a11y-helpers.js`.

| Etapa | Conjunto de reglas | Casos con violaciones (de 58) | Regla incumplida | Corrida (CI, job «E2E BDD (playwright-bdd)», paso de auditoría a11y) |
|---|---|---|---|---|
| Antes | WCAG 2.0 A/AA | 6 | aria-prohibited-attr (serious) | https://github.com/GenOVA-UPAO/GenOVA/actions/runs/47745318480 (commit b170de8) |
| Después de la primera corrección | WCAG 2.0 A/AA | 0 | — | https://github.com/GenOVA-UPAO/GenOVA/actions/runs/47748608553 (commit 646e358, PR #253) |
| Antes (conjunto ampliado) | WCAG 2.0 y 2.1 A/AA | 26 | label-content-name-mismatch (serious) | https://github.com/GenOVA-UPAO/GenOVA/actions/runs/47745909642 (commit 28beb71, PR #254) |
| Intermedio | WCAG 2.0 y 2.1 A/AA | 8 | label-content-name-mismatch (serious) | https://github.com/GenOVA-UPAO/GenOVA/actions/runs/47750531883 (commit 1d18949, PR #254) |
| Después | WCAG 2.0 y 2.1 A/AA | 0 | — | https://github.com/GenOVA-UPAO/GenOVA/actions/runs/47752218343 (commit ccd8cf7, PR #254; fusionado en develop como 3bff235) |

Los conteos provienen de la línea final de Playwright en cada corrida («6 failed / 52 passed», «26 failed / 32 passed», «8 failed / 50 passed», «58 passed»).

Correcciones: PR #253 (`provider-coverage.tsx`) y PR #254 (`profile-footer.tsx`, `creation-toolbar.tsx`, `a11y-helpers.js`, `tests/README.md`).
