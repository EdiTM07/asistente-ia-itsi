export const DOCUMENT_MD_TEMPLATE = `---
doc_id: SEC-REQ-TRAMITE-001
titulo: Nombre del trámite o normativa
tipo: instructivo
version: 2026-01
fecha_emision: 2026-01-15
vigencia_desde: 2026-02-01
vigencia_hasta:
estado: vigente
fuente_oficial: Resolución N.º ___
---

# Nombre del trámite o normativa

## Descripción
Explique brevemente en qué consiste el trámite.

## A quién aplica
Estudiantes regulares, egresados o aspirantes según corresponda.

## Requisitos
- Requisito 1
- Requisito 2

## Pasos
1. Primer paso.
2. Segundo paso.

## Plazos y fechas
Indique fechas límite o tiempos de respuesta.

## Costos y formas de pago
Indique aranceles vigentes o si el trámite es gratuito.

## Dónde y cuándo
Ventanilla, correo institucional y horarios de atención.

## Formatos asociados
Nombre o código de formularios aplicables.

## Base legal
Artículos o resoluciones que respaldan el trámite.

## Observaciones
Aclaraciones importantes para el estudiante.
`;

export const MANIFEST_CSV_TEMPLATE =
  '\uFEFFarchivo,doc_code,titulo,tipo,version,fecha_emision,vigencia_desde,vigencia_hasta,estado,fuente_oficial\n' +
  'SEC_INSTRUCTIVO_MATRICULA-ORDINARIA_2026-02.md,SEC-REQ-MATRICULA-001,Requisitos de matrícula ordinaria,instructivo,2026-02,2026-01-15,2026-02-01,,vigente,Resolución N.º 001-2026\n';
