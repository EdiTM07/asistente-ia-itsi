# Guía de Ingesta de Documentos — Asistente Virtual ITSI

Esta guía explica el flujo simplificado de carga de documentos oficiales (PDF y DOCX sin preparación previa de metadatos) y las opciones avanzadas disponibles para el personal administrativo.

---

## 1. Subir PDF y DOCX sin preparar metadatos (2 pasos)

En `/admin/documentos` → pestaña **Subir documentos (2 pasos)**:

1. **Paso 1 — Seleccionar archivos**:
   - Arrastra o selecciona **1 o varios archivos** (`.pdf`, `.docx`, `.md`, `.txt`). _No se acepta el formato antiguo `.doc`._
   - Opcionalmente activa **"Usar IA (primera página)"** para que el LLM proponga título, tipo, fecha y número de resolución (siempre marcado como **Sugerido por IA** y nunca guardado sin tu confirmación).
2. **Paso 2 — Revisión rápida y confirmar**:
   - Revisa la tabla editable con las sugerencias automáticas:
     - **Solo son obligatorios** un archivo legible con texto y un **título** (sugerido automáticamente desde el primer encabezado, propiedades del PDF/DOCX descartando títulos basura como `"Microsoft Word - ..."`, o el nombre del archivo).
     - `doc_code` se autogenera de forma atómica (`DOC-AAAA-NNNN`), `version` inicia en `v1` (`v2`, `v3`... en nuevas versiones), `status` inicia en `vigente` y `doc_type` se infiere por palabras clave.
     - Si el documento no tiene fecha de vigencia, se carga con **advertencia** (no error) y en las citas del chat se muestra `"Documento cargado el dd/mm/aaaa"`.
   - Usa **"Aplicar a todos"** para asignar un mismo tipo o fecha de vigencia a todo el lote con un clic.
   - Revisa el **indicador de calidad de extracción** (`Buena`, `Media`, `Baja` y caracteres/página) y el botón de **Vista previa** (texto extraído y fragmentos con número de página).
   - Haz clic en **Confirmar y subir** para indexar todo el lote.

> **Criterio de aceptación**: subir 5 PDF sin metadatos ni edición previa se completa en exactamente **2 pasos** de la interfaz.

---

## 2. Detección automática de nuevas versiones y "Deshacer"

Durante la revisión rápida, el sistema compara el título sugerido contra los documentos vigentes existentes:

- Si encuentra coincidencia, muestra la pregunta **"¿Nueva versión de «X» (v1)?"**.
- **Solo si el administrador marca la confirmación**, al subir el archivo se reutiliza el mismo `doc_code`, se incrementa la versión (`v2`), y se deroga la versión anterior dentro de la **misma transacción**.
- Tras la carga, aparece el botón **"Deshacer nueva versión"** que deroga el nuevo documento y reactiva inmediatamente el anterior.

---

## 3. Plantilla Word opcional (`/api/v1/admin/templates/document.docx`)

Desde la cabecera de `/admin/documentos` puedes descargar **Plantilla Word (.docx)**:

- Contiene una tabla inicial de metadatos (`Título`, `Tipo`, `Vigencia desde`, `Vigencia hasta`, `Resolución`) y estilos **Título 1 / Título 2**.
- Si el `.docx` cargado incluye esta tabla, el extractor la lee automáticamente como metadatos y usa los encabezados como límites de fragmento; si es un Word normal, aplica el flujo automático estándar.

---

## 4. Fragmentación de PDF sin títulos

- Primero detecta encabezados Markdown (`#`, `##`, `###`) y artículos legales (`Art. N`, `Artículo N`).
- Si un PDF no tiene títulos ni artículos, divide respetando los límites de página y por párrafos con solapamiento (~10 %), conservando siempre el **número de página** (`page`) en cada fragmento.

---

## 5. Datos clave sin CSV (edición en tabla y extracción asistida por IA)

En `/admin/datos-clave`:

- Puedes editar cualquier celda (`Tema`, `Etiqueta`, `Valor`) directamente en la tabla (guarda al salir del campo).
- El botón **Extraer con IA** permite elegir un documento vigente, proponer datos clave automáticamente y revisarlos/editarlos uno por uno antes de aprobar su guardado (**revisión humana obligatoria**).

---

## 6. Opciones avanzadas (`.md` con YAML y `manifiesto.csv`)

El formato Markdown con cabecera YAML y la carga masiva guiada por `manifiesto.csv` permanecen disponibles en la pestaña **Avanzado (manifiesto.csv / YAML)** para migraciones estructuradas.
