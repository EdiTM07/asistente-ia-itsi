import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { documentsApi } from '../services/documents.api.js';

export function useSmartUpload() {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [files, setFiles] = useState([]);
  const [useAi, setUseAi] = useState(false);
  const [rows, setRows] = useState([]);
  const [results, setResults] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  const analyzeFiles = useCallback(
    async (selectedFiles, aiEnabled = useAi) => {
      const list = selectedFiles || files;
      if (!list || list.length === 0) return;
      setFiles(list);
      setError('');
      setIsAnalyzing(true);
      try {
        const res = await documentsApi.previewFiles(list, { useAi: aiEnabled });
        const mapped = (res.items || []).map((item, idx) => ({
          ...item,
          file: list[idx],
          selected: !item.error && !item.requiresOcr,
          title: item.suggested?.title || item.fileName,
          docType: item.suggested?.docType || 'instructivo',
          validFrom: item.suggested?.validFrom || '',
          sourceRef: item.suggested?.sourceRef || '',
          docCode: item.suggested?.docCode || '',
          confirmNewVersion: false,
        }));
        setRows(mapped);
        setResults([]);
        setStep(2);
      } catch (err) {
        setError(err?.message || 'No se pudieron analizar los archivos.');
      } finally {
        setIsAnalyzing(false);
      }
    },
    [files, useAi],
  );

  const updateRow = useCallback((fileName, patch) => {
    setRows((prev) => prev.map((r) => (r.fileName === fileName ? { ...r, ...patch } : r)));
  }, []);

  const applyToAll = useCallback((patch) => {
    setRows((prev) => prev.map((r) => ({ ...r, ...patch })));
  }, []);

  const confirmUpload = useCallback(async () => {
    const toUpload = rows.filter((r) => r.selected && !r.error && !r.requiresOcr && r.file);
    if (toUpload.length === 0) return;

    setIsUploading(true);
    setError('');
    setProgress(0);
    const out = [];

    for (let i = 0; i < toUpload.length; i += 1) {
      const r = toUpload[i];
      const fd = new FormData();
      fd.append('file', r.file);
      fd.append('title', r.title.trim());
      fd.append('docType', r.docType || 'instructivo');
      if (r.docCode?.trim()) fd.append('docCode', r.docCode.trim());
      if (r.validFrom?.trim()) fd.append('validFrom', r.validFrom.trim());
      if (r.sourceRef?.trim()) fd.append('sourceRef', r.sourceRef.trim());
      if (r.confirmNewVersion && r.versionMatch?.documentId) {
        fd.append('supersedeDocumentId', r.versionMatch.documentId);
      }

      try {
        const res = await documentsApi.uploadSingle(fd);
        out.push({
          fileName: r.fileName,
          ok: res.status === 'listo' || res.status === 'omitido',
          status: res.status,
          document: res.document,
          supersededDocumentId: res.supersededDocumentId || null,
          warnings: res.warnings || [],
          undone: false,
        });
      } catch (err) {
        out.push({
          fileName: r.fileName,
          ok: false,
          status: 'error',
          error: err?.message || 'Error al cargar.',
        });
      }
      setProgress(Math.round(((i + 1) / toUpload.length) * 100));
    }

    setResults(out);
    setIsUploading(false);
    queryClient.invalidateQueries({ queryKey: ['admin-documents'] });
  }, [queryClient, rows]);

  const undoSuperseded = useCallback(
    async (newDocumentId, previousDocumentId) => {
      await documentsApi.undoVersion(newDocumentId, previousDocumentId);
      setResults((prev) =>
        prev.map((r) => (r.document?.id === newDocumentId ? { ...r, undone: true } : r)),
      );
      queryClient.invalidateQueries({ queryKey: ['admin-documents'] });
    },
    [queryClient],
  );

  const reset = useCallback(() => {
    setStep(1);
    setFiles([]);
    setRows([]);
    setResults([]);
    setProgress(0);
    setError('');
  }, []);

  return {
    step,
    files,
    useAi,
    setUseAi,
    rows,
    results,
    isAnalyzing,
    isUploading,
    progress,
    error,
    analyzeFiles,
    updateRow,
    applyToAll,
    confirmUpload,
    undoSuperseded,
    reset,
  };
}
