import { sumBy } from './collections';
import { formatNumber } from './format';
import type { OrderItem, Package, Product } from './types';

type Measures = Pick<Package, 'length' | 'width' | 'height'>;

export const getVolume = ({ length, width, height }: Measures) => length * width * height;

export const measureItems = (items: OrderItem[]) => ({
  volume: sumBy(items, (item) => item.packageVolume * item.quantity),
  weight: sumBy(items, (item) => item.packageWeight * item.quantity),
});

/** Copies the package data, so a later change in the product does not change old orders. */
export const createItem = (id: string, product: Product, chosen: Package, quantity: number): OrderItem => ({
  id,
  productId: product.id,
  packageId: chosen.id,
  productName: product.name,
  packageName: chosen.name,
  packageWeight: chosen.weight,
  packageVolume: getVolume(chosen),
  quantity,
});

/** Such as "2 × Bag 500 kg, 5 × Saco 25 kg". Items of different products with the same package are added up. */
export function describePackages(items: OrderItem[]) {
  const quantities = new Map<string, number>();
  items.forEach(({ packageName, quantity }) =>
    quantities.set(packageName, (quantities.get(packageName) ?? 0) + quantity),
  );
  return [...quantities].map(([name, quantity]) => `${quantity} × ${name}`).join(', ');
}

const DIVISION_TOLERANCE = 1e-9;

export type PackageCount = { quantity: number; error: string | null };

/** The weight must close whole packages. If it does not, the error suggests the nearest weights that do. */
export function countPackages(totalWeight: number, packageWeight: number): PackageCount {
  if (!(totalWeight >= 0)) return { quantity: 0, error: 'Informe um peso válido' };
  const ratio = totalWeight / packageWeight;
  const nearest = Math.round(ratio);
  if (Math.abs(ratio - nearest) < DIVISION_TOLERANCE) return { quantity: nearest, error: null };

  const lower = Math.floor(ratio) * packageWeight;
  const options = [lower, lower + packageWeight].filter((weight) => weight > 0);
  const text = options.map((weight) => formatNumber(weight, Number.isInteger(weight) ? 0 : 1)).join(' ou ');
  return { quantity: 0, error: `Não fecha embalagens inteiras. Use ${text} kg` };
}
