# ADR 0003: Imágenes base y ejecución sin root en Docker (Fase 2)

- **Fecha**: 2026-12-07
- **Estado**: Aceptada

## Contexto

`AGENTS.md` exige que todos los contenedores se ejecuten sin usuario `root`. Además, la sección 5.3 de `ROADMAP.md` recomienda usar una imagen `-slim` basada en Debian para el backend si se requieren librerías de extracción de PDF sin problemas de compatibilidad con Alpine.

## Decisión

1. **Backend (`node:24-slim`)**: imagen multi-etapa (`base` → `deps` → `dev` / `prod`) que ejecuta tanto desarrollo como producción con `USER node` (no root) y `healthcheck` nativo con `node -e "fetch(...)"` sin instalar `curl`.
2. **Frontend (`node:24-slim` para dev/build + `nginxinc/nginx-unprivileged:1.27-alpine` para prod)**:
   - En desarrollo (`dev`), Vite corre con `USER node` en el puerto `5173` y `server.watch.usePolling = true` para recarga en caliente en Windows/macOS.
   - En producción (`prod`), se usa `nginxinc/nginx-unprivileged:1.27-alpine` (usuario `nginx`, UID 101, no root) escuchando en el puerto interno `8080`, mapeado a `8080:8080` en `docker-compose.prod.yml`.
3. **Contexto adicional para Nginx**: `docker-compose.yml` pasa `additional_contexts: { nginx: ./docker/nginx }` al build del frontend para copiar `docker/nginx/default.conf` manteniendo `frontend/.dockerignore` aislado.

## Consecuencias

- Tanto `backend` como `frontend` (en dev y prod) corren estrictamente sin `root`.
- El backend alcanza el Supabase local en el host mediante `extra_hosts: host.docker.internal:host-gateway`.
