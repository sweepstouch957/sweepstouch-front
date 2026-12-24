import type { Store } from '@/services/store.service';
import { audienceRole } from './audience';
import { findClosestStore } from './geo';
import { countActiveFilters, filterStores, NO_FILTERS, summarizeStores } from './stores-map.domain';

const store = (partial: Partial<Store>) =>
  ({ active: true, customerCount: 0, ...partial }) as Store;

const STORES = [
  store({
    name: 'Súper Azul',
    customerCount: 800,
    location: { type: 'Point', coordinates: [-74, 40.7] },
  }),
  store({ name: 'La Rosa', customerCount: 6000, active: false }),
  store({
    name: 'Mercado Sol',
    customerCount: 12000,
    location: { type: 'Point', coordinates: [-73, 41] },
  }),
];

const names = (stores: Store[]) => stores.map((s) => s.name);

describe('filtros del mapa de tiendas', () => {
  it('sin filtros deja todas', () => {
    expect(filterStores(STORES, NO_FILTERS)).toHaveLength(3);
    expect(countActiveFilters(NO_FILTERS)).toBe(0);
  });

  it('busca por nombre sin importar acentos ni mayúsculas', () => {
    expect(names(filterStores(STORES, { ...NO_FILTERS, search: 'super' }))).toEqual(['Súper Azul']);
  });

  it('filtra por estado y por rango de clientes (los extremos entran)', () => {
    expect(names(filterStores(STORES, { ...NO_FILTERS, status: 'inactive' }))).toEqual(['La Rosa']);
    expect(names(filterStores(STORES, { ...NO_FILTERS, status: 'active' }))).toEqual([
      'Súper Azul',
      'Mercado Sol',
    ]);
    const range = { ...NO_FILTERS, minCustomers: '800', maxCustomers: '6000' };
    expect(names(filterStores(STORES, range))).toEqual(['Súper Azul', 'La Rosa']);
    expect(countActiveFilters(range)).toBe(2);
  });

  it('resume lo que se ve', () => {
    expect(summarizeStores(STORES)).toEqual({
      stores: 3,
      active: 2,
      customers: 18800,
      withoutLocation: 1,
    });
  });
});

describe('color y cercanía', () => {
  it('el color cambia en 1,000, 5,000 y 10,000 clientes', () => {
    expect([0, 999, 1000, 4999, 5000, 9999, 10000].map(audienceRole)).toEqual([
      'error',
      'error',
      'warning',
      'warning',
      'primary',
      'primary',
      'success',
    ]);
  });

  it('encuentra la tienda más cercana y salta las que no tienen ubicación', () => {
    const closest = findClosestStore([-74.01, 40.71], STORES);
    expect(closest?.store.name).toBe('Súper Azul');
    expect(closest?.distanceMiles).toBeGreaterThan(0);
    expect(closest?.distanceMiles).toBeLessThan(2);
    expect(findClosestStore([-74, 40], [STORES[1]])).toBeNull();
  });
});
