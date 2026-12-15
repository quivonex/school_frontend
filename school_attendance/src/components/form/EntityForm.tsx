import type { ReactNode } from 'react';
import { Combobox, type ComboOption } from '../ui/Combobox';
import { FileInput } from '../ui/FileInput';
import { Checkbox } from '../ui/Checkbox';
import { FormField } from '../ui/FormField';
import { Input, PasswordInput } from '../ui/Input';
import { Select, type SelectOption } from '../ui/Select';
import { Textarea } from '../ui/Textarea';
import { cn } from '@/utils/cn';
import { matches, required as requiredRule, personName, mobileNumber, aadhaarNumber, panNumber, pinCode, ifscCode, email, birthDate, limitDigits, pattern, maxLength, wholeNumber, nonnegativeAmount, academicYear, decimal, type Validator } from '@/utils/validators';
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


/** Apply format rules only to known field names, not arbitrary text or identifiers. */
function fieldFormat(field: FieldDef): { validator: Validator; max?: number; mode?: 'numeric' | 'text' | 'decimal'; clean?: (value: string) => string } | undefined {
  if (field.type && !['text', 'email', 'number', 'date'].includes(field.type)) return;
  const name = field.name.toLowerCase();
  const digits = (validator: Validator, max: number) => ({ validator, max, mode: 'numeric' as const, clean: (value: string) => limitDigits(value, max) });
  if (/^(mobile|mobile_number|phone|phone_no|contact_number|parent_mobile|guardian_mobile|alternate_contact|alternate_contact_number)$/.test(name)) return digits(mobileNumber, 10);
  if (/^(aadhar_card_number|aadhaar_card_number|aadhar_no|aadhaar_no|aadhaar_number|aadhar_number|parent_aadhar)$/.test(name)) return digits(aadhaarNumber, 12);
  if (/^(pin_code|pincode|postal_code)$/.test(name)) return digits(pinCode, 6);
  if (/^(pan_number|pan_no)$/.test(name)) return { validator: panNumber, max: 10, mode: 'text', clean: value => value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) };
  if (/^(ifsc|ifsc_code)$/.test(name)) return { validator: ifscCode, max: 11, mode: 'text', clean: value => value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11) };
  if (/^(first_name|middle_name|middel_name|last_name|full_name|parent_full_name|guardian_full_name|mother_full_name|principle_name|principal_name|trustee_name|driver_name)$/.test(name)) return { validator: personName, clean: value => value.replace(/[^\p{L}\p{M} .'\u2019-]/gu, '') };
  if (field.type === 'email' || /^(email|email_id|parent_email|contact_email)$/.test(name)) return { validator: email };
  if (/^(date_of_birth|dob)$/.test(name)) return { validator: birthDate };
  if (/^(affiliation_number)$/.test(name)) return digits(pattern(/^[0-9]{11}$/, 'Enter exactly 11 digits.'), 11);
  if (/^(school_index_number)$/.test(name)) return digits(pattern(/^[0-9]{7}$/, 'Enter exactly 7 digits.'), 7);
  if (/^(uan_number|appar_id|apaar_id)$/.test(name)) return digits(pattern(/^[0-9]{12}$/, 'Enter exactly 12 digits.'), 12);
  if (/^(pen_no|pen_number)$/.test(name)) return digits(pattern(/^[0-9]{11}$/, 'Enter exactly 11 digits.'), 11);
  if (/^(register_number|register_no)$/.test(name)) return { validator: pattern(/^[A-Z0-9]+$/, 'Use letters and numbers only.'), clean: value => value.toUpperCase().replace(/[^A-Z0-9]/g, '') };
  if (/^(registration_number|license_number|licence_number|pf_number|transaction_id|bus_number|vehicle_number)$/.test(name)) return { validator: pattern(/^[A-Za-z0-9][A-Za-z0-9 /._-]*$/, 'Enter a valid identifier.') };
  if (/^(school_establish_year|establishment_year)$/.test(name)) return digits(value => !value || (/^[0-9]{4}$/.test(value) && Number(value) >= 1000 && Number(value) <= new Date().getFullYear()) ? null : 'Enter a valid establishment year.', 4);
  if (name === 'year_range') return { validator: value => !value ? null : academicYear(value) };
  if (/^(latitude|longitude)$/.test(name)) return { validator: value => !value || (decimal(value) === null && Math.abs(Number(value)) <= (name === 'latitude' ? 90 : 180)) ? null : 'Coordinate is out of range.' };
  if (/^(telephone_number|landline)$/.test(name)) return { validator: pattern(/^[0-9+() -]{6,15}$/, 'Enter a valid telephone number.'), max: 15 };
  if (/^(capacity|total_marks|age|esic_number|bank_account_number|account_number)$/.test(name) && field.inputMode !== 'decimal' && name !== 'total_marks') return { validator: wholeNumber, mode: 'numeric', clean: value => value.replace(/[^0-9]/g, '') };
  if (/^(amount|amount_paid|fee_amount|salary|basic_salary|quantity|quantity_used|total_marks|marks_obtained|obtained_marks|qualifying_marks|scholarship_amount|donation|exam_fee|tution|shoes|books|bus|notebook|uniform)$/.test(name)) return { validator: nonnegativeAmount };
  if (field.inputMode === 'numeric') return { validator: wholeNumber, mode: 'numeric', clean: value => value.replace(/[^0-9]/g, '') };
  if (field.type === 'number' || field.inputMode === 'decimal') return { validator: decimal };
  return undefined;
}

/** Validation rules from field definitions (required + extra validators; checkboxes never required). */
export function rulesFrom(fields: FieldDef[]): Rules<Record<string, string>> {
  const rules: Rules<Record<string, string>> = {};
  for (const field of fields) {
    const list: Validator[] = [];
    if (field.hidden || field.disabled || field.type === 'file') continue;
    if (field.required && field.type !== 'checkbox') list.push(requiredRule(field.label));
    const format = fieldFormat(field);
    if (format) list.push(format.validator);
    if (field.maxLength !== undefined) list.push(maxLength(field.maxLength));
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
    const cleaned = fieldFormat(field)?.clean?.(value) ?? value;
    const next = field.upper ? cleaned.toUpperCase() : cleaned;
    setValue(field.name, next);
    field.onValueChange?.(next);
  };

  return (
    <div className={cn('grid gap-x-4 gap-y-3.5', columns === 2 && 'sm:grid-cols-2')}>
      {fields.filter((field) => !field.hidden).map((field) => {
        const format = fieldFormat(field);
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
              type={format?.mode === 'numeric' ? 'text' : field.type ?? 'text'}
              value={value}
              onChange={(e) => change(field, e.target.value)}
              placeholder={field.placeholder}
              maxLength={Math.min(format?.max ?? Infinity, field.maxLength ?? Infinity) === Infinity ? undefined : Math.min(format?.max ?? Infinity, field.maxLength ?? Infinity)}
              inputMode={format?.mode ?? field.inputMode}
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
