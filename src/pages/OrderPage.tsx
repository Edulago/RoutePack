import { Ban, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Dialog } from '../components/Dialog';
import { DistrictSelect } from '../components/DistrictSelect';
import { FormField, useSubmit } from '../components/form';
import { SearchSelect } from '../components/SearchSelect';
import { PageHeader } from '../components/ui';
import { sumBy } from '../domain/collections';
import { formatNumber, formatTime, formatVolume, formatWeight, parseTime } from '../domain/format';
import { countPackages, createItem, measureItems } from '../domain/packages';
import type { Order, Product } from '../domain/types';
import { useOperation } from '../state/OperationProvider';

/** `weights` keeps the typed text of each package, keyed by package id. */
type ProductLine = { key: number; productId: string; weights: Record<string, string> };

const createLine = (key: number): ProductLine => ({ key, productId: '', weights: {} });

/** Turns the typed weights of one product into packages. */
const readLine = (line: ProductLine, product: Product) =>
  product.packages.map((item) => {
    const text = line.weights[item.id] ?? '';
    return { item, text, ...countPackages(text ? Number(text) : 0, item.weight) };
  });

type CardProps = {
  line: ProductLine;
  products: Product[];
  onChange: (line: ProductLine) => void;
  onRemove?: () => void;
};

function ProductCard({ line, products, onChange, onRemove }: CardProps) {
  const product = products.find(({ id }) => id === line.productId);
  const rows = product ? readLine(line, product) : [];
  const options = products.map(({ id, name, sku }) => ({ value: id, label: name, detail: sku }));

  return (
    <div className="product-card">
      <div className="product-card__main">
        <SearchSelect
          label="Produto"
          placeholder="Busque por nome ou SKU"
          value={line.productId}
          options={options}
          onChange={(productId) => onChange({ ...line, productId, weights: {} })}
        />
        {!product && <span className="muted">Escolha o produto para ver as embalagens.</span>}
        {rows.map(({ item, text, quantity, error }) => (
          <label key={item.id} className="product-card__package">
            {item.name}
            <input
              type="number"
              className="field"
              min={0}
              step="any"
              placeholder="Peso (kg)"
              aria-label={`Peso em ${item.name}, em kg`}
              aria-invalid={Boolean(error)}
              value={text}
              onChange={(event) => onChange({ ...line, weights: { ...line.weights, [item.id]: event.target.value } })}
            />
            {error ? (
              <span className="form-error">{error}</span>
            ) : (
              <span className="muted">{quantity > 0 ? `${quantity} × ${item.name}` : ''}</span>
            )}
          </label>
        ))}
      </div>
      <div className="product-card__summary">
        <span className="muted">Resumo da embalagem</span>
        {rows
          .filter(({ quantity }) => quantity > 0)
          .map(({ item, quantity }) => (
            <span key={item.id}>
              {quantity} × {item.name} = {formatNumber(quantity * item.weight, 0)} kg
            </span>
          ))}
        <strong>{formatWeight(sumBy(rows, ({ item, quantity }) => quantity * item.weight))}</strong>
        {onRemove && (
          <button type="button" className="button small" onClick={onRemove}>
            <Trash2 size={13} /> Remover
          </button>
        )}
      </div>
    </div>
  );
}

/** Rebuilds the form of an order that already exists. Products or packages that no longer exist stay out. */
function toLines(order: Order, products: Product[]): ProductLine[] {
  const productIds = [...new Set(order.items.map(({ productId }) => productId))];
  return productIds.map((productId, index) => {
    const packages = products.find(({ id }) => id === productId)?.packages ?? [];
    const items = order.items.filter((item) => item.productId === productId);
    const weights = items.map(({ packageId, quantity }) => {
      const weight = packages.find(({ id }) => id === packageId)?.weight ?? 0;
      return [packageId, String(weight * quantity)];
    });
    return { key: index + 1, productId, weights: Object.fromEntries(weights) };
  });
}

