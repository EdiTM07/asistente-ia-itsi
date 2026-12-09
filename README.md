# Asistente Virtual ITSI

Asistente virtual web (chat de texto y voz, además de burbuja incrustable) para consultas administrativas del ITSI basado exclusivamente en documentos oficiales (RAG), con citas verificadas, generación de tickets de derivación y panel de administración con reportes.

## Estado actual

- **Fase 0 — Cimientos del repositorio**: estructura de carpetas, configuración base de Git/editor, `backend/` y `frontend/` inicializados en JavaScript (ES Modules, sin TypeScript), ESLint (flat config) con reglas de límites entre capas, Prettier, Vitest y commits convencionales.
- **Fase 1 — Supabase (local, esquema y migraciones)**: Supabase CLI instalada como dependencia de desarrollo, `supabase/config.jsonc` (registro público deshabilitado, esquema `itsi` fuera de la API), migraciones `0001`–`0013` (esquema `itsi`, `pgvector` 768 dims, `itsi.match_chunks`, bucket privado `documentos-originales`, RLS sin políticas para `anon`/`authenticated`), script de verificación `scripts/verify-supabase.js` y guía en [docs/supabase-setup.md](./docs/supabase-setup.md).
- **Fase 2 — Docker de las aplicaciones**: `docker-compose.yml`, `docker-compose.dev.yml`, `docker-compose.prod.yml`, Dockerfiles multi-etapa sin `root` (`backend`, `frontend` con Nginx no privilegiado), servicio `n8n` (zona `America/Guayaquil`), perfil opcional `cloudflared` y `.env.example`.
- **Fase 3 — Núcleo del backend**: validación estricta de entorno (`config/env.js` con Zod), logger estructurado (`pino` con redacción de campos sensibles), `request-id`, errores tipados y manejador en formato 8.1, middleware `validate`, helpers HTTP, pool `pg` con `search_path = itsi, extensions, public`, `withTransaction`, `container.js` (composition root), `app.js`/`server.js` con cierre ordenado y módulo `system` (`GET /api/v1/health` y `GET /api/v1/admin/system/verify`).
- **Fase 4 — Autenticación y usuarios (Supabase Auth)**: puerto `IdentityProvider` y adaptador de Supabase Auth, módulos `auth`, `users` y `audit`, cookies `httpOnly` + `SameSite=Strict`, guardas `authGuard`, `requireRole` y `csrfGuard`, limitador de intentos fallidos de login y comando `make seed-admin`.
- **Fase 5 — Configuración, preguntas sugeridas y adaptadores de IA**: módulos `settings` (`GET /public/config`, `GET/PUT /admin/settings`, `POST /admin/settings/test-ai`) y `suggested-questions` (CRUD admin con 4 preguntas iniciales), puertos `LlmProvider` y `EmbeddingProvider`, resiliencia (`withRetry`, `fallbackChain`) y adaptadores Gemini (`@google/genai`) con validación estricta de 768 dimensiones y normalización L2.
- **Fase 6 — Ingesta de documentos**: puerto `FileStorage` y adaptador de Supabase Storage (bucket privado `documentos-originales`), módulos `documents`, `ingestion` (extractores `.md`/`.txt`/`.pdf`/`unpdf`/`.docx`/`mammoth`/`.csv`, limpieza, detección de PDF escaneado "requiere OCR", fragmentador estructural 300–700 tokens) y `key-facts` (CRUD + importación CSV), derogación atómica de versiones, idempotencia por hash, reprocesamiento, eliminación sincronizada BD + Storage y plantillas descargables.
- **Fase 7 — Carga masiva**: vista previa y validación de `manifiesto.csv` (`POST /admin/documents/bulk/preview`), cola secuencial persistida en BD (`SequentialJobQueue`), seguimiento de progreso (`GET /bulk/:batchId`), informe descargable CSV (`GET /bulk/:batchId/report.csv`), reintento de fallidos (`POST /bulk/:batchId/retry-failed`), limpieza automática de archivos temporales y reanudación ante reinicio del servicio.
- **Fase 8 — Recuperación y chat (RAG)**: módulos `retrieval` (`itsi.match_chunks` + `key_facts` con filtros de vigencia) y `chat` (`POST /api/v1/chat`, `POST /api/v1/chat/:messageId/rating`) con enmascarado de datos personales (`maskPii`), reformulación de preguntas cortas, abstención sin llamar al LLM cuando falta contexto, verificación estricta de citas en servidor, confianza combinada, defensa contra inyección, métricas de IA por mensaje y limitador de frecuencia.
- **Fase 9 — Tickets y notificaciones**: módulos `tickets` (código atómico `ITSI-AAAA-NNNN`, consentimiento LOPDP, estado público sin PII, gestión `staff`/`admin`, exportación CSV y reenvío manual) y `notifications` (puerto `Notifier` + adaptador Webhook con timeout 8 s, `X-API-KEY` y 3 reintentos), `POST /admin/settings/test-webhook`, flujos exportados de n8n (`itsi-ticket-notification.json`, `itsi-keepalive.json`) y guía en [docs/operations.md](./docs/operations.md).
- **Fase 10 — Métricas, auditoría y sistema**: módulo `metrics` (`GET /admin/metrics/summary`, `GET /admin/metrics/timeseries`, `GET /admin/questions/unanswered`, `PATCH /admin/questions/:id/handled`), auditoría (`GET /admin/audit`), 8 documentos de ejemplo + `sample-key-facts.csv`, carga/borrado con alternancia de `showDemoNotice` (`POST/DELETE /admin/system/sample-data`) y script de purga de retención (`scripts/purge-old-data.sh`).
- **Fase 11 — Frontend (fundamentos 100 % responsivos)**: Tailwind CSS con tokens institucionales y modo claro/oscuro, React Router + TanStack Query + `AuthProvider`/`ThemeProvider`, cliente HTTP (`http-client.js` con cookies `httpOnly`, CSRF y manejo de `401`), `i18n/es.js` centralizado, 3 layouts responsivos (`PublicLayout`, `EmbedLayout`, `AdminLayout` con drawer móvil), biblioteca de 18 componentes UI (uno por carpeta con `PropTypes`) y catálogo interactivo en `/ui-catalog`.
- **Fase 12 — Frontend (chat público y voz)**: página pública `/` (`ChatPage`) y 15 componentes modulares responsivos (`ChatWindow`, `DemoNotice`, `WelcomeMessage`, `SuggestedQuestions`, `MessageList`, `MessageBubble`, `ConfidenceBadge`, `SourceCard`, `SourcePanel`, `RatingButtons`, `SpeakButton`, `TicketPrompt`, `TypingIndicator`, `VoiceButton`, `ChatInput`), hooks dedicados (`useChat`, `useChatSession`, `useSendCooldown`, `useSpeechRecognition`, `useSpeechSynthesis`), dictado por voz (`es-EC` con respaldo `es-ES`) y lectura en voz alta con degradación limpia en navegadores no soportados.
- **Fase 13 — Frontend (tickets)**: modal de derivación conectado al chat (`TicketModal`) con resumen precargado, contacto opcional y consentimiento LOPDP obligatorio cuando hay contacto; pantalla de confirmación (`TicketConfirmation`) con código `ITSI-AAAA-NNNN` copiable y enlace de seguimiento; y página pública `/ticket/:code` (`TicketStatusPage` + `TicketStatusCard`) que muestra únicamente estado y fechas sin exponer datos personales.
- **Fase 14 — Frontend (panel de administración)**: login institucional (`/admin/login`) y control de acceso por rol (`staff` vs `admin`), dashboard con KPIs y gráfica diaria (`/admin`), gestión de tickets con filtros, drawer de detalle/conversación, reenvío y exportación CSV (`/admin/tickets`), preguntas sin respuesta (`/admin/preguntas`), documentos con carga individual, fragmentos y asistente de carga masiva en 3 pasos con progreso e informe (`/admin/documentos`), datos clave con importación CSV (`/admin/datos-clave`), configuración con preguntas sugeridas y pruebas de IA/webhook (`/admin/configuracion`), usuarios (`/admin/usuarios`) y verificación del sistema, datos de ejemplo y auditoría (`/admin/sistema`).
- **Fase 15 — Reportes**: módulo backend `reports` (`/api/v1/admin/reports/*`) con consultas agregadas en zona horaria `America/Guayaquil`, sin datos personales, rango máx. 365 días, comparación con periodo anterior, exportación CSV (UTF-8 con BOM) y Excel `.xlsx` multi-hoja, resumen ejecutivo opcional con IA usando solo cifras agregadas, y generación/limpieza de datos demo (`is_demo=true`); más pantalla responsiva `/admin/reportes` con las 8 pestañas, filtros en URL e informe imprimible A4.
- **Fase 16 — Burbuja incrustable**: ruta compacta `/embed` (`EmbedChatPage`, canal `embed`, cierre vía `postMessage`), script sin dependencias `frontend/public/widget.js` (Shadow DOM, verificación `/api/v1/health`, carga diferida del `iframe` con `allow="microphone"`, pantalla completa `<480 px`), cabeceras `frame-ancestors` y `Permissions-Policy` en Nginx/Vite/Backend, vista previa `/embed-demo`, pestaña "Incrustar en otro sitio" en `/admin/configuracion` y guía en [docs/embedding-guide.md](./docs/embedding-guide.md).
- **Fase 17 — Evaluación y calibración**: conjunto dorado de 50 preguntas ([golden-questions.csv](./backend/seeds/golden-questions.csv): 20 directas, 5 multi-fragmento, 10 sin respuesta, 5 ambiguas, 5 fuera de ámbito, 5 inyección), script automático `npm run eval` ([eval.js](./backend/src/scripts/eval.js)) con modo simulado y modo en vivo (`--mode=live`), métricas de exactitud, citas verificadas, abstención, invenciones y latencia p50/p90, e informe automático en `docs/evaluation-report-<fecha>.md`.
- **Fase 18 — Endurecimiento y paso a la nube**: limpieza de archivos temporales/`.gitkeep`, `docker-compose.prod.yml` endurecido (`COOKIE_SECURE=true`, `no-new-privileges:true`, contenedores sin `root`), scripts de respaldo y restauración (`scripts/backup-db.sh`, `scripts/restore-db.sh`), integración continua en GitHub Actions ([.github/workflows/ci.yml](./.github/workflows/ci.yml)), verificación RLS en Supabase nube y guía de seguridad/privacidad en [docs/security-and-privacy.md](./docs/security-and-privacy.md).

