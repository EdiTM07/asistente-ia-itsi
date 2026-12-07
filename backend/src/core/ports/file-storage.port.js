/**
 * Port contract for private file storage (e.g. Supabase Storage).
 *
 * @typedef {Object} FileStorage
 * @property {(path: string, buffer: Buffer, contentType: string) => Promise<string>} save
 * @property {(path: string) => Promise<Buffer>} read
 * @property {(path: string) => Promise<void>} remove
 */

export {};
