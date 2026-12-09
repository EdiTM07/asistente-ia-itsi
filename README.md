# Asistente Virtual ITSI

Asistente virtual institucional web (texto, voz y burbuja incrustable) basado en **RAG (Retrieval-Augmented Generation)** que responde consultas administrativas exclusivamente a partir de documentos oficiales cargados por el personal, cita siempre las fuentes verificadas en servidor y genera tickets de derivación con trazabilidad cuando no existe cobertura documental.

---

## Arquitectura y Stack Tecnológico

| Capa                      | Tecnología                                                                                   | Rol                                                                                                                                                  |
| ------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**              | React 19 (JSX, ES Modules), Vite 7, Tailwind CSS, TanStack Query, React Router, Lucide Icons | Chat público, consulta de tickets, widget embebible (`/embed` + `widget.js`) y panel administrativo 100 % responsivo con modo claro/oscuro.          |
| **Backend**               | Node.js 24 LTS (ES Modules + JSDoc), Express, Zod, Pino, `pg`                                | API REST `/api/v1` por módulos con capas estrictas (`routes → controller → service → repository`) e inyección de dependencias en `src/container.js`. |
| **Datos, Auth y Storage** | Supabase (PostgreSQL + `pgvector` 768 dims, Supabase Auth, Supabase Storage)                 | Esquema privado `itsi` (13 tablas con RLS activado y 0 políticas para `anon`/`authenticated`) y bucket privado `documentos-originales`.              |
| **IA y Embeddings**       | Google Gemini (`@google/genai`) detrás de puertos `LlmProvider` / `EmbeddingProvider`        | Embeddings normalizados L2 de 768 dimensiones, respuesta JSON estructurada con antialucinación, verificación de citas y cadena de respaldo.          |
| **Automatización**        | n8n (Docker)                                                                                 | Notificaciones por correo/Telegram al crearse tickets (`itsi-ticket-notification.json`) y verificación periódica (`itsi-keepalive.json`).            |
| **Infraestructura y CI**  | Docker Compose (`dev` y `prod`), Nginx no privilegiado, GitHub Actions                       | Contenedores sin `root`, cabeceras CSP (`frame-ancestors`), scripts de respaldo/restauración y pipeline CI automatizado.                             |

---

## Estructura del Repositorio

```text
asistente-itsi/
├── backend/
│   ├── seeds/                  # 8 documentos oficiales de ejemplo, key-facts CSV y golden-questions.csv (50 preguntas)
│   ├── src/
│   │   ├── config/             # Validación fail-fast de entorno (Zod) y constantes
│   │   ├── core/               # Errores tipados, lógica de confianza, códigos de ticket y puertos (JSDoc)
│   │   ├── infrastructure/     # Adaptadores (Gemini, Supabase Auth/Storage, Pool PG, Webhook, Cola secuencial, Logger)
│   │   ├── modules/            # auth, users, audit, settings, suggested-questions, documents, ingestion, key-facts, retrieval, chat, tickets, notifications, metrics, reports, system
│   │   ├── scripts/            # seed-admin.js, seed-sample.js, purge-old-data.js, eval.js
│   │   ├── shared/             # Middlewares HTTP (auth, role, csrf, validate, rate-limiters), mask-pii
│   │   ├── app.js              # Configuración Express, Helmet, CORS y montaje de módulos
│   │   ├── container.js        # Composition root único (DI manual)
│   │   └── server.js           # Arranque y cierre ordenado
│   └── tests/                  # Pruebas unitarias (Vitest) e integración (Supertest)
├── frontend/
│   ├── public/widget.js        # Script sin dependencias con Shadow DOM para incrustar la burbuja en sitios externos
│   └── src/
│       ├── app/                # Providers (Query, Theme, Auth) y rutas (públicas, embed y admin con guardas de rol)
│       ├── features/           # chat, tickets, embed, auth, dashboard, documents, key-facts, questions, reports, settings, users, system
│       └── shared/             # Cliente HTTP (CSRF + 401), i18n/es.js, layouts responsivos y biblioteca de 18 componentes UI
├── supabase/
│   ├── config.jsonc            # Configuración local (registro público deshabilitado, esquema itsi no expuesto)
│   └── migrations/             # 13 migraciones SQL versionadas (esquema itsi, pgvector, match_chunks, bucket, RLS)
├── docker/
│   ├── nginx/default.conf      # Proxy /api, SPA fallback, CSP frame-ancestors y Permissions-Policy
│   └── n8n/workflows/          # Flujos exportables para notificaciones y keepalive
├── scripts/                    # verify-supabase.js, backup-db.sh, restore-db.sh, purge-old-data.sh, validate-commit-msg.js
├── docs/                       # Guías técnicas, ADR (docs/decisions/), evaluación y seguridad
└── .github/workflows/ci.yml    # Pipeline de integración continua
```

