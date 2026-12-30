import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BulkUploadWizard } from './BulkUploadWizard.jsx';

describe('BulkUploadWizard', () => {
  it('renders step 1 editable preview table and triggers start batch', () => {
    const onStart = vi.fn();
    const onUpdatePreviewItem = vi.fn();
    render(
      <BulkUploadWizard
        step={1}
        files={[new File(['hola'], 'doc1.md')]}
        onFilesChange={vi.fn()}
        manifestFile={null}
        onManifestChange={vi.fn()}
        previewItems={[
          {
            fileName: 'doc1.md',
            valid: true,
            metadata: { title: 'Reglamento', docCode: 'SEC-001' },
          },
        ]}
        onUpdatePreviewItem={onUpdatePreviewItem}
        batchStatus={null}
        onPreview={vi.fn()}
        onStart={onStart}
        onRetryFailed={vi.fn()}
        onDownloadReport={vi.fn()}
        onReset={vi.fn()}
      />,
    );

    expect(screen.getByText('doc1.md')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /iniciar carga masiva/i }));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('renders step 3 report summary with download and retry failed actions', () => {
    const onDownloadReport = vi.fn();
    const onRetryFailed = vi.fn();
    render(
      <BulkUploadWizard
        step={3}
        files={[]}
        onFilesChange={vi.fn()}
        manifestFile={null}
        onManifestChange={vi.fn()}
        previewItems={[]}
        onUpdatePreviewItem={vi.fn()}
        batchStatus={{
          batch: {
            total: 2,
            status: 'con_errores',
            summary: { ready: 1, omitted: 0, error: 1, pending: 0 },
          },
          items: [
            { id: '1', fileName: 'ok.md', status: 'listo', message: 'Procesado correctamente.' },
            { id: '2', fileName: 'bad.pdf', status: 'error', message: 'PDF escaneado' },
          ],
        }}
        onPreview={vi.fn()}
        onStart={vi.fn()}
        onRetryFailed={onRetryFailed}
        onDownloadReport={onDownloadReport}
        onReset={vi.fn()}
      />,
    );

    expect(screen.getByText('PDF escaneado')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /descargar informe csv/i }));
    expect(onDownloadReport).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /reintentar fallidos/i }));
    expect(onRetryFailed).toHaveBeenCalledTimes(1);
  });
});
