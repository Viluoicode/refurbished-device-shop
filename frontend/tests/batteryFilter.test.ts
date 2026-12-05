import { describe, expect, it } from 'vitest';
import { filterByMinBattery } from '../src/filters';
import type { Product } from '../src/api';

const p = (id: string, battery: number | null): Product => ({
  id,
  name: id,
  category: 'laptop',
  grade: 'A',
  battery,
  price: 1_000_000,
  stock: 1,
  image: null,
  description: '',
});

const products = [
  p('a', 95),
  p('b', 82),
  p('c', 71),
  p('d', 55),
  p('e', null), // accessory
];

describe('min battery filter', () => {
  it('no minimum keeps everything, accessories included', () => {
    expect(filterByMinBattery(products, null)).toHaveLength(5);
  });

  it('>= 70 hides accessories and low-battery devices', () => {
    expect(filterByMinBattery(products, 70).map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });

  it('>= 80 keeps only strong batteries', () => {
    expect(filterByMinBattery(products, 80).map((x) => x.id)).toEqual(['a', 'b']);
  });

  it('>= 90 keeps only the best', () => {
    expect(filterByMinBattery(products, 90).map((x) => x.id)).toEqual(['a']);
  });

  it('accessories never pass a minimum', () => {
    expect(filterByMinBattery([p('acc', null)], 70)).toEqual([]);
  });
});
