.PHONY: supabase-up supabase-down up down logs db-new db-reset db-link db-push seed-admin seed-sample test lint format eval backup prod-up

# Supabase (Phase 1)
supabase-up:
	@echo "Disponible a partir de la Fase 1 (Supabase local)."

supabase-down:
	@echo "Disponible a partir de la Fase 1 (Supabase local)."

db-new:
	@echo "Disponible a partir de la Fase 1 (migraciones)."

db-reset:
	@echo "Disponible a partir de la Fase 1 (reinicio de BD local)."

db-link:
	@echo "Disponible a partir de la Fase 1 (enlace a proyecto Supabase)."

db-push:
	@echo "Disponible a partir de la Fase 1 (migraciones a la nube)."

# Docker Compose (Phase 2)
up:
	@echo "Disponible a partir de la Fase 2 (Docker Compose)."

down:
	@echo "Disponible a partir de la Fase 2 (Docker Compose)."

logs:
	@echo "Disponible a partir de la Fase 2 (Docker Compose)."

prod-up:
	@echo "Disponible a partir de la Fase 18 (produccion)."

# Seeds, eval & backups (later phases)
seed-admin:
	@echo "Disponible a partir de la Fase 4 (autenticacion y usuarios)."

seed-sample:
	@echo "Disponible a partir de la Fase 10 (datos de ejemplo)."

eval:
	@echo "Disponible a partir de la Fase 17 (evaluacion)."

backup:
	@echo "Disponible a partir de la Fase 18 (respaldos)."

# Quality (Phase 0+)
lint:
	npm --prefix backend run lint
	npm --prefix frontend run lint

format:
	npm --prefix backend run format:check
	npm --prefix frontend run format:check

test:
	npm --prefix backend test
	npm --prefix frontend test
