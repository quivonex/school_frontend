import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Save } from 'lucide-react';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { EntityFields, rulesFrom, type FieldDef, type FieldsInput } from './EntityForm';
import type { Rules } from './useForm';
import { useForm } from './useForm';

interface EntityFormModalProps {
  open: boolean;
  title: string;
  description?: ReactNode;
  /** Field list, or a function of the current values (dependent dropdowns). */
  fields: FieldsInput;
  initialValues: Record<string, string>;
  submitLabel?: string;
  onSubmit: (values: Record<string, string>) => Promise<void>;
  onClose: () => void;
  size?: 'md' | 'lg' | 'xl';
  /** Extra content under the fields (notes, nested editors). */
  children?: ReactNode;
}

/** Create / edit dialog built from field definitions. Server field errors appear under the inputs. */
export function EntityFormModal({
  open,
  title,
  description,
  fields,
  initialValues,
  submitLabel = 'Save',
  onSubmit,
  onClose,
  size = 'lg',
  children,
}: EntityFormModalProps) {
  const formId = useId();
  const setValueRef = useRef<(name: string, value: string) => void>(() => {});
  const fieldsFor = (values: Record<string, string>): FieldDef[] =>
    typeof fields === 'function' ? fields(values, (name, value) => setValueRef.current(name, value)) : fields;

  // Rules are resolved against the current values, so dependent fields validate correctly.
  const rules: Rules<Record<string, string>> = {};
  for (const field of fieldsFor(initialValues)) {
    rules[field.name] = (values: Record<string, string>) => {
      const rule = rulesFrom(fieldsFor(values))[field.name];
      return !rule ? [] : typeof rule === 'function' ? rule(values) : rule;
    };
  }
  const form = useForm({ initialValues, rules, onSubmit });

  useEffect(() => {
    setValueRef.current = form.setValue;
  }, [form.setValue]);
  const { setValues, setErrors } = form;

  // Reset the form each time the dialog opens (new record or another row).
  useEffect(() => {
    if (open) {
      setValues(initialValues);
      setErrors({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={form.submitting}
      size={size}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={form.submitting}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={form.submitting} leftIcon={<Save className="h-4 w-4" />}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={form.handleSubmit} noValidate className="space-y-4">
        {form.errors._form && <Alert tone="danger">{form.errors._form}</Alert>}
        <EntityFields fields={fieldsFor(form.values)} values={form.values} errors={form.errors} setValue={form.setValue} />
        {children}
      </form>
    </Modal>
  );
}
