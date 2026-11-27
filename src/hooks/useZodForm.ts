import { useCallback, useState, type FormEvent } from 'react';
import type { ZodTypeAny, input, output } from 'zod';

type FieldErrors<T> = Partial<Record<keyof T, string>>;

/** Validación con Zod sin dependencias adicionales de formularios. */
export function useZodForm<S extends ZodTypeAny>(schema: S, initialValues: input<S>) {
  type Values = input<S>;
  type Parsed = output<S>;

  const [values, setValues] = useState<Values>(initialValues);
  const [errors, setErrors] = useState<FieldErrors<Values>>({});

  const setField = useCallback(<K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  }, []);

  const validate = useCallback((): Parsed | null => {
    const result = schema.safeParse(values);
    if (result.success) {
      setErrors({});
      return result.data;
    }
    const next: FieldErrors<Values> = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0];
      if (typeof key === 'string' && next[key as keyof Values] === undefined) {
        next[key as keyof Values] = issue.message;
      }
    }
    setErrors(next);
    return null;
  }, [schema, values]);

  const submit = useCallback(
    (onValid: (data: Parsed) => Promise<void> | void) => async (event: FormEvent) => {
      event.preventDefault();
      const data = validate();
      if (data) await onValid(data);
    },
    [validate],
  );

  const reset = useCallback((nextValues: Values = initialValues) => {
    setValues(nextValues);
    setErrors({});
  }, [initialValues]);

  return { values, errors, setField, validate, submit, reset };
}
