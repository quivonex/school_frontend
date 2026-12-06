import { useState, type ReactNode } from 'react';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { IconButton } from '../ui/IconButton';
import { useToast } from '../ui/toastContext';
import { runAction } from './CrudPage';

/**
 * Row action that asks for confirmation, calls the backend, then reports the result
 * (e.g. a soft delete). `onDone` runs only after the backend confirmed success.
 */
export function ConfirmIconButton({
  label,
  icon,
  title,
  message,
  confirmLabel,
  success,
  action,
  onDone,
  tone = 'danger',
}: {
  label: string;
  icon: ReactNode;
  title: string;
  message: ReactNode;
  confirmLabel: string;
  success: string;
  action: () => Promise<unknown>;
  onDone: () => void;
  tone?: 'danger' | 'primary';
}) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton label={label} icon={icon} tone={tone === 'danger' ? 'danger' : 'neutral'} onClick={() => setOpen(true)} />
      <ConfirmDialog
        open={open}
        title={title}
        message={message}
        confirmLabel={confirmLabel}
        tone={tone}
        onCancel={() => setOpen(false)}
        onConfirm={async () => {
          const ok = await runAction(toast, action, success, `${label} failed`);
          setOpen(false);
          if (ok) onDone();
        }}
      />
    </>
  );
}
