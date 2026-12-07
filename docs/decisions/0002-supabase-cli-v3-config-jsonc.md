# ADR 0002: Uso de `supabase/config.jsonc` con Supabase CLI v3

- **Fecha**: 2026-12-07
- **Estado**: Aceptada

## Contexto

El documento `ROADMAP.md` menciona `supabase/config.toml` para la configuración local de Supabase, e indica verificar los detalles vigentes de las herramientas al momento de implementar.

## Decisión

Al instalar la versión vigente de la CLI de Supabase (`supabase@3.5.0`) y ejecutar `supabase init`, la CLI genera por defecto `supabase/config.jsonc` con esquema JSON oficial (`https://supabase.com/schemas/config/v1.json`). Se adopta `supabase/config.jsonc` en lugar de convertirlo manualmente a TOML, manteniendo exactamente las reglas del proyecto:

- `api.schemas`: `["public", "graphql_public"]` (el esquema `itsi` NO está expuesto en la API de datos).
- `auth.enable_signup`: `false` (registro público deshabilitado).
- `auth.minimum_password_length`: `8`.

## Consecuencias

- Total compatibilidad con la CLI vigente de Supabase v3 y validación de esquema en editores.
- La configuración local y el despliegue de migraciones (`db push`, `db reset` local) funcionan sin advertencias de formato obsoleto.
