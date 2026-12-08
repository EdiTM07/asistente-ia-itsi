import { useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Upload } from 'lucide-react';
import { ES } from '../../../i18n/es.js';

export function FileDropzone({
  onFilesSelected,
  accept = '.pdf,.docx,.md,.txt,.csv',
  multiple = false,
  prompt = ES.ui.dropzonePrompt,
  hint = ES.ui.dropzoneHint,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const emitFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length > 0 && onFilesSelected) {
      onFilesSelected(files);
    }
  };

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      onClick={() => !disabled && inputRef.current?.click()}
      onKeyDown={(e) => {
        if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (!disabled) emitFiles(e.dataTransfer?.files);
      }}
      className={`w-full rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-colors ${
        isDragging
          ? 'border-itsi-500 bg-itsi-50 dark:bg-itsi-950/50'
          : 'border-slate-300 dark:border-slate-700 hover:border-itsi-500 bg-slate-50/50 dark:bg-slate-900/50'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => {
          emitFiles(e.target.files);
          e.target.value = '';
        }}
        className="sr-only"
      />
      <Upload className="mx-auto h-7 w-7 text-itsi-700 dark:text-itsi-400" aria-hidden="true" />
      <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-100">{prompt}</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
    </div>
  );
}

FileDropzone.propTypes = {
  onFilesSelected: PropTypes.func.isRequired,
  accept: PropTypes.string,
  multiple: PropTypes.bool,
  prompt: PropTypes.string,
  hint: PropTypes.string,
  disabled: PropTypes.bool,
};
