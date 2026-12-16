import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Dialog } from '../components/Dialog';
import { FormField, useSubmit } from '../components/form';
import { EMPTY_PACKAGE, PackageFields } from '../components/PackageFields';
import { EditButton, PageHeader, SearchField } from '../components/ui';
import { matchesSearch, sumBy } from '../domain/collections';
import { formatNumber, formatPackageVolume, pluralize } from '../domain/format';
import { getVolume } from '../domain/packages';
import type { Package, Product } from '../domain/types';
import type { PackageDraft } from '../services/contracts';
import { useOperation } from '../state/OperationProvider';

function ProductDialog({ onClose }: { onClose: () => void }) {
  const { createProduct } = useOperation();
  const { isBusy, error, submit } = useSubmit();
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [firstPackage, setFirstPackage] = useState(EMPTY_PACKAGE);

  return (
    <Dialog
      title="Novo produto"
      subtitle="Outras embalagens podem ser adicionadas depois"
      submitLabel="Cadastrar"
      isSubmitDisabled={isBusy}
      error={error}
      onSubmit={() => submit(() => createProduct({ name, sku, package: firstPackage }), onClose)}
      onClose={onClose}
    >
      <div className="form-grid">
        <FormField label="Nome" wide>
          <input className="field" required value={name} onChange={(event) => setName(event.target.value)} />
        </FormField>
        <FormField label="SKU">
          <input className="field" required value={sku} onChange={(event) => setSku(event.target.value)} />
        </FormField>
      </div>
      <h2>Primeira embalagem</h2>
      <PackageFields value={firstPackage} onChange={setFirstPackage} />
    </Dialog>
  );
}

function NameDialog({ product, onClose }: { product: Product; onClose: () => void }) {
  const { updateProduct } = useOperation();
  const { isBusy, error, submit } = useSubmit();
  const [name, setName] = useState(product.name);
  const [sku, setSku] = useState(product.sku);

  return (
    <Dialog
      title="Editar produto"
      submitLabel="Salvar"
      isSubmitDisabled={isBusy}
      error={error}
      onSubmit={() => submit(() => updateProduct(product.id, { name, sku }), onClose)}
      onClose={onClose}
    >
      <div className="form-grid">
        <FormField label="Nome" wide>
          <input className="field" required value={name} onChange={(event) => setName(event.target.value)} />
        </FormField>
        <FormField label="SKU">
          <input className="field" required value={sku} onChange={(event) => setSku(event.target.value)} />
        </FormField>
      </div>
    </Dialog>
  );
}

/** Without `item` it adds a package. */
function PackageDialog({ product, item, onClose }: { product: Product; item?: Package; onClose: () => void }) {
  const { savePackage } = useOperation();
  const { isBusy, error, submit } = useSubmit();
  const [draft, setDraft] = useState<PackageDraft>(() => {
    if (!item) return EMPTY_PACKAGE;
    const { name, weight, length, width, height } = item;
    return { name, weight, length, width, height };
  });

  return (
    <Dialog
      title={item ? 'Editar embalagem' : 'Nova embalagem'}
      subtitle={product.name}
      submitLabel={item ? 'Salvar' : 'Adicionar'}
      isSubmitDisabled={isBusy}
      error={error}
      onSubmit={() => submit(() => savePackage(product.id, item?.id ?? null, draft), onClose)}
      onClose={onClose}
    >
      <PackageFields value={draft} onChange={setDraft} />
      {item && <p className="muted">Pedidos já criados continuam com as medidas antigas até serem salvos de novo.</p>}
    </Dialog>
  );
}

const PackageCells = ({ item }: { item: Package }) => (
  <>
    <td>{item.name}</td>
    <td className="number">{formatNumber(item.weight, Number.isInteger(item.weight) ? 0 : 1)}</td>
    <td className="number">
      {[item.length, item.width, item.height].map((value) => formatNumber(value, 2)).join(' × ')}
    </td>
    <td className="number">{formatPackageVolume(getVolume(item))}</td>
  </>
);

type OpenDialog =
  { kind: 'create' } | { kind: 'name'; product: Product } | { kind: 'package'; product: Product; item?: Package };

/** One line per package. The product is in the first one. */
const ProductRows = ({ product, onOpen }: { product: Product; onOpen: (dialog: OpenDialog) => void }) =>
  product.packages.map((item, index) => (
    <tr key={item.id} className={index < product.packages.length - 1 ? 'grouped' : ''}>
      <td>
        {index === 0 && (
          <span className="inline-group">
            <strong>{product.name}</strong>
            <EditButton label={`Editar ${product.name}`} onClick={() => onOpen({ kind: 'name', product })} />
          </span>
        )}
      </td>
      <td>{index === 0 && <span className="muted">{product.sku}</span>}</td>
      <PackageCells item={item} />
      <td>
        <EditButton
          label={`Editar ${item.name} de ${product.name}`}
          onClick={() => onOpen({ kind: 'package', product, item })}
        />
      </td>
      <td className="number">
        {index === 0 && (
          <button
            className="button small"
            aria-label={`Adicionar embalagem a ${product.name}`}
            onClick={() => onOpen({ kind: 'package', product })}
          >
            <Plus size={13} /> Embalagem
          </button>
        )}
      </td>
    </tr>
  ));

export function Products() {
  const { products } = useOperation();
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const close = () => setDialog(null);

  const visible = products.filter(({ name, sku, packages }) =>
    matchesSearch([name, sku, ...packages.map((item) => item.name)], search),
  );
  const packageCount = sumBy(products, ({ packages }) => packages.length);

  return (
    <>
      <PageHeader title="Produtos" subtitle={`${pluralize(products.length, 'produto')}, ${packageCount} embalagens`}>
        <button className="button primary" onClick={() => setDialog({ kind: 'create' })}>
          <Plus size={14} /> Novo produto
        </button>
      </PageHeader>
      <div className="filters">
        <SearchField
          label="Pesquisar produtos"
          placeholder="Nome, SKU ou embalagem"
          value={search}
          onChange={setSearch}
        />
      </div>
      <div className="table-area">
        <table>
          <thead>
            <tr>
              <th>Produto</th>
              <th>SKU</th>
              <th>Embalagem</th>
              <th className="number">Peso (kg)</th>
              <th className="number">C × L × A (m)</th>
              <th className="number">Volume</th>
              <th />
              <th />
            </tr>
          </thead>
          <tbody>
            {visible.map((product) => (
              <ProductRows key={product.id} product={product} onOpen={setDialog} />
            ))}
          </tbody>
        </table>
        {!visible.length && <p className="message">Nenhum produto com essa busca.</p>}
      </div>
      {dialog?.kind === 'create' && <ProductDialog onClose={close} />}
      {dialog?.kind === 'name' && <NameDialog product={dialog.product} onClose={close} />}
      {dialog?.kind === 'package' && <PackageDialog product={dialog.product} item={dialog.item} onClose={close} />}
    </>
  );
}
