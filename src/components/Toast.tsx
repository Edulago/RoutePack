import { Undo2 } from 'lucide-react';
import { useEffect, useEffectEvent } from 'react';
import { useOperation } from '../state/OperationProvider';

const DURATION_MS = 6000;

export function Toast() {
  const { toast, closeToast, undo } = useOperation();

  const handleTimeout = useEffectEvent(closeToast);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => handleTimeout(), DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;

  return (
    <div className="toast" role="status">
      {toast.text}
      {toast.previousPlan && (
        <button onClick={undo}>
          <Undo2 size={13} /> Desfazer
        </button>
      )}
    </div>
  );
}
