import { describe, expect, it } from 'vitest';
import { countPackages, describePackages } from './packages';
import type { OrderItem } from './types';

describe('countPackages', () => {
  it('turns a weight into whole packages', () => {
    expect(countPackages(5000, 1000)).toEqual({ quantity: 5, error: null });
    expect(countPackages(0, 25)).toEqual({ quantity: 0, error: null });
  });

  it('suggests the nearest weights when the package does not close', () => {
    expect(countPackages(4500, 1000).error).toContain('4.000 ou 5.000 kg');
    expect(countPackages(10, 25).error).toContain('Use 25 kg');
  });

  it('accepts weights that are not exact in binary', () => {
    expect(countPackages(0.3, 0.1)).toEqual({ quantity: 3, error: null });
  });

  it('rejects negative or missing weights', () => {
    expect(countPackages(-25, 25).error).not.toBeNull();
    expect(countPackages(NaN, 25).error).not.toBeNull();
  });
});

it('adds up the same package of different products', () => {
  const items = [
    { packageName: 'Saco 25 kg', quantity: 4 },
    { packageName: 'Bag 500 kg', quantity: 1 },
    { packageName: 'Saco 25 kg', quantity: 2 },
  ] as OrderItem[];
  expect(describePackages(items)).toBe('6 × Saco 25 kg, 1 × Bag 500 kg');
});
