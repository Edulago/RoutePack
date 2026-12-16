import { X } from 'lucide-react';
import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

type Props = {
  title: string;
  subtitle?: string;
  submitLabel: string;
  closeLabel?: string;
  isSubmitDisabled?: boolean;
  error?: string | null;
  onSubmit: () => void;
  onClose: () => void;
  /** Extra buttons, on the left side of the footer. */
  tools?: ReactNode;
  children: ReactNode;
};

/** Native dialog: the browser keeps the focus inside, closes on Escape and returns the focus afterwards. */
export function Dialog({
  title,
  subtitle,
  submitLabel,
  closeLabel = 'Cancelar',
  isSubmitDisabled,
  error,
  onSubmit,
  onClose,
  tools,
  children,
}: Props) {
  const element = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = element.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    onSubmit();
  }

  // The portal keeps the map from catching the wheel; React events still bubble, hence data-no-pan.
  return createPortal(
    <dialog
      ref={element}
      className="dialog"
      aria-labelledby={titleId}
      data-no-pan
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <form onSubmit={handleSubmit}>
        <header>
          <div>
            <h2 id={titleId}>{title}</h2>
            {subtitle && <span className="muted">{subtitle}</span>}
          </div>
          <button type="button" className="button icon push-right" aria-label="Fechar" onClick={onClose}>
            <X size={15} />
          </button>
        </header>
        <div className="dialog__body">
          {children}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <footer>
          {tools}
          <button type="button" className="button push-right" onClick={onClose}>
            {closeLabel}
          </button>
          <button className="button primary" disabled={isSubmitDisabled}>
            {submitLabel}
          </button>
        </footer>
      </form>
    </dialog>,
    document.body,
  );
}
