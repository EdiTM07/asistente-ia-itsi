import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { documentsApi } from '../services/documents.api.js';

const FINISHED_STATUSES = new Set([
  'completado',
  'con_errores',
  'completado_con_errores',
  'fallido',
]);

export function useBulkUpload() {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [files, setFiles] = useState([]);
  const [manifestFile, setManifestFile] = useState(null);
  const [previewItems, setPreviewItems] = useState([]);
  const [batchId, setBatchId] = useState(null);
  const [batchStatus, setBatchStatus] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  const buildFormData = useCallback(
    (overrides) => {
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      if (manifestFile) {
        fd.append('manifest', manifestFile);
      }
      if (overrides && Object.keys(overrides).length > 0) {
        fd.append('metadataByFile', JSON.stringify(overrides));
      }
      return fd;
    },
    [files, manifestFile],
  );

  const runPreview = useCallback(async () => {
    if (files.length === 0) return;
    setError('');
    setIsBusy(true);
    try {
      const res = await documentsApi.bulkPreview(buildFormData());
      setPreviewItems(res.items || []);
    } catch (err) {
      setError(err?.message || 'Error al previsualizar el lote.');
    } finally {
      setIsBusy(false);
    }
  }, [buildFormData, files.length]);

  const updatePreviewItem = useCallback((fileName, patch) => {
    setPreviewItems((prev) =>
      prev.map((item) =>
        item.fileName === fileName
          ? { ...item, metadata: { ...(item.metadata || {}), ...patch } }
          : item,
      ),
    );
  }, []);

  const startBatch = useCallback(async () => {
    setError('');
    setIsBusy(true);
    try {
      const overrides = {};
      previewItems.forEach((item) => {
        overrides[item.fileName] = item.metadata || {};
      });
      const res = await documentsApi.bulkStart(buildFormData(overrides));
      setBatchId(res.batchId);
      setStep(2);
    } catch (err) {
      setError(err?.message || 'Error al iniciar la carga masiva.');
    } finally {
      setIsBusy(false);
    }
  }, [buildFormData, previewItems]);

  useEffect(() => {
    if (step !== 2 || !batchId) return undefined;
    let cancelled = false;

    const poll = async () => {
      try {
        const res = await documentsApi.bulkStatus(batchId);
        if (cancelled) return;
        setBatchStatus(res);
        if (FINISHED_STATUSES.has(res.batch?.status)) {
          setStep(3);
          queryClient.invalidateQueries({ queryKey: ['admin-documents'] });
        }
      } catch (err) {
        if (!cancelled) setError(err?.message || '');
      }
    };

    poll();
    const timer = window.setInterval(poll, 2000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [batchId, queryClient, step]);

  const retryFailed = useCallback(async () => {
    if (!batchId) return;
    setError('');
    setIsBusy(true);
    try {
      await documentsApi.bulkRetryFailed(batchId);
      setStep(2);
    } catch (err) {
      setError(err?.message || 'Error al reintentar archivos fallidos.');
    } finally {
      setIsBusy(false);
    }
  }, [batchId]);

  const downloadReport = useCallback(() => {
    if (batchId) {
      return documentsApi.bulkDownloadReport(batchId);
    }
    return Promise.resolve();
  }, [batchId]);

  const reset = useCallback(() => {
    setStep(1);
    setFiles([]);
    setManifestFile(null);
    setPreviewItems([]);
    setBatchId(null);
    setBatchStatus(null);
    setError('');
  }, []);

  return {
    step,
    files,
    setFiles,
    manifestFile,
    setManifestFile,
    previewItems,
    updatePreviewItem,
    batchStatus,
    isBusy,
    error,
    runPreview,
    startBatch,
    retryFailed,
    downloadReport,
    reset,
  };
}
