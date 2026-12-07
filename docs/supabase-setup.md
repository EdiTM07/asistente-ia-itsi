# Configuración de Supabase (Local y Nube) — Asistente ITSI

Esta guía documenta cómo levantar Supabase en local para desarrollo y cómo configurar el proyecto de Supabase en la nube para piloto/producción, cumpliendo las reglas de seguridad de `AGENTS.md`.

> **Regla crítica:** Nunca ejecutes `db reset` ni pruebas destructivas contra el proyecto de Supabase en la nube. Todas las pruebas automatizadas y reinicios de esquema se ejecutan **únicamente contra el Supabase local**.

---

## 1. Desarrollo local (Supabase CLI + Docker)

### Requisitos

- Docker Desktop en ejecución.
- Dependencias instaladas en la raíz del repositorio (`npm install`, que incluye `supabase` como dependencia de desarrollo).

### Comandos principales

```bash
# Levantar el stack local (PostgreSQL + pgvector, Auth, Storage, Studio)
make supabase-up
# equivalente: npx supabase start

# Reiniciar SOLO la base local y reaplicar migraciones + seed.sql
make db-reset
# equivalente: npx supabase db reset

# Crear una nueva migración SQL versionada
make db-new name=descripcion_cambio

# Detener el stack local
make supabase-down
# equivalente: npx supabase stop
```

### Puertos locales por defecto (`supabase/config.jsonc`)

- **API / Auth / Storage**: `http://127.0.0.1:54321` (desde contenedores Docker: `http://host.docker.internal:54321`)
- **PostgreSQL directo**: `postgresql://postgres:postgres@127.0.0.1:54322/postgres`
- **Supabase Studio**: `http://127.0.0.1:54323`
- **Servidor SMTP local (correos de prueba)**: `http://127.0.0.1:54324`

### Verificación de seguridad y esquema en local

Después de ejecutar `make supabase-up` o `make db-reset`, ejecuta el script de verificación:

```bash
node scripts/verify-supabase.js
```

Este script valida:

1. Extensión `vector` instalada en el esquema `extensions`.
2. Existencia de las 13 tablas en el esquema `itsi` con RLS activado.
3. Inserción de prueba de un vector de 768 dimensiones en `itsi.chunks` (`vector_dims = 768`) y consulta mediante `itsi.match_chunks` (dentro de una transacción con `ROLLBACK`, sin dejar residuos).
4. Que los roles `anon` y `authenticated` **no pueden leer** ninguna tabla del esquema `itsi`.
5. Que el bucket `documentos-originales` existe en `storage.buckets` y es **privado** (`public = false`).

---

## 2. Configuración del proyecto en la nube (piloto / producción)

Sigue estos pasos en [Supabase Dashboard](https://supabase.com/dashboard):

### 2.1 Crear el proyecto

1. Crea un proyecto nuevo eligiendo la **región más cercana** a Ecuador (p. ej. `us-east-1` o `sa-east-1`, según política de residencia de datos del instituto).
2. Genera y guarda una **contraseña robusta** para la base de datos en un gestor de contraseñas seguro (nunca en el repositorio).

### 2.2 Configurar Authentication

1. Ve a **Authentication → Sign In / Providers** y **deshabilita el registro público** (_Allow new users to sign up_ = OFF). Los usuarios administrativos solo los crea el administrador desde el backend.
2. En **Authentication → Password Settings**, configura una longitud mínima de contraseña de al menos 8 caracteres.
3. En **Authentication → SMTP Settings**: para piloto/producción configura un servidor SMTP institucional propio (el servicio de correo integrado de Supabase tiene límites bajos y no está pensado para producción).
4. Configura **Site URL** y **Redirect URLs** con el dominio oficial del asistente.

### 2.3 Confirmar esquemas expuestos en la Data API

1. Ve a **Settings → Data API** (o **API Settings**).
2. Confirma que el esquema **`itsi` NO está listado** en _Exposed schemas_. Solo deben permanecer los esquemas por defecto (`public`, `graphql_public`).
3. Todas las tablas de la aplicación viven en `itsi` con RLS habilitado y sin políticas para `anon` ni `authenticated`. El backend es la única puerta de acceso a los datos.

### 2.4 Obtener claves y cadena de conexión

1. En **Settings → API Keys**:
   - Copia la **Project URL** (`SUPABASE_URL`).
   - Copia la **Publishable key** (`sb_publishable_...`, o `anon` en proyectos anteriores) → `SUPABASE_PUBLISHABLE_KEY` (solo usada por el backend para iniciar sesión en Auth).
   - Copia la **Secret key** (`sb_secret_...`, o `service_role` en proyectos anteriores) → `SUPABASE_SECRET_KEY`. **NUNCA** la expongas en el frontend ni en variables `VITE_*`.
2. En el botón **Connect** (parte superior del panel):
   - Usa la cadena de conexión del **Connection Pooler** (`DATABASE_URL`).
   - **Nota IPv4/IPv6:** La conexión directa a la BD puede requerir IPv6; el pooler funciona por IPv4. Se recomienda el **Session mode** del pooler para compatibilidad total con transacciones y sentencias preparadas.
   - Mantén un pool pequeño en el backend (`DB_POOL_MAX=5`).

### 2.5 Enlazar el repositorio y aplicar migraciones

> Prueba primero contra un **proyecto de pruebas** separado, nunca con `db reset` en la nube.

```bash
# 1. Iniciar sesión en la CLI de Supabase
npx supabase login

# 2. Enlazar el repositorio con el project ref de la nube
make db-link PROJECT_REF=<tu-project-ref>

# 3. Aplicar migraciones versionadas (pide confirmación interactiva)
make db-push
```

### 2.6 Verificar Storage y RLS en la nube

1. En **Storage → Buckets**, confirma que existe el bucket `documentos-originales` y que aparece como **Private** (`public = false`) con límite de 20 MB (`20971520` bytes).
2. Verifica que `anon` y `authenticated` no pueden consultar ninguna tabla de `itsi` usando el script de verificación en modo solo lectura o contra el proyecto de pruebas:
   ```bash
   DATABASE_URL="<cadena-del-pooler>" node scripts/verify-supabase.js
   ```
   _(El script ejecuta las pruebas de inserción dentro de una transacción con `ROLLBACK` y nunca modifica ni borra datos existentes.)_

---

## 3. Límites del plan gratuito y mitigaciones

Valores de referencia del plan gratuito de Supabase (verificar siempre en la documentación oficial vigente):

- **Base de datos:** 500 MB por proyecto.
- **Almacenamiento (Storage):** 1 GB.
- **Egreso (egress):** 5 GB mensuales.
- **Proyectos activos:** 2.
- **Inactividad:** los proyectos gratuitos **se pausan automáticamente tras 1 semana sin actividad**.
- **Copias de seguridad:** el plan gratuito **no incluye respaldos automáticos diarios** (disponibles desde el plan Pro).

### Consecuencias operativas

- Configurar el flujo semanal `itsi-keepalive` en n8n (Fase 9/18) o verificar manualmente el proyecto antes de demostraciones.
- Ejecutar respaldos propios periódicos del esquema `itsi` con `pg_dump` (`make backup`, Fase 18).
- Mantener `DB_POOL_MAX=5` en el backend para no agotar conexiones.
- Evaluar el **plan Pro** para producción institucional (sin pausa por inactividad y con respaldos diarios automáticos).
