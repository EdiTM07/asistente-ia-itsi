# Asistente Virtual ITSI

Asistente virtual web (chat de texto y voz, además de burbuja incrustable) para consultas administrativas del ITSI basado exclusivamente en documentos oficiales (RAG), con citas verificadas, generación de tickets de derivación y panel de administración con reportes.

## Estado actual

- **Fase 0 — Cimientos del repositorio**: estructura de carpetas, configuración base de Git/editor, `backend/` y `frontend/` inicializados en JavaScript (ES Modules, sin TypeScript), ESLint (flat config) con reglas de límites entre capas, Prettier, Vitest y commits convencionales.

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
