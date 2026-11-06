import { useCallback, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

export type FormErrors<T> = Partial<Record<keyof T, string>>;
export type FormValidator<T> = (values: T) => FormErrors<T>;

interface UseFormOptions<T> {
  validate?: FormValidator<T>;
}

/**
 * Hook reutilizable para manejo reactivo de formularios.
 * Mantiene una referencia síncrona (`valuesRef`) además del estado de React para
 * garantizar que `setValue` + `validateField` en un mismo evento (`onBlur` / `onChange`)
 * siempre evalúen el valor más reciente sin cierres obsoletos (stale closures).
 */
export function useForm<T extends Record<string, string>>(
  initialValues: T,
  { validate }: UseFormOptions<T> = {}
) {
  const [values, setValuesState] = useState<T>(initialValues);
  const valuesRef = useRef<T>(initialValues);
  const [errors, setErrors] = useState<FormErrors<T>>({});

  const setValues = useCallback((next: T | ((prev: T) => T)) => {
    setValuesState((prev) => {
      const resolved = typeof next === 'function' ? (next as (prev: T) => T)(prev) : next;
      valuesRef.current = resolved;
      return resolved;
    });
  }, []);

  const setValue = useCallback((name: keyof T, value: string) => {
    const nextSnapshot = { ...valuesRef.current, [name]: value };
    valuesRef.current = nextSnapshot;
    setValuesState(nextSnapshot);
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }, []);

  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setValue(event.target.name as keyof T, event.target.value);
    },
    [setValue]
  );

  const validateAll = useCallback((): boolean => {
    if (!validate) return true;
    const nextErrors = validate(valuesRef.current);
    setErrors(nextErrors);

    const firstErrorKey = Object.keys(nextErrors)[0];
    if (firstErrorKey && typeof document !== 'undefined') {
      window.requestAnimationFrame(() => {
        const element =
          document.getElementById(firstErrorKey) ??
          document.querySelector<HTMLElement>(`[name="${firstErrorKey}"]`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          element.focus?.();
        }
      });
    }

    return Object.keys(nextErrors).length === 0;
  }, [validate]);

  const validateField = useCallback(
    (name: keyof T, overrideValue?: string) => {
      if (!validate) return;
      const targetValues =
        overrideValue !== undefined
          ? { ...valuesRef.current, [name]: overrideValue }
          : valuesRef.current;
      const nextErrors = validate(targetValues);
      setErrors((prev) => {
        const next = { ...prev };
        if (nextErrors[name]) {
          next[name] = nextErrors[name];
        } else {
          delete next[name];
        }
        return next;
      });
    },
    [validate]
  );

  const reset = useCallback(
    (nextValues: T = initialValues) => {
      valuesRef.current = nextValues;
      setValuesState(nextValues);
      setErrors({});
    },
    [initialValues]
  );

  const hasErrors = useMemo(() => Object.keys(errors).length > 0, [errors]);

  return {
    values,
    errors,
    hasErrors,
    setValue,
    setValues,
    setErrors,
    handleChange,
    validateAll,
    validateField,
    reset,
  };
}