const formatZipCode = (text: string) =>
  text
    .replace(/\D/g, '')
    .slice(0, 8)
    .replace(/^(\d{5})(\d)/, '$1-$2');

/** Creates an order, or edits `order`. */
function OrderForm({ order }: { order?: Order }) {
  const { products, catalogOrders, createOrder, updateOrder, cancelOrder, findAddress } = useOperation();
  const { isBusy, error, submit } = useSubmit();
  const zipSearch = useSubmit();
  const navigate = useNavigate();
  const [isCancelling, setIsCancelling] = useState(false);
  const [fields, setFields] = useState({
    orderNumber: order?.orderNumber ?? '',
    customer: order?.customer ?? '',
    zipCode: order?.zipCode ?? '',
    address: order?.address ?? '',
    start: formatTime(order?.windowStart ?? 480),
    end: formatTime(order?.windowEnd ?? 1080),
  });
  const [district, setDistrict] = useState(order?.district ?? '');
  const [lines, setLines] = useState(() => (order ? toLines(order, products) : [createLine(1)]));

  const setField = (field: keyof typeof fields) => (event: { target: { value: string } }) =>
    setFields({ ...fields, [field]: event.target.value });

  const packages = lines.flatMap((line) => {
    const product = products.find(({ id }) => id === line.productId);
    return product ? readLine(line, product).map((row) => ({ ...row, product })) : [];
  });
  const chosen = packages.filter(({ quantity }) => quantity > 0);
  const totals = measureItems(chosen.map(({ product, item, quantity }) => createItem('', product, item, quantity)));

  const isRepeated = !order && catalogOrders.some(({ orderNumber }) => orderNumber === fields.orderNumber);
  const isWindowInverted = parseTime(fields.start) >= parseTime(fields.end);
  const problem =
    (isRepeated && 'Já existe um pedido com esse número') ||
    (isWindowInverted && 'O fim da janela deve ser depois do início') ||
    (packages.some((row) => row.error) && 'Corrija os pesos que não fecham embalagens') ||
    (!district && 'Escolha o bairro') ||
    (!chosen.length && 'Informe o peso de ao menos uma embalagem');

  const searchZipCode = () =>
    zipSearch.submit(async () => {
      const found = await findAddress(fields.zipCode);
      setFields((current) => ({ ...current, address: `${found.street}, ` }));
      setDistrict(found.district);
    });

  const goBack = () => navigate('/orders');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (problem) return;
    const draft = {
      orderNumber: fields.orderNumber,
      customer: fields.customer.trim(),
      zipCode: fields.zipCode,
      address: fields.address.trim(),
      district,
      windowStart: parseTime(fields.start),
      windowEnd: parseTime(fields.end),
      items: chosen.map(({ product, item, quantity }) => ({ productId: product.id, packageId: item.id, quantity })),
    };
    submit(() => (order ? updateOrder(draft) : createOrder(draft)), goBack);
  }

  return (
    <>
      <PageHeader
        title={order ? `Pedido ${order.orderNumber}` : 'Novo pedido'}
        subtitle={
          order
            ? 'As rotas já calculadas não mudam. Otimize de novo para usar os novos dados.'
            : 'Informe o peso de cada embalagem. A quantidade é calculada.'
        }
      >
        {order && (
          <button className="button" onClick={() => setIsCancelling(true)}>
            <Ban size={14} /> Cancelar pedido
          </button>
        )}
      </PageHeader>
      <form id="order-form" className="form" onSubmit={handleSubmit}>
        <section className="form-section">
          <h2>Entrega</h2>
          <div className="form-grid">
            <FormField label="Número do pedido" error={isRepeated ? 'Já existe' : null}>
              <input
                className="field"
                required
                disabled={Boolean(order)}
                inputMode="numeric"
                pattern="[0-9]+"
                title="Só números"
                value={fields.orderNumber}
                onChange={setField('orderNumber')}
              />
            </FormField>
            <FormField label="Cliente" wide>
              <input className="field" required value={fields.customer} onChange={setField('customer')} />
            </FormField>
            <FormField label="CEP (opcional)" error={zipSearch.error} as="div">
              <span className="field-group">
                <input
                  className="field"
                  aria-label="CEP"
                  inputMode="numeric"
                  pattern="[0-9]{5}-[0-9]{3}"
                  title="Oito números"
                  placeholder="82900-001"
                  value={fields.zipCode}
                  onChange={(event) => setFields({ ...fields, zipCode: formatZipCode(event.target.value) })}
                />
                <button
                  type="button"
                  className="button"
                  disabled={fields.zipCode.length < 9 || zipSearch.isBusy}
                  onClick={searchZipCode}
                >
                  Consultar
                </button>
              </span>
            </FormField>
            <FormField label="Endereço" wide>
              <input
                className="field"
                required
                placeholder="Rua e número"
                value={fields.address}
                onChange={setField('address')}
              />
            </FormField>
            <FormField label="Bairro" as="div">
              <DistrictSelect value={district} onChange={setDistrict} />
            </FormField>
            <FormField label="Recebe a partir de">
              <input type="time" className="field" required value={fields.start} onChange={setField('start')} />
            </FormField>
            <FormField label="Recebe até">
              <input type="time" className="field" required value={fields.end} onChange={setField('end')} />
            </FormField>
          </div>
        </section>
        <section className="form-section">
          <h2>Produtos e embalagens</h2>
          {lines.map((line) => (
            <ProductCard
              key={line.key}
              line={line}
              products={products.filter(
                ({ id }) => id === line.productId || !lines.some(({ productId }) => productId === id),
              )}
              onChange={(changed) => setLines(lines.map((other) => (other.key === line.key ? changed : other)))}
              onRemove={lines.length > 1 ? () => setLines(lines.filter(({ key }) => key !== line.key)) : undefined}
            />
          ))}
          <button
            type="button"
            className="button"
            disabled={lines.length >= products.length}
            onClick={() => setLines([...lines, createLine(Math.max(...lines.map(({ key }) => key)) + 1)])}
          >
            <Plus size={14} /> Adicionar produto
          </button>
        </section>
      </form>
      <div className="form-bar">
        <span>
          Total <strong>{formatWeight(totals.weight)}</strong>, {formatVolume(totals.volume)}
        </span>
        <span className={error ? 'form-error' : 'muted'} role="status">
          {error ?? problem}
        </span>
        <div className="push-right">
          <Link className="button" to="/orders">
            Voltar
          </Link>
          <button className="button primary" form="order-form" disabled={isBusy || Boolean(problem)}>
            {order ? 'Salvar pedido' : 'Criar pedido'}
          </button>
        </div>
      </div>
      {order && isCancelling && (
        <Dialog
          title={`Cancelar o pedido ${order.orderNumber}?`}
          subtitle={order.customer}
          submitLabel="Cancelar pedido"
          closeLabel="Manter pedido"
          isSubmitDisabled={isBusy}
          error={error}
          onSubmit={() => submit(() => cancelOrder(order.orderNumber), goBack)}
          onClose={() => setIsCancelling(false)}
        >
          <p>Ele não entra nas próximas otimizações. As versões já calculadas continuam como estão.</p>
        </Dialog>
      )}
    </>
  );
}

/** `/orders/new` or `/orders/48201`. */
export function OrderPage() {
  const { orderNumber } = useParams();
  const { catalogOrders, isLoading } = useOperation();
  const order = catalogOrders.find((item) => item.orderNumber === orderNumber);

  if (isLoading) return <p className="message">Carregando…</p>;
  if (orderNumber && !order) return <p className="message">O pedido {orderNumber} não foi encontrado.</p>;
  if (order?.isCancelled) return <p className="message">O pedido {orderNumber} foi cancelado.</p>;
  return <OrderForm key={orderNumber} order={order} />;
}