## Requisitos

- Node.js LTS vigente (probado con Node.js 24 LTS) y npm
- Git
- Docker Desktop y Supabase CLI (se configuran en las fases 1 y 2)

## Instalación y verificación (Fase 0)

```bash
npm install
npm --prefix backend install
npm --prefix frontend install
```

### Comandos disponibles

```bash
# Supabase local (Fase 1)
make supabase-up
make db-reset
make db-verify
make supabase-down

# Docker Compose desarrollo (Fase 2) — requiere copiar .env.example a .env
make up
make logs
make down

# URLs locales:
# - Frontend: http://localhost:5173
# - Backend health: http://localhost:3000/api/v1/health
# - n8n: http://localhost:5678
# - Supabase Studio: http://localhost:54323

# Lint (backend y frontend)
npm run lint
# o con Makefile:
make lint

# Formato (verificación Prettier)
npm run format:check

# Pruebas (backend y frontend)
npm test
# o con Makefile:
make test
```

## Estructura principal

```text
asistente-itsi/
├── backend/       # API Node.js + Express (ES Modules + JSDoc, arquitectura por capas)
├── frontend/      # Aplicación React (JSX) + Vite
├── supabase/      # Configuración y migraciones de Supabase (Fase 1)
├── docker/        # Configuración de Nginx y flujos de n8n (Fase 2+)
├── docs/          # Documentación técnica, backlog y decisiones (ADR)
└── scripts/       # Scripts de respaldo, restauración y purga (fases posteriores)
```

## Reglas del repositorio

Ver [AGENTS.md](./AGENTS.md) y [ROADMAP.md](./ROADMAP.md).
