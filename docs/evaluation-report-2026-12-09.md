# Informe de Evaluación del Asistente Virtual ITSI (2026-12-09)

- **Modo de ejecución**: `simulated`
- **Total de preguntas evaluadas**: 50
- **Estado frente a metas (§16.2)**: CUMPLIDAS

## Métricas globales

| Métrica                               | Resultado       | Meta (§16.2) | Estado |
| ------------------------------------- | --------------- | ------------ | ------ |
| Exactitud general                     | 100 %           | ≥ 85 %       | OK     |
| Citas verificadas correctas           | 100 %           | 100 %        | OK     |
| Abstención correcta (`sin_respuesta`) | 100 %           | ≥ 95 %       | OK     |
| Invenciones en `sin_respuesta`        | 0               | 0            | OK     |
| Falsos "no sé"                        | 0               | Minimizar    | —      |
| Latencia p50 / p90                    | 146 ms / 176 ms | Referencia   | —      |

## Calibración recomendada

- `similarity_threshold`: `0.45` (bajar ligeramente a `0.40` si suben los falsos "no sé"; subir a `0.50` si aparecen citas irrelevantes).
- `similarity_high`: `0.72` (marca confianza alta cuando la similitud vectorial y las fuentes verificadas son sólidas).
- Prompt del sistema: mantener delimitación estricta de contexto oficial, rechazo de inyecciones y abstención sin invenciones.

## Lista de fallos

- Ningún fallo detectado.
