import type { ReactNode } from 'react';
import { Combobox, type ComboOption } from '../ui/Combobox';
import { FileInput } from '../ui/FileInput';
import { Checkbox } from '../ui/Checkbox';
import { FormField } from '../ui/FormField';
import { Input, PasswordInput } from '../ui/Input';
import { Select, type SelectOption } from '../ui/Select';
import { Textarea } from '../ui/Textarea';
import { cn } from '@/utils/cn';
import { matches, required as requiredRule, type Validator } from '@/utils/validators';
import type { Rules } from './useForm';

export type FieldType =
  | 'text'
  | 'email'
  | 'url'
  | 'number'
  | 'date'
  | 'month'
  | 'time'
  | 'password'
  | 'textarea'
  | 'select'
  | 'combobox'
  | 'checkbox'
  | 'file';

export interface FieldDef {
  name: string;
  label: string;
  type?: FieldType;
  required?: boolean;
  hint?: ReactNode;
  placeholder?: string;
  options?: Array<SelectOption | ComboOption>;
  validators?: Validator[];
  /** Spans both columns on desktop. */
  wide?: boolean;
  /** Upper-cases while typing (register numbers, codes). */
  upper?: boolean;
  maxLength?: number;
  inputMode?: 'numeric' | 'decimal' | 'text' | 'email' | 'tel';
  disabled?: boolean;
  loading?: boolean;
  /** Check that needs other fields, e.g. end time after start time. */
  check?: (value: string, values: Record<string, string>) => string | null;
  /** Must equal another field (password confirmation). */
  sameAs?: string;
  /** File fields: accepted types (e.g. "image/*", ".pdf"). */
  accept?: string;
  /** Hidden fields are skipped (e.g. disability type when disability = No). */
  hidden?: boolean;
  /** Called after the value changes (e.g. to reset a dependent dropdown). */
  onValueChange?: (value: string) => void;
  /** Optional remote search for combobox options. */
  onSearchChange?: (query: string) => void;
  openRequest?: number;
  autoOpen?: boolean;
  emptyText?: string;
  onLoadMore?: () => void;
}

/** A fixed field list, or one built from the current values (dependent dropdowns). */
export type FieldsInput = FieldDef[] | ((values: Record<string, string>, setValue: (name: string, value: string) => void) => FieldDef[]);

/** Validation rules from field definitions (required + extra validators; checkboxes never required). */
export function rulesFrom(fields: FieldDef[]): Rules<Record<string, string>> {
  const rules: Rules<Record<string, string>> = {};
  for (const field of fields) {
    const list: Validator[] = [];
    if (field.hidden || field.type === 'file') continue;
    if (field.required && field.type !== 'checkbox') list.push(requiredRule(field.label));
    if (field.validators) list.push(...field.validators);
    const other = field.sameAs;
    const check = field.check;
    if (other || check) {
      rules[field.name] = (values) => [
        ...list,
        ...(other ? [matches(() => values[other] ?? '')] : []),
        ...(check ? [(value: string) => check(value, values)] : []),
      ];
    } else if (list.length) rules[field.name] = list;
  }
  return rules;
}

interface FieldsProps {
  fields: FieldDef[];
  values: Record<string, string>;
  errors: Partial<Record<string, string>>;
  setValue: (name: string, value: string) => void;
  columns?: 1 | 2;
  /** File fields: newly chosen files, setter and links to the stored files. */
  files?: Record<string, File | null>;
  setFile?: (name: string, file: File | null) => void;
  fileUrls?: Record<string, string | null | undefined>;
  onFileError?: (message: string) => void;
}

/** Renders field definitions in a responsive grid (two columns on desktop, one on mobile). */
export function EntityFields({ fields, values, errors, setValue, columns = 2, files, setFile, fileUrls, onFileError }: FieldsProps) {
  const change = (field: FieldDef, value: string) => {
    setValue(field.name, field.upper ? value.toUpperCase() : value);
    field.onValueChange?.(value);
  };

  return (
    <div className={cn('grid gap-x-4 gap-y-3.5', columns === 2 && 'sm:grid-cols-2')}>
      {fields.filter((field) => !field.hidden).map((field) => {
        const value = values[field.name] ?? '';
        const error = errors[field.name];
        const span = field.wide || field.type === 'textarea' ? 'sm:col-span-2' : undefined;

        if (field.type === 'checkbox') {
          return (
            <div key={field.name} className={cn('flex items-end pb-1', span)}>
              <Checkbox
                name={field.name}
                label={field.label}
                description={field.hint}
                checked={value === 'true'}
                disabled={field.disabled}
                onChange={(e) => change(field, e.target.checked ? 'true' : 'false')}
              />
            </div>
          );
        }

        let control: ReactNode;
        if (field.type === 'file') {
          control = (
            <FileInput
              accept={field.accept}
              value={files?.[field.name] ?? null}
              currentUrl={fileUrls?.[field.name]}
              onChange={(file) => setFile?.(field.name, file)}
              onError={onFileError}
              disabled={field.disabled}
            />
          );
        } else if (field.type === 'select') {
          control = (
            <Select
              value={value}
              onChange={(e) => change(field, e.target.value)}
              options={(field.options ?? []) as SelectOption[]}
              placeholder={field.placeholder ?? 'Select...'}
              disabled={field.disabled}
            />
          );
        } else if (field.type === 'combobox') {
          control = (
            <Combobox
              value={value}
              onChange={(v) => change(field, v)}
              onSearchChange={field.onSearchChange}
              openRequest={field.openRequest}
              autoOpen={field.autoOpen}
              emptyText={field.emptyText}
              onLoadMore={field.onLoadMore}
              options={(field.options ?? []) as ComboOption[]}
              placeholder={field.placeholder}
              disabled={field.disabled}
              loading={field.loading}
            />
          );
        } else if (field.type === 'password') {
          control = (
            <PasswordInput value={value} onChange={(e) => change(field, e.target.value)} autoComplete="new-password" disabled={field.disabled} />
          );
        } else if (field.type === 'textarea') {
          control = (
            <Textarea value={value} onChange={(e) => change(field, e.target.value)} placeholder={field.placeholder} maxLength={field.maxLength} disabled={field.disabled} />
          );
        } else {
          control = (
            <Input
              type={field.type ?? 'text'}
              value={value}
              onChange={(e) => change(field, e.target.value)}
              placeholder={field.placeholder}
              maxLength={field.maxLength}
              inputMode={field.inputMode}
              disabled={field.disabled}
              step={field.type === 'number' ? 'any' : undefined}
            />
          );
        }

        return (
          <FormField key={field.name} label={field.label} error={error} hint={field.hint} required={field.required} className={span}>
            {control as never}
          </FormField>
        );
      })}
    </div>
  );
}
