import { useRef, useState } from 'react';
import { FileUp, Paperclip, X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Button } from './Button';

interface FileInputProps {
  value: File | null;
  onChange: (file: File | null) => void;
  /** Link to the file already stored on the server (shown when no new file is chosen). */
  currentUrl?: string | null;
  accept?: string;
  /** Maximum size in MB (checked before upload). */
  maxSizeMb?: number;
  onError?: (message: string) => void;
  id?: string;
  invalid?: boolean;
  disabled?: boolean;
  'aria-describedby'?: string;
}

export function FileInput({ value, onChange, currentUrl, accept, maxSizeMb = 5, onError, id, invalid, disabled, ...aria }: FileInputProps) {
  const input = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState('');
  const currentName = currentUrl ? decodeURIComponent(currentUrl.split('?')[0].split('/').pop() ?? '') : null;

  return (
    <div
      className={cn(
        'flex min-h-9 flex-wrap items-center gap-2 rounded-lg border border-dashed bg-white px-2 py-1.5',
        invalid ? 'border-red-300' : 'border-slate-300',
      )}
    >
      <input
        ref={input}
        id={id}
        type="file"
        accept={accept}
        disabled={disabled}
        className="sr-only"
        aria-describedby={aria['aria-describedby']}
        onChange={(e) => {
          const file = e.target.files?.[0] ?? null;
          e.target.value = '';
          setFileError('');
          if (file && accept) {
            const allowed = accept.toLowerCase().split(',').map(item => item.trim()).filter(Boolean);
            const filename = file.name.toLowerCase();
            const mime = file.type.toLowerCase();
            const matches = allowed.some(item => item.startsWith('.') ? filename.endsWith(item) : item.endsWith('/*') ? mime.startsWith(item.slice(0, -1)) : mime === item);
            if (allowed.length && !matches) {
              const message = 'Choose a file of an allowed type.';
              setFileError(message);
              onError?.(message);
              return;
            }
          }
          if (file && file.size > maxSizeMb * 1024 * 1024) {
            setFileError(`The file is larger than ${maxSizeMb} MB.`);
            onError?.(`The file is larger than ${maxSizeMb} MB.`);
            return;
          }
          onChange(file);
        }}
      />
      {fileError && <span role="alert" className="w-full text-xs text-red-600">{fileError}</span>}
      <Button size="sm" variant="outline" disabled={disabled} leftIcon={<FileUp className="h-4 w-4" />} onClick={() => input.current?.click()}>
        {value || currentUrl ? 'Replace' : 'Choose file'}
      </Button>
      {value ? (
        <span className="flex min-w-0 items-center gap-1 text-sm text-slate-700">
          <Paperclip className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">{value.name}</span>
          <button type="button" onClick={() => onChange(null)} className="rounded p-0.5 text-slate-400 hover:text-slate-600" aria-label="Remove chosen file">
            <X className="h-3.5 w-3.5" />
          </button>
        </span>
      ) : currentUrl ? (
        <a href={currentUrl} target="_blank" rel="noreferrer" className="truncate text-sm text-primary-600 hover:underline">
          {currentName || 'Current file'}
        </a>
      ) : (
        <span className="text-xs text-slate-400">No file</span>
      )}
    </div>
  );
}
