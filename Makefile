.PHONY: supabase-up supabase-down up down logs db-new db-reset db-link db-push db-verify seed-admin seed-sample test lint format eval backup prod-up

# Supabase (Phase 1+)
supabase-up:
	npx supabase start

supabase-down:
	npx supabase stop

db-new:
	@if [ -z "$(name)" ]; then echo "Uso: make db-new name=descripcion_migracion"; exit 1; fi
	npx supabase migration new $(name)

db-reset:
	npx supabase db reset

db-link:
	@if [ -z "$(PROJECT_REF)" ]; then echo "Uso: make db-link PROJECT_REF=<project-ref>"; exit 1; fi
	npx supabase link --project-ref $(PROJECT_REF)

db-push:
	@echo "ATENCION: Esto aplicara migraciones al proyecto Supabase enlazado en la nube."
	npx supabase db push

db-verify:
	node scripts/verify-supabase.js

# Docker Compose (Phase 2+)
up:
	docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build

down:
	docker compose -f docker-compose.yml -f docker-compose.dev.yml down

logs:
	docker compose -f docker-compose.yml -f docker-compose.dev.yml logs -f

prod-up:
	docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build

# Seeds, eval & backups
seed-admin:
	docker compose -f docker-compose.yml -f docker-compose.dev.yml exec backend npm run seed:admin

seed-sample:
	docker compose -f docker-compose.yml -f docker-compose.dev.yml exec backend npm run seed:sample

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
