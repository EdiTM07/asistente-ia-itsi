/**
 * Triggers a client-side file download from a CSV string or Blob.
 * @param {string | Blob} content
 * @param {string} fileName
 */
export function downloadCsvFile(content, fileName) {
  const blob =
    content instanceof Blob ? content : new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
