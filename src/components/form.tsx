import { useState, type ReactNode } from 'react';

type FormFieldProps = {
  label: string;
  error?: string | null;
  wide?: boolean;
  /** For fields that name themselves. A <label> would send clicks on their list back to the input. */
  as?: 'label' | 'div';
  children: ReactNode;
};

export const FormField = ({ label, error, wide, as: Tag = 'label', children }: FormFieldProps) => (
  <Tag className={wide ? 'form-field wide' : 'form-field'}>
    <span className="muted">{label}</span>
    {children}
    {error && <span className="form-error">{error}</span>}
  </Tag>
);

/** Runs a service call: blocks a second click and keeps the message when the service rejects. */
export function useSubmit() {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(action: () => Promise<void>, onSuccess?: () => void) {
    if (isBusy) return;
    setIsBusy(true);
    setError(null);
    try {
      await action();
      onSuccess?.();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível concluir. Tente de novo.');
    } finally {
      setIsBusy(false);
    }
  }
  return { isBusy, error, submit };
}
