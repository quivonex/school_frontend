import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { cn } from '@/utils/cn';

interface FormFieldProps {
  label: string;
  /** The input element; it receives id, aria-describedby and invalid automatically. */
  children: ReactElement<Record<string, unknown>>;
  error?: string | null;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
  /** Extra content on the right of the label (e.g. a "Forgot password?" link). */
  labelAction?: ReactNode;
}

export function FormField({ label, children, error, hint, required, className, labelAction }: FormFieldProps) {
  const id = useId();
  const inputId = (children.props.id as string | undefined) ?? id;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;
  const child = isValidElement(children)
    ? cloneElement(children, {
        id: inputId,
        'aria-describedby': describedBy,
        invalid: Boolean(error),
        required: children.props.required ?? required,
      })
    : children;

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-medium text-slate-700">
          {label}
          {required && <span className="ml-0.5 text-red-500">*</span>}
        </label>
        {labelAction}
      </div>
      {child}
      {error ? (
        <p id={`${inputId}-error`} className="flex items-start gap-1 text-xs text-red-600">
          <CircleAlert className="mt-px h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
