#!/usr/bin/env sh
set -eu

# Retention purge wrapper (LOPDP): deletes expired messages and anonymizes old closed tickets.
# Usage: ./scripts/purge-old-data.sh [--dry-run]
npm --prefix backend run purge:old-data -- "$@"
