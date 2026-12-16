import { useState, type ChangeEvent } from 'react';
import { pluralize } from '../domain/format';
import { IMPORT_EXAMPLE, readOrders, type ImportProblem } from '../domain/orderImport';
import { useOperation } from '../state/OperationProvider';
import { Dialog } from './Dialog';
import { FormField, useSubmit } from './form';

type Result = { createdCount: number; problems: ImportProblem[] };

export function ImportDialog({ onClose }: { onClose: () => void }) {
  const { products, importOrders } = useOperation();
  const { isBusy, error, submit } = useSubmit();
  const [text, setText] = useState('');
  const [result, setResult] = useState<Result | null>(null);

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) setText(await file.text());
    setResult(null);
  }

  async function importText() {
    const { drafts, problems } = readOrders(text, products);
    const imported = await importOrders(drafts);
    setResult({ createdCount: imported.createdCount, problems: [...problems, ...imported.problems] });
  }

  return (
    <Dialog
      title="Importar pedidos"
      subtitle="Um CSV com uma embalagem por linha, separado por ponto e vírgula"
      submitLabel={result ? 'Concluir' : 'Importar'}
      closeLabel="Fechar"
      isSubmitDisabled={isBusy || !text.trim()}
      error={error}
      onSubmit={() => (result ? onClose() : submit(importText))}
      onClose={onClose}
      tools={
        <button
          type="button"
          className="button"
          onClick={() => {
            setText(IMPORT_EXAMPLE);
            setResult(null);
          }}
        >
          Usar exemplo
        </button>
      }
    >
      <FormField label="Arquivo CSV">
        <input type="file" accept=".csv,text/csv" onChange={readFile} />
      </FormField>
      <FormField label="Ou cole o conteúdo">
        <textarea
          className="field import-text"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setResult(null);
          }}
        />
      </FormField>
      {result && (
        <div role="status">
          <p>
            <strong>Criados: {pluralize(result.createdCount, 'pedido')}</strong>
            {result.problems.length > 0 && `. Recusados: ${result.problems.length}`}
          </p>
          {result.problems.length > 0 && (
            <ul className="problems">
              {result.problems.map(({ order, message }) => (
                <li key={order}>
                  <strong>{order}</strong> {message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Dialog>
  );
}
