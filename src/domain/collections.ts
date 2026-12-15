export const sumBy = <T>(items: T[], getValue: (item: T) => number) =>
  items.reduce((total, item) => total + getValue(item), 0);

export const indexById = <T extends { id: string }>(items: T[]): Record<string, T> =>
  Object.fromEntries(items.map((item) => [item.id, item]));

export function insertAt<T>(list: T[], position: number, item: T) {
  return [...list.slice(0, position), item, ...list.slice(position)];
}

export function moveItem<T>(list: T[], from: number, to: number) {
  const rest = list.filter((_, index) => index !== from);
  return insertAt(rest, to, list[from]);
}

export const matchesSearch = (fields: string[], search: string) =>
  fields.join(' ').toLowerCase().includes(search.trim().toLowerCase());

export type Sorting<T> = { field: keyof T; ascending: boolean };

function compare(a: unknown, b: unknown) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), 'pt-BR');
}

export function sortItems<T>(items: T[], { field, ascending }: Sorting<T>) {
  const direction = ascending ? 1 : -1;
  return items.toSorted((a, b) => compare(a[field], b[field]) * direction);
}
