# Seguridad, Privacidad (LOPDP) y Respaldos — Asistente Virtual ITSI

Este documento resume los controles de seguridad, cumplimiento con la Ley Orgánica de Protección de Datos Personales (LOPDP — Ecuador) y procedimientos de respaldo y restauración del sistema.

## 1. Arquitectura de seguridad y aislamiento en Supabase

- **Esquema privado `itsi`**: ninguna tabla de la aplicación vive en `public` y el esquema `itsi` no está expuesto en PostgREST.
- **RLS estricto (denegar todo)**: las 13 tablas tienen Row Level Security habilitado y **0 políticas** para los roles `anon` y `authenticated`, además de `REVOKE ALL`.
- **Acceso exclusivo desde el backend**: el frontend nunca importa `@supabase/*` ni accede a la base de datos o Storage; solo se comunica con `/api/v1`.
- **Bucket privado**: `documentos-originales` es privado (`public = false`) con límite de 20 MB por archivo y acceso únicamente con la clave secreta en el backend.
- **Registro público deshabilitado**: solo un administrador puede crear cuentas de personal (`staff` o `admin`) desde `/admin/usuarios`.
- **Verificación automatizada**: ejecutar `node scripts/verify-supabase.js` confirma extensión `pgvector` (768 dims), las 13 tablas, RLS sin políticas, denegación a `anon`/`authenticated` y bucket privado.

## 2. Autenticación, sesiones y cabeceras HTTP

- **Cookies de sesión**: `httpOnly`, `SameSite=Strict`, y `Secure=true` en producción (`COOKIE_SECURE=true` en `docker-compose.prod.yml`).
- **Protección CSRF**: todas las rutas mutadoras de administración exigen el encabezado personalizado `X-Requested-With: XMLHttpRequest`.
- **Cabeceras de seguridad**:
  - `helmet` en el backend y cabeceras en Nginx (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`).
  - `Content-Security-Policy: frame-ancestors 'none'` y `X-Frame-Options: DENY` en todo el sitio (incluido `/admin`).
  - Únicamente `/embed` permite ser incrustado desde los orígenes autorizados en `ALLOWED_EMBED_ORIGINS` con `Permissions-Policy: microphone=(self)`.
- **Contenedores sin `root`**: `backend` (`node`), `frontend` (`nginxinc/nginx-unprivileged`) y `security_opt: no-new-privileges:true` en producción.
- **Validación y SQL seguro**: validación Zod en todas las rutas y consultas SQL 100 % parametrizadas.
- **Límites de frecuencia**: limitadores diferenciados para chat, tickets, login y carga de archivos.

## 3. Privacidad y cumplimiento LOPDP

- **Minimización de datos**: el chat es anónimo (`sessionId` UUID en `localStorage` con respaldo en memoria); no se solicita cédula, notas ni datos bancarios.
- **Enmascarado previo a la IA**: `maskPii` oculta correos, teléfonos y números de cédula (`[dato oculto]`) antes de enviar consultas al proveedor de IA y al mostrar preguntas en reportes.
- **Consentimiento explícito**: en el formulario de tickets, la casilla de consentimiento LOPDP (texto configurable en `/admin/configuracion`) es obligatoria en frontend y backend (además de una restricción `CHECK` en PostgreSQL) siempre que se ingrese información de contacto.
- **Consulta pública de estado sin PII**: `GET /api/v1/tickets/:code/status` y `/ticket/:code` devuelven únicamente estado y fechas, nunca nombres ni contactos.
- **Reportes sin PII**: el módulo `reports` devuelve únicamente cifras agregadas y preguntas enmascaradas; el borrador opcional con IA solo recibe números agregados.
- **Retención y purga**: el script `scripts/purge-old-data.sh` elimina mensajes y datos de contacto de tickets cerrados que superen `retention_days_messages`.
- **Nota sobre capa gratuita de IA**: la capa gratuita de APIs de IA puede emplear las solicitudes para mejorar modelos del proveedor. En ese modo no deben enviarse datos personales reales; para producción institucional se recomienda una capa de pago con retención cero o un adaptador local (p. ej. Ollama) detrás del puerto `LlmProvider`.

## 4. Respaldos y restauración (Supabase nube)

El plan gratuito de Supabase no incluye respaldos automáticos. Ejecuta respaldos periódicos del esquema `itsi`:

### Generar un respaldo comprimido

```bash
bash scripts/backup-db.sh
# o con Makefile:
make backup
```

El archivo se guarda en `backups/itsi-backup-YYYYMMDD-HHMMSS.sql.gz` (ignorado por Git).

### Restaurar un respaldo

```bash
bash scripts/restore-db.sh backups/itsi-backup-YYYYMMDD-HHMMSS.sql.gz --confirm-restore
```

> **Importante**: nunca ejecutes `supabase db reset` contra el proyecto en la nube. Realiza siempre pruebas destructivas únicamente contra Supabase local.
