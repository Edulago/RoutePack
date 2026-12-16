import type { OrderDraft } from '../services/contracts';
import { parseTime } from './format';
import { countPackages } from './packages';
import type { Product } from './types';

const COLUMNS = ['pedido', 'cliente', 'cep', 'endereco', 'bairro', 'inicio', 'fim', 'sku', 'embalagem', 'peso'] as const;

export const IMPORT_HEADER = COLUMNS.join(';');

export const IMPORT_EXAMPLE = `${IMPORT_HEADER}
50001;Fazenda Modelo;;R. Augusto Stresser, 900;Juvevê;08:00;18:00;BRA-MARANDU;Bag 500 kg;1000
50001;Fazenda Modelo;;R. Augusto Stresser, 900;Juvevê;08:00;18:00;BRA-MARANDU;Saco 25 kg;250
50002;Agro Exemplo;;R. Itupava, 1500;Cristo Rei;09:00;17:00;PAN-MOMBACA;Saco 10 kg;300`;

type Row = Record<(typeof COLUMNS)[number], string>;
export type ImportProblem = { order: string; message: string };

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const normalize = (text: string) => text.trim().toLowerCase();

/** "1.250,5" and "1250.5" are the same weight. */
function parseWeight(text: string) {
  const isBrazilian = text.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(text);
  return Number(isBrazilian ? text.replaceAll('.', '').replace(',', '.') : text || NaN);
}

function readItem(row: Row, products: Product[]) {
  const product = products.find(({ sku }) => normalize(sku) === normalize(row.sku));
  if (!product) throw new Error(`SKU ${row.sku || 'vazio'} não existe`);
  const chosen = product.packages.find(({ name }) => normalize(name) === normalize(row.embalagem));
  if (!chosen) throw new Error(`${product.sku} não tem a embalagem ${row.embalagem || 'vazia'}`);
  const { quantity, error } = countPackages(parseWeight(row.peso), chosen.weight);
  if (error || !quantity) throw new Error(`${chosen.name}: ${error ?? 'informe um peso maior que zero'}`);
  return { productId: product.id, packageId: chosen.id, quantity };
}

function readOrder(rows: Row[], products: Product[]): OrderDraft {
  const [first] = rows;
  if (!/^\d+$/.test(first.pedido)) throw new Error('O número do pedido deve ter só números');
  if (!first.cliente || !first.endereco) throw new Error('Cliente e endereço são obrigatórios');
  if (!TIME.test(first.inicio) || !TIME.test(first.fim) || parseTime(first.inicio) >= parseTime(first.fim))
    throw new Error('Janela inválida. Use 08:00 e 18:00');
  if (rows.some((row) => row.endereco !== first.endereco || row.bairro !== first.bairro))
    throw new Error('As linhas do mesmo pedido têm endereços diferentes');

  const items = rows.map((row) => readItem(row, products));
  if (new Set(items.map(({ productId, packageId }) => `${productId}/${packageId}`)).size < items.length)
    throw new Error('A mesma embalagem aparece em mais de uma linha');
  return {
    orderNumber: first.pedido,
    customer: first.cliente,
    zipCode: first.cep,
    address: first.endereco,
    district: first.bairro,
    windowStart: parseTime(first.inicio),
    windowEnd: parseTime(first.fim),
    items,
  };
}

/**
 * Reads one package per line, separated by ";". Lines with the same number are one order.
 * An order with any invalid line is refused whole, and the others go on.
 */
export function readOrders(text: string, products: Product[]): { drafts: OrderDraft[]; problems: ImportProblem[] } {
  const [header = '', ...lines] = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((line) => line.trim());
  if (normalize(header) !== IMPORT_HEADER)
    return { drafts: [], problems: [{ order: 'Arquivo', message: `A primeira linha deve ser ${IMPORT_HEADER}` }] };

  const rowsByOrder = new Map<string, Row[]>();
  lines.forEach((line) => {
    const cells = line.split(';').map((cell) => cell.trim());
    const row = Object.fromEntries(COLUMNS.map((column, index) => [column, cells[index] ?? ''])) as Row;
    rowsByOrder.set(row.pedido, [...(rowsByOrder.get(row.pedido) ?? []), row]);
  });

  const drafts: OrderDraft[] = [];
  const problems: ImportProblem[] = [];
  rowsByOrder.forEach((rows, number) => {
    try {
      drafts.push(readOrder(rows, products));
    } catch (error) {
      problems.push({ order: number || 'Sem número', message: (error as Error).message });
    }
  });
  return { drafts, problems };
}
