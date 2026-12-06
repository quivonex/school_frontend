import { useCallback, useState, type ChangeEvent, type FormEvent } from 'react';
import { errorMessage, isApiError } from '@/api/errors';
import { runValidators, type Validator } from '@/utils/validators';

type Values = Record<string, string>;
export type Rules<V extends Values> = Partial<Record<keyof V, Validator[] | ((values: V) => Validator[])>>;

interface Options<V extends Values> {
  initialValues: V;
  rules?: Rules<V>;
  /** Called with valid values. Throw (e.g. ApiError) to show server errors in the form. */
  onSubmit: (values: V) => Promise<void> | void;
}

/**
 * Small form helper: values, client validation, submit state, and server field errors
 * (ApiError.fieldErrors) shown under the matching inputs. "_form" holds errors for the whole form.
 */
export function useForm<V extends Values>({ initialValues, rules = {}, onSubmit }: Options<V>) {
  const [values, setValues] = useState<V>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof V | '_form', string>>>({});
  const [submitting, setSubmitting] = useState(false);

  const validateField = useCallback(
    (name: keyof V, all: V): string | null => {
      const rule = rules[name] as Validator[] | ((values: V) => Validator[]) | undefined;
      if (!rule) return null;
      const list = typeof rule === 'function' ? rule(all) : rule;
      return runValidators(all[name] ?? '', list);
    },
    [rules],
  );

  const setValue = useCallback((name: keyof V, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => (current[name] || current._form ? { ...current, [name]: undefined, _form: undefined } : current));
  }, []);

  const bind = (name: keyof V & string) => ({
    name,
    value: values[name] ?? '',
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setValue(name, event.target.value),
    onBlur: () => {
      const message = validateField(name, values);
      if (message) setErrors((current) => ({ ...current, [name]: message }));
    },
  });

  const handleSubmit = async (event?: FormEvent) => {
    event?.preventDefault();
    const found: Partial<Record<keyof V | '_form', string>> = {};
    for (const name of Object.keys(rules) as Array<keyof V>) {
      const message = validateField(name, values);
      if (message) found[name] = message;
    }
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (error) {
      if (isApiError(error) && Object.keys(error.fieldErrors).length) {
        const known = new Set(Object.keys(values));
        const mapped: Partial<Record<keyof V | '_form', string>> = {};
        for (const [field, message] of Object.entries(error.fieldErrors)) {
          if (known.has(field)) mapped[field as keyof V] = message;
          else mapped._form = mapped._form ?? message;
        }
        setErrors(mapped);
      } else {
        setErrors({ _form: errorMessage(error) } as Partial<Record<keyof V | '_form', string>>);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return { values, setValue, setValues, errors, setErrors, bind, handleSubmit, submitting };
}
