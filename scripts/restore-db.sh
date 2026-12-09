#!/usr/bin/env bash
set -euo pipefail

# Restauración controlada de un respaldo del esquema `itsi`.
# Uso: bash scripts/restore-db.sh backups/itsi-backup-YYYYMMDD-HHMMSS.sql.gz --confirm-restore

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

BACKUP_FILE="${1:-}"
CONFIRM_FLAG="${2:-}"

if [[ -z "${BACKUP_FILE}" || ! -f "${BACKUP_FILE}" ]]; then
  echo "Uso: bash scripts/restore-db.sh <ruta-respaldo.sql.gz> --confirm-restore" >&2
  exit 1
fi

if [[ "${CONFIRM_FLAG}" != "--confirm-restore" ]]; then
  echo "ATENCION: Esta operación escribe sobre el esquema itsi de DATABASE_URL." >&2
  echo "Vuelve a ejecutar pasando --confirm-restore al final para confirmar." >&2
  exit 1
fi

if [[ -z "${DATABASE_URL:-}" && -f "${ROOT_DIR}/.env" ]]; then
  # shellcheck disable=SC1091
  set -a
  source "${ROOT_DIR}/.env"
  set +a
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: DATABASE_URL no está definida." >&2
  exit 1
fi

if ! command -v psql >/dev/null 2>&1; then
  echo "ERROR: psql no está instalado en esta máquina." >&2
  exit 1
fi

echo "Restaurando ${BACKUP_FILE}..."
gunzip -c "${BACKUP_FILE}" | psql --set ON_ERROR_STOP=1 "${DATABASE_URL}"
echo "Restauración completada correctamente."
