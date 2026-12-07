# AGENTS.md — Reglas del repositorio Asistente ITSI

## Objetivo
Asistente virtual web (chat texto + voz, también como burbuja incrustable) que responde consultas
administrativas de un instituto usando EXCLUSIVAMENTE documentos oficiales cargados por el personal (RAG),
cita siempre la fuente y genera tickets de derivación cuando no puede responder.
Incluye panel de administración con reportes.

## Lenguaje y herramientas
- JavaScript moderno (ES Modules). PROHIBIDO TypeScript, .ts, .tsx y tsconfig.
- Tipado documental con JSDoc (@typedef, @param, @returns) en funciones públicas y contratos.
- Node.js LTS vigente, React (JSX) + Vite, Express, Supabase (PostgreSQL + pgvector, Auth, Storage), Docker Compose.
- Idioma de la interfaz y de los mensajes al usuario: español. Código, nombres y commits: inglés.

## Supabase (reglas)
- Supabase es la ÚNICA base de datos, el único sistema de autenticación y el único almacenamiento de archivos.
- Desarrollo: Supabase LOCAL con la CLI (`supabase start`). Nube: proyecto Supabase para piloto/producción.
- Las tablas de la aplicación viven en el esquema propio `itsi` (NO en `public`), con RLS activado y SIN políticas
  para `anon` ni `authenticated` (denegar todo). El backend es el único que accede a los datos.
- El frontend NUNCA accede directamente a tablas ni a Storage. Solo habla con el backend (`/api/v1`).
- La clave secreta (service/secret) y la cadena de conexión SOLO existen en el backend y en variables de entorno.
- Migraciones SOLO con la CLI de Supabase en `supabase/migrations/`. Nada de SQL manual no versionado.
- Prohibido `db reset` o pruebas destructivas contra la nube.

## Arquitectura (no negociable)
- Monorepo con dos aplicaciones: `backend/` y `frontend/`, más `supabase/`, `docker/`, `docs/`, `scripts/`.
- Backend por módulos (feature-based) con capas: routes → controller → service → repository.
  - routes: solo define rutas y middlewares. Nada de lógica.
  - controller: traduce HTTP ↔ servicio (lee request, valida con esquema, llama al servicio, responde). Sin SQL ni reglas de negocio.
  - service: reglas de negocio. No importa express. No escribe SQL.
  - repository: SOLO SQL parametrizado. Devuelve filas mapeadas a objetos de dominio.
  - Un módulo NO importa archivos internos de otro módulo: solo su API pública (`index.js`).
- Dependencias externas (IA, notificaciones, almacenamiento, verificación de sesión) detrás de PUERTOS (JSDoc)
  y ADAPTADORES en `infrastructure/`. Cambiar de proveedor no debe tocar servicios.
- Inyección de dependencias manual en un único composition root (`backend/src/container.js`).
- Frontend por funcionalidades (features). Un componente = un archivo = una responsabilidad.
  - Componentes de UI solo renderizan. La lógica va en hooks. Las llamadas HTTP van en services. Las constantes en archivos de constantes.
  - Prohibido hacer fetch dentro de un componente. Prohibido mezclar dos componentes en un archivo.
  - Cada componente vive en su carpeta con `index.js` que lo reexporta.
  - Máximo ~150 líneas por componente y ~200 por archivo de lógica; si excede, dividir.
- Ninguna "carpeta cajón" (utils gigante, helpers genérico). Cada utilidad con nombre y propósito concretos.

## Calidad
- ESLint + Prettier obligatorios. Reglas de importación que impidan saltarse capas.
- Cada módulo de backend con pruebas unitarias de servicio y pruebas de integración de rutas.
- Cada hook y componente no trivial del frontend con pruebas (Vitest + Testing Library).
- Ningún `console.log` en código de producción: usar el logger.
- Nunca capturar un error y silenciarlo. Errores tipados y registrados con contexto (sin datos personales).
- Commits convencionales (feat:, fix:, chore:, docs:, test:, refactor:).

## Seguridad
- Ninguna clave en el frontend ni en el repositorio. Todo por variables de entorno. `.env` en .gitignore.
- Validar TODA entrada con esquemas (Zod). SQL siempre parametrizado.
- Contenedores sin root.
- No enviar datos personales a la IA: enmascarar antes (cédula, correo, teléfono).

## Antialucinación (regla de producto)
- El asistente responde solo con el contexto recuperado. Sin contexto suficiente NO se llama al modelo de chat.
- Toda respuesta incluye fuentes verificadas en servidor (cada id citado debe existir en lo recuperado).

## Definición de terminado (por fase)
- Lint sin errores, pruebas en verde, `make up` funcional, criterios de aceptación de la fase cumplidos,
  documentación actualizada (README / docs), sin TODOs sueltos sin registrar en `docs/backlog.md`.S