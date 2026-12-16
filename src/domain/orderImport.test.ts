import { expect, it } from 'vitest';
import { PRODUCTS } from '../services/mock/data';
import { IMPORT_EXAMPLE, IMPORT_HEADER, readOrders } from './orderImport';

const read = (...lines: string[]) => readOrders([IMPORT_HEADER, ...lines].join('\r\n'), PRODUCTS);
const line = (order: string, name: string, weight: string, address = 'R. Um, 1') =>
  `${order};Agro;;${address};Batel;08:00;18:00;BRA-MARANDU;${name};${weight}`;

it('joins the lines of the same order', () => {
  const { drafts, problems } = readOrders(IMPORT_EXAMPLE, PRODUCTS);
  expect(problems).toEqual([]);
  expect(drafts.map(({ orderNumber, items }) => [orderNumber, items.map(({ quantity }) => quantity)])).toEqual([
    ['50001', [2, 10]],
    ['50002', [30]],
  ]);
});

it('refuses the whole order when one line is wrong, and keeps the others', () => {
  const { drafts, problems } = read(
    line('1', 'Saco 25 kg', '50'),
    line('1', 'Bag 1.000 kg', '1500'),
    line('2', 'Saco 25 kg', '25'),
  );
  expect(drafts.map(({ orderNumber }) => orderNumber)).toEqual(['2']);
  expect(problems).toHaveLength(1);
  expect(problems[0].message).toContain('1.000 ou 2.000 kg');
});

it('reads weights written the Brazilian way', () => {
  expect(read(line('1', 'Bag 1.000 kg', '2.000')).drafts[0].items[0].quantity).toBe(2);
  expect(read(line('1', 'Saco 25 kg', '50,0')).drafts[0].items[0].quantity).toBe(2);
});

it.each([
  ['unknown package', line('1', 'Caixa', '25'), 'não tem a embalagem'],
  ['missing weight', line('1', 'Saco 25 kg', ''), 'peso válido'],
  ['zero weight', line('1', 'Saco 25 kg', '0'), 'maior que zero'],
  ['letters in the number', line('A1', 'Saco 25 kg', '25'), 'só números'],
])('explains %s', (_, text, message) => {
  expect(read(text).problems[0].message).toContain(message);
});

it('refuses different addresses in the same order', () => {
  const { problems } = read(line('1', 'Saco 25 kg', '25'), line('1', 'Bag 500 kg', '500', 'R. Dois, 2'));
  expect(problems[0].message).toContain('endereços diferentes');
});

it('asks for the right header', () => {
  expect(readOrders('a;b\n1;2', PRODUCTS).problems[0].order).toBe('Arquivo');
});