---

## Requisitos Previos

- **Node.js 24 LTS** y **npm**
- **Docker Desktop** (con Docker Compose v2)
- **Supabase CLI** (instalada como dependencia local con `npm install`)
- Clave de API de **Google Gemini** (`GEMINI_API_KEY`) y proyecto de **Supabase** (local o en la nube)

---

## Inicio Rápido

### 1. Instalar dependencias y configurar entorno

```bash
npm install
npm --prefix backend install
npm --prefix frontend install
cp .env.example .env
```

Completa en `.env` tus credenciales de Supabase (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `DATABASE_URL`), la clave de Gemini (`GEMINI_API_KEY`, `GEMINI_CHAT_MODEL`, `GEMINI_EMBED_MODEL`) y el primer administrador (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`).

### 2. Preparar la base de datos (Supabase)

- **Desarrollo local**:
  ```bash
  npx supabase start
  npx supabase db reset
  node scripts/verify-supabase.js
  ```
- **Proyecto en la nube**:
  ```bash
  npx supabase link --project-ref <TU_PROJECT_REF>
  npx supabase db push
  node scripts/verify-supabase.js
  ```

### 3. Levantar servicios con Docker Compose

- **Entorno de desarrollo** (hot-reload en `frontend:5173`, `backend:3000`, `n8n:5678`):
  ```bash
  docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
  ```
- **Entorno de producción** (Nginx no privilegiado en `:8080`, `COOKIE_SECURE=true`, `no-new-privileges`):
  ```bash
  docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
  ```

### 4. Crear el usuario administrador inicial

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml exec backend npm run seed:admin
```

---

## Rutas Principales

| Ruta                                                                                                   | Acceso                         | Descripción                                                                                                    |
| ------------------------------------------------------------------------------------------------------ | ------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `/`                                                                                                    | Público                        | Chat principal (texto, dictado y lectura por voz, fuentes citadas, calificaciones y derivación a tickets).     |
| `/ticket/:code`                                                                                        | Público                        | Consulta de estado de ticket sin exposición de datos personales.                                               |
| `/embed` y `/embed-demo`                                                                               | Público / Orígenes autorizados | Chat compacto para `iframe` y página de vista previa de la burbuja `widget.js`.                                |
| `/admin/login`                                                                                         | Personal                       | Inicio de sesión mediante cookies `httpOnly` + `SameSite=Strict`.                                              |
| `/admin`                                                                                               | `staff` / `admin`              | Dashboard con KPIs y evolución diaria.                                                                         |
| `/admin/tickets`, `/admin/preguntas`, `/admin/reportes`                                                | `staff` / `admin`              | Gestión de tickets, preguntas sin cobertura y 8 pestañas de reportes (CSV, `.xlsx` e impresión A4).            |
| `/admin/documentos`, `/admin/datos-clave`, `/admin/configuracion`, `/admin/usuarios`, `/admin/sistema` | Solo `admin`                   | Ingesta individual y masiva (3 pasos), datos clave, pruebas de IA/webhook, incrustación, usuarios y auditoría. |

---

## Calidad, Pruebas, Evaluación y Operación

```bash
# Formato y verificación de reglas de arquitectura (ESLint + boundaries)
npm run format:check
npm run lint

# Pruebas automáticas (Vitest + Supertest + Testing Library)
npm --prefix backend test -- tests/unit
npm --prefix frontend test

# Evaluación con el conjunto dorado de 50 preguntas (§16.2)
npm run eval                                     # Modo simulado (offline)
npm --prefix backend run eval -- --mode=live     # Modo en vivo contra Supabase + Gemini

# Respaldo y restauración del esquema itsi
make backup
bash scripts/restore-db.sh backups/itsi-backup-YYYYMMDD-HHMMSS.sql.gz --confirm-restore
```

---

## Documentación Técnica

- [Configuración de Supabase (local y nube)](./docs/supabase-setup.md)
- [Seguridad, privacidad (LOPDP) y respaldos](./docs/security-and-privacy.md)
- [Operación de n8n y notificaciones](./docs/operations.md)
- [Guía de incrustación del widget (`widget.js`)](./docs/embedding-guide.md)
- [Decisiones de arquitectura (ADR)](./docs/decisions/)
- [Reglas del repositorio](./AGENTS.md) y [Roadmap completo (Fases 0–18)](./ROADMAP.md)
