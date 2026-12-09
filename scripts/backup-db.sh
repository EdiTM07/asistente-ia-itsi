#!/usr/bin/env bash
set -euo pipefail

# Respaldo lógico comprimido del esquema `itsi` (compatible con Supabase local o nube).
# Uso: DATABASE_URL="postgresql://..." bash scripts/backup-db.sh

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

if [[ -z "${DATABASE_URL:-}" && -f "${ROOT_DIR}/.env" ]]; then
  # shellcheck disable=SC1091
  set -a
  source "${ROOT_DIR}/.env"
  set +a
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: DATABASE_URL no está definida en el entorno ni en .env." >&2
  exit 1
fi

if ! command -v pg_dump >/dev/null 2>&1; then
  echo "ERROR: pg_dump no está instalado en esta máquina." >&2
  exit 1
fi

BACKUP_DIR="${ROOT_DIR}/backups"
mkdir -p "${BACKUP_DIR}"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
OUT_FILE="${BACKUP_DIR}/itsi-backup-${TIMESTAMP}.sql.gz"

echo "Generando respaldo del esquema itsi en ${OUT_FILE}..."
pg_dump \
  --schema=itsi \
  --no-owner \
  --no-privileges \
  --format=plain \
  "${DATABASE_URL}" | gzip -9 > "${OUT_FILE}"

echo "Respaldo completado: ${OUT_FILE} ($(du -h "${OUT_FILE}" | cut -f1))"
