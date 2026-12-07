# ADR 0006: Extracción de PDF sin dependencias nativas y manejo de PDF escaneados (Fase 6)

- **Fecha**: 2026-12-07
- **Estado**: Aceptada

## Contexto

La Fase 6 requiere extraer texto por página de archivos `.pdf` sin dependencias nativas problemáticas en Docker, detectar PDF escaneados (sin texto seleccionable) marcándolos como `"requiere OCR"` sin guardar basura, y fragmentar/embeber documentos de forma transaccional e idempotente.

## Decisión

1. **Extractor PDF (`unpdf`)**: librería moderna pura en JS compatible con Node 24 ES Modules y `node:24-slim`, que permite extraer texto página por página (`mergePages: false`) preservando el número de página en los fragmentos.
2. **Detección de PDF escaneado**: si el texto alfanumérico total extraído de un PDF es menor a 30 caracteres, el extractor devuelve `{ requiresOcr: true }`. El orquestador de ingesta responde `200` con `{ status: 'requiere_ocr', requiresOcr: true, document: null, chunksCreated: 0, message }` sin crear registros ni fragmentos basura en la base de datos ni en Storage.
3. **Almacenamiento en Storage y transacciones**: al ingerir un documento nuevo o nueva versión, el archivo original se sube a `documents/<documentId>/<safeFileName>` y la derogación de la versión anterior + inserción del documento + inserción de fragmentos se ejecutan dentro de una misma transacción `withTransaction`. Si la transacción falla, se limpia el archivo subido en Storage.

## Consecuencias

- Los PDF escaneados se detectan de forma determinista y se informa al administrador sin contaminar el índice vectorial.
- La ingesta es atómica e idempotente (mismo `doc_code + version + file_hash` devuelve `{ status: 'omitido' }`).
