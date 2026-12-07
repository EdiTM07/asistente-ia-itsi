# ADR 0005: Modelos Gemini por defecto y resiliencia de IA (Fase 5)

- **Fecha**: 2026-12-07
- **Estado**: Aceptada

## Contexto

La Fase 5 implementa los adaptadores de Gemini (`@google/genai`) detrás de los puertos `LlmProvider` y `EmbeddingProvider`, con reintentos exponenciales ante `429`/`503`/timeout, respaldo de modelo y embeddings normalizados de 768 dimensiones.

## Decisión

1. **Modelos configurables por entorno**:
   - `GEMINI_CHAT_MODEL` (por defecto `gemini-2.5-flash-lite`) y `GEMINI_FALLBACK_MODEL` (por defecto `gemini-2.5-flash`), ambos reemplazables por variable de entorno sin cambiar código.
   - `GEMINI_EMBED_MODEL` (por defecto `gemini-embedding-001`) con `outputDimensionality = 768` y normalización L2 obligatoria.
2. **Arranque sin `GEMINI_API_KEY`**: si `GEMINI_API_KEY` está vacía, el backend sigue arrancando (para desarrollo de otros módulos y pruebas sin cuota), pero cualquier invocación de IA o `POST /api/v1/admin/settings/test-ai` devuelve un error tipado `503 UPSTREAM_UNAVAILABLE` con mensaje claro en español.
3. **Sembrado automático de valores por defecto**: `settings` y `suggested-questions` siembran sus valores por defecto en PostgreSQL de forma idempotente (`ON CONFLICT DO NOTHING` / si la tabla está vacía) la primera vez que se consultan.

## Consecuencias

- Cambiar de proveedor de IA (p. ej. Ollama en Fase 19) solo requiere un nuevo adaptador en `infrastructure/ai/` sin modificar ningún servicio.
- Ningún vector de dimensión distinta a `768` puede pasar silenciosamente hacia la base de datos.
