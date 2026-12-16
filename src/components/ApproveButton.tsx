import { Check } from 'lucide-react';
import { useState } from 'react';
import { pluralize } from '../domain/format';
import type { PlanVersion } from '../domain/types';
import { useOperation } from '../state/OperationProvider';
import { Dialog } from './Dialog';
import { useSubmit } from './form';

type Props = { planningId: string; version: PlanVersion; unassignedCount: number; isDisabled?: boolean };

/** A partial version leaves orders behind, so it asks before approving. */
export function ApproveButton({ planningId, version, unassignedCount, isDisabled }: Props) {
  const { approveVersion } = useOperation();
  const { isBusy, error, submit } = useSubmit();
  const [isConfirming, setIsConfirming] = useState(false);

  if (version.isApproved) {
    return (
      <span className="inline-group">
        <Check size={14} /> Aprovada
      </span>
    );
  }

  const approve = () =>
    submit(
      () => approveVersion(planningId, version.number),
      () => setIsConfirming(false),
    );

  return (
    <>
      <button
        className="button small"
        disabled={isBusy || isDisabled}
        onClick={() => (unassignedCount ? setIsConfirming(true) : approve())}
      >
        <Check size={13} /> Aprovar
      </button>
      {isConfirming && (
        <Dialog
          title={`Aprovar a versão ${version.number}?`}
          submitLabel="Aprovar mesmo assim"
          isSubmitDisabled={isBusy}
          error={error}
          onSubmit={approve}
          onClose={() => setIsConfirming(false)}
        >
          <p>
            Esta versão é parcial. Ficam sem entrega, inteiros ou em parte: {pluralize(unassignedCount, 'pedido')}.
          </p>
        </Dialog>
      )}
    </>
  );
}
