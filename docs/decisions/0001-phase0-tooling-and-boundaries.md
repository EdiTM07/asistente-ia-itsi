# ADR 0001: Herramientas de calidad y reglas de límites en Fase 0

- **Fecha**: 2026-12-07
- **Estado**: Aceptada

## Contexto

La Fase 0 requiere inicializar `backend/` y `frontend/` en JavaScript (ES Modules, sin TypeScript), con ESLint (flat config), Prettier, Vitest, reglas de importación que impidan saltarse capas y soporte para commits convencionales.

## Decisión

1. **ESLint v9 (flat config) + `eslint-plugin-boundaries` + `eslint-config-prettier`**:
   - Se eligió `eslint-plugin-boundaries` en ambos proyectos para expresar reglas de arquitectura de forma declarativa sobre flat config sin requerir resolvers de TypeScript.
   - En `backend/`, se definen tipos de elementos (`routes`, `controller`, `service`, `repository`, `module-public`, `module-internal`, `core`, `infrastructure`, `shared`, `config`, `app`) impidiendo:
     - `controller` → `repository`
     - `service` → `express`, `routes`, `controller`
     - `core` → `infrastructure`, `modules`, `app`
     - `modules` → archivos internos de otros módulos (solo `index.js`)
   - En `frontend/`, se impide que componentes (`components`) importen directamente `services` o `shared/api` (prohibido hacer fetch en componentes), y que cualquier archivo importe `@supabase/*` (el frontend nunca accede directamente a Supabase).
   - Se activa `no-console: "error"` en código fuente de producción en ambas apps.
2. **Prettier compartido en la raíz** (`.prettierrc` + `.prettierignore`) para garantizar formato uniforme en todo el monorepo.
3. **Vitest** configurado con `passWithNoTests: true` en Fase 0 para que `npm test` pase limpiamente mientras aún no existen módulos implementados (en fases posteriores se añaden pruebas reales por módulo).
4. **Commits convencionales** validados mediante `husky` (hook `commit-msg` ligero en Node.js sin dependencias pesadas) y `lint-staged` en `pre-commit`.

## Consecuencias

- Cualquier violación de capas o intento de usar `console.log` o `@supabase/*` en el frontend falla inmediatamente en `npm run lint`.
- No se introduce TypeScript ni archivos `.ts`/`.tsx`/`tsconfig.json`.
