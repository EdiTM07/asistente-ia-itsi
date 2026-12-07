# ADR 0004: Cookies httpOnly, CSRF y limitador de intentos de login (Fase 4)

- **Fecha**: 2026-12-07
- **Estado**: Aceptada

## Contexto

La Fase 4 requiere autenticar personal mediante Supabase Auth mediado por el backend, entregar los tokens únicamente en cookies `httpOnly` (`SameSite=Strict`), proteger rutas de administración contra CSRF y limitar intentos fallidos de login.

## Decisión

1. **Cookies de sesión**: `itsi_at` (acceso, 1 hora) e `itsi_rt` (refresco, 7 días), ambas con `httpOnly: true`, `sameSite: 'strict'`, `secure: env.cookieSecure` y `path: '/api/v1'`. Los tokens nunca se devuelven en el cuerpo JSON.
2. **Protección CSRF en administración**: las peticiones mutantes (`POST`, `PATCH`, `PUT`, `DELETE`) bajo `/api/v1/admin/*` requieren el encabezado personalizado `X-Requested-With` (p. ej. `XMLHttpRequest` o cualquier valor no vacío), lo que impide envíos cross-site simples con cookies.
3. **Limitador de intentos fallidos de login**: contador en memoria por clave `IP + email normalizado` (máximo 5 intentos fallidos en una ventana de 15 minutos). Al superarse, devuelve `429 RATE_LIMITED`; un login exitoso reinicia el contador de esa clave.
4. **Verificación de token con caché corta**: `SupabaseIdentityAdapter.verify` cachea el resultado por 30 s indexado por el hash SHA-256 del token; además, `authGuard` consulta siempre `itsi.profiles` para garantizar que un usuario desactivado (`is_active = false`) pierda acceso de forma inmediata.

## Consecuencias

- Ningún token de Supabase Auth es accesible desde JavaScript del navegador.
- Desactivar un usuario en `itsi.profiles` revoca su acceso al instante aunque su JWT siga vigente unos segundos en caché.
- En el futuro, si el backend escala a múltiples instancias, el store del limitador puede migrarse a Redis sin cambiar las rutas ni servicios.
