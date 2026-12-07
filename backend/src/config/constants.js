/**
 * Application-wide constants for the ITSI backend.
 */
export const ERROR_CODES = Object.freeze({
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  RATE_LIMITED: 'RATE_LIMITED',
  UPSTREAM_UNAVAILABLE: 'UPSTREAM_UNAVAILABLE',
  CONFLICT: 'CONFLICT',
  INTERNAL: 'INTERNAL',
});

export const DB_SCHEMA = 'itsi';
export const DB_SEARCH_PATH = 'itsi, extensions, public';
export const EMBEDDING_DIMENSIONS = 768;

export const ITSI_TABLES = Object.freeze([
  'profiles',
  'documents',
  'chunks',
  'key_facts',
  'conversations',
  'messages',
  'ticket_sequences',
  'tickets',
  'app_settings',
  'suggested_questions',
  'ingestion_batches',
  'ingestion_items',
  'audit_log',
]);

export const REQUEST_ID_HEADER = 'x-request-id';
export const API_PREFIX = '/api/v1';
