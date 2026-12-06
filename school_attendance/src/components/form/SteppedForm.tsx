import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Save } from 'lucide-react';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Card, CardBody, CardHeader } from '../ui/Card';
import { useToast } from '../ui/toastContext';
import { cn } from '@/utils/cn';
import { EntityFields, rulesFrom, type FieldDef } from './EntityForm';
import { useForm, type Rules } from './useForm';

export interface FormSection {
  key: string;
  title: string;
  description?: string;
  fields: FieldDef[];
}

type Values = Record<string, string>;

interface SteppedFormProps {
  /** Sections built from the current values (dependent dropdowns, hidden fields). */
  sections: (values: Values, setValue: (name: string, value: string) => void) => FormSection[];
  initialValues: Values;
  /** Links to files already stored on the server (edit mode). */
  fileUrls?: Record<string, string | null | undefined>;
  submitLabel: string;
  onSubmit: (values: Values, files: Record<string, File>) => Promise<void>;
  onCancel?: () => void;
  /** Extra content shown under the last step (e.g. a summary). */
  footerNote?: ReactNode;
}

function runRules(fields: FieldDef[], values: Values): Record<string, string> {
  const errors: Record<string, string> = {};
  const rules = rulesFrom(fields);
  for (const [name, rule] of Object.entries(rules)) {
    const list = typeof rule === 'function' ? rule(values) : (rule ?? []);
    for (const validate of list) {
      const message = validate(values[name] ?? '');
      if (message) {
        errors[name] = message;
        break;
      }
    }
  }
  return errors;
}

/**
 * Long forms split into steps (tabs). "Next" checks the current step; saving checks every step
 * and jumps to the first step with a problem. Server field errors are mapped to their step too.
 */
export function SteppedForm({ sections, initialValues, fileUrls, submitLabel, onSubmit, onCancel, footerNote }: SteppedFormProps) {
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [visited, setVisited] = useState(0);
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const setValueRef = useRef<(name: string, value: string) => void>(() => {});
  const filesRef = useRef(files);
  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  const sectionsFor = (values: Values) => sections(values, (name, value) => setValueRef.current(name, value));

  // Validation happens per step (below); the form helper only handles submit state and server errors.
  const rules: Rules<Values> = {};
  const form = useForm<Values>({
    initialValues,
    rules,
    onSubmit: async (values) => {
      const chosen: Record<string, File> = {};
      for (const [name, file] of Object.entries(filesRef.current)) if (file) chosen[name] = file;
      await onSubmit(values, chosen);
    },
  });

  useEffect(() => {
    setValueRef.current = form.setValue;
  }, [form.setValue]);

  const current = sectionsFor(form.values);
  const section = current[Math.min(step, current.length - 1)];
  const isLast = step >= current.length - 1;

  // Which steps have errors (client or server).
  const errorSteps = useMemo(() => {
    const result = new Set<number>();
    current.forEach((s, index) => {
      if (s.fields.some((f) => form.errors[f.name])) result.add(index);
    });
    return result;
  }, [current, form.errors]);

  // After a failed save, show the first step with an error.
  useEffect(() => {
    if (!form.submitting && errorSteps.size) {
      const firstError = Math.min(...errorSteps);
      if (!errorSteps.has(step)) setStep(firstError);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.submitting, form.errors]);

  const goTo = (index: number) => {
    setStep(index);
    setVisited((v) => Math.max(v, index));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const next = () => {
    const errors = runRules(section.fields, form.values);
    form.setErrors(errors);
    if (Object.keys(errors).length) return;
    goTo(step + 1);
  };

  const save = async () => {
    const all = runRules(current.flatMap((s) => s.fields), form.values);
    if (Object.keys(all).length) {
      form.setErrors(all);
      const firstError = current.findIndex((s) => s.fields.some((f) => all[f.name]));
      if (firstError >= 0) goTo(firstError);
      return;
    }
    await form.handleSubmit();
  };

  return (
    <div className="space-y-4">
      <nav aria-label="Form steps" className="overflow-x-auto scrollbar-thin">
        <ol className="flex min-w-max gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-card">
          {current.map((s, index) => (
            <li key={s.key}>
              <button
                type="button"
                onClick={() => (index <= visited || index < step ? goTo(index) : undefined)}
                disabled={index > visited}
                aria-current={index === step ? 'step' : undefined}
                className={cn(
                  'flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                  index === step ? 'bg-primary-600 text-white' : index <= visited ? 'text-slate-700 hover:bg-slate-100' : 'text-slate-400',
                )}
              >
                <span
                  className={cn(
                    'flex h-5 w-5 items-center justify-center rounded-full text-xs',
                    index === step ? 'bg-white/20' : errorSteps.has(index) ? 'bg-red-100 text-red-600' : 'bg-slate-100',
                  )}
                >
                  {errorSteps.has(index) && index !== step ? '!' : index + 1}
                </span>
                {s.title}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {form.errors._form && <Alert tone="danger">{form.errors._form}</Alert>}

      <Card>
        <CardHeader title={section.title} description={section.description} />
        <CardBody>
          <EntityFields
            fields={section.fields}
            values={form.values}
            errors={form.errors}
            setValue={form.setValue}
            files={files}
            setFile={(name, file) => setFiles((f) => ({ ...f, [name]: file }))}
            fileUrls={fileUrls}
            onFileError={(message) => toast.error('File not accepted', message)}
          />
          {isLast && footerNote && <div className="mt-4">{footerNote}</div>}
        </CardBody>
      </Card>

      <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex gap-2">
          {onCancel && (
            <Button variant="ghost" onClick={onCancel} disabled={form.submitting}>
              Cancel
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          {step > 0 && (
            <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={() => goTo(step - 1)} disabled={form.submitting}>
              Back
            </Button>
          )}
          {!isLast && (
            <Button variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />} onClick={next}>
              Next
            </Button>
          )}
          <Button
            variant={isLast ? 'primary' : 'outline'}
            loading={form.submitting}
            leftIcon={<Save className="h-4 w-4" />}
            onClick={save}
          >
            {submitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
