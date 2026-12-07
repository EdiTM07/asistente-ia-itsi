import { NotFoundError, UpstreamError } from '../../core/errors/index.js';

/**
 * Creates the Supabase Storage adapter implementing `FileStorage` on a private bucket.
 * @param {{ adminClient: import('@supabase/supabase-js').SupabaseClient, bucketName: string }} deps
 * @returns {import('../../core/ports/file-storage.port.js').FileStorage}
 */
export function createSupabaseStorageAdapter({ adminClient, bucketName }) {
  return {
    async save(storagePath, buffer, contentType) {
      const { error } = await adminClient.storage.from(bucketName).upload(storagePath, buffer, {
        contentType,
        upsert: true,
      });

      if (error) {
        throw new UpstreamError(
          'No se pudo guardar el archivo original en el almacenamiento.',
          error,
        );
      }

      return storagePath;
    },

    async read(storagePath) {
      const { data, error } = await adminClient.storage.from(bucketName).download(storagePath);

      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('not found') || error.statusCode === '404') {
          throw new NotFoundError('El archivo original no existe en el almacenamiento.');
        }
        throw new UpstreamError(
          'No se pudo leer el archivo original desde el almacenamiento.',
          error,
        );
      }

      const arrayBuffer = await data.arrayBuffer();
      return Buffer.from(arrayBuffer);
    },

    async remove(storagePath) {
      if (!storagePath) {
        return;
      }
      const { error } = await adminClient.storage.from(bucketName).remove([storagePath]);
      if (error) {
        throw new UpstreamError(
          'No se pudo eliminar el archivo original del almacenamiento.',
          error,
        );
      }
    },
  };
}
