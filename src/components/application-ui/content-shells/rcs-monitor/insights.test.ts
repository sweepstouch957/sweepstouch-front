import { categoryLabel, formatPeriodLabel, storeNameFromSlug } from './format';
import {
  clickedNotBought,
  desiredNotBought,
  filterProducts,
  funnelSteps,
  rankProducts,
  scansByWeekday,
  searchCustomers,
  staleOrders,
  totalsByCategory,
} from './insights';
import { rangeForPeriod } from './period';

const product = (name: string, extra: Record<string, unknown> = {}) =>
  ({ product: name, category: 'meat', price: '$1', uniqueCustomers: 1, ...extra }) as any;

describe('productos', () => {
  it('une el resumen con lo de cada campaña: suma unidades y deja el mayor número de clientes', () => {
    const ranked = rankProducts(
      [
        product('Pollo', { timesPurchased: 3, uniqueCustomers: 2 }),
        product('Arroz', { timesPurchased: 9 }),
      ],
      [product('Pollo', { quantity: 4, uniqueCustomers: 5, matched: true })],
      'timesPurchased'
    );

    expect(ranked.map((p) => [p.product, p.quantity])).toEqual([
      ['Arroz', 9],
      ['Pollo', 7],
    ]);
    expect(ranked[1]).toMatchObject({ uniqueCustomers: 5, matched: true });
  });

  it('agrupa por categoría sin importar mayúsculas y filtra por texto o categoría', () => {
    const list = rankProducts(
      [
        product('Pollo', { timesPurchased: 2, category: 'Meat' }),
        product('Res', { timesPurchased: 5, category: 'meat' }),
        product('Leche', { timesPurchased: 1, category: 'dairy' }),
      ],
      [],
      'timesPurchased'
    );

    expect(totalsByCategory(list)).toEqual([
      { category: 'meat', quantity: 7, products: 2 },
      { category: 'dairy', quantity: 1, products: 1 },
    ]);
    expect(filterProducts(list, 'léche', null).map((p) => p.product)).toEqual(['Leche']);
    expect(filterProducts(list, '', 'meat').map((p) => p.product)).toEqual(['Res', 'Pollo']);
  });

  it('lo que estaba en listas y nadie compró', () => {
    const wished = desiredNotBought({
      purchased: [product('Pollo')],
      selected: [product('Pollo'), product('Queso')],
    });
    expect(wished.map((p) => p.product)).toEqual(['Queso']);
    expect(desiredNotBought(undefined)).toEqual([]);
  });
});

describe('clientes', () => {
  const customers = [
    {
      customerId: 'aaaaaaaa1',
      customerName: 'José Peña',
      customerPhone: '5551112222',
      confirmedPurchases: 0,
    },
    {
      customerId: 'bbbbbbbb2',
      customerName: 'Ana',
      customerPhone: '5553334444',
      confirmedPurchases: 2,
    },
  ] as any[];

  it('quién abrió su enlace y no compró', () => {
    const links = [
      { url: 'https://x.com/rcs/aaaaaaaa1?store=s', hits: 2 },
      { url: 'https://x.com/rcs/bbbbbbbb2?store=s', hits: 1 },
      { url: 'https://x.com/rcs/cccccccc3?store=s', hits: 4 },
      { url: 'https://x.com/rcs/dddddddd4?store=s', hits: 0 },
    ] as any[];

    expect(clickedNotBought(links, customers)).toEqual([
      { id: 'aaaaaaaa1', name: 'José Peña' },
      { id: 'cccccccc3', name: undefined },
    ]);
  });

  it('busca por nombre sin acentos o por teléfono', () => {
    expect(searchCustomers(customers, 'pena').map((c) => c.customerName)).toEqual(['José Peña']);
    expect(searchCustomers(customers, '333').map((c) => c.customerName)).toEqual(['Ana']);
    expect(searchCustomers(customers, '')).toHaveLength(2);
  });
});

describe('tienda', () => {
  it('cada paso del embudo se compara con el anterior', () => {
    expect(
      funnelSteps([
        { label: 'Enviados', value: 200 },
        { label: 'Entregados', value: 150 },
        { label: 'Clics', value: 0 },
        { label: 'Pedidos', value: 0 },
      ]).map((s) => s.ofPrevious)
    ).toEqual([null, 75, 0, null]);
  });

  it('pedidos pagados hace más de 10 minutos que nadie prepara', () => {
    const now = new Date('2026-12-24T12:00:00Z').getTime();
    const order = (id: string, minutesAgo: number, extra = {}) => ({
      _id: id,
      orderNumber: id,
      subtotalCents: 1000,
      refundTotalCents: 250,
      createdAt: new Date(now - 90 * 60_000).toISOString(),
      paidAt: new Date(now - minutesAgo * 60_000).toISOString(),
      ...extra,
    });

    const late = staleOrders(
      [order('A', 5), order('B', 25), order('C', 0, { paidAt: undefined })] as any,
      now
    );

    expect(late.map((l) => [l.order._id, l.minutes, l.paid])).toEqual([
      ['B', 25, 750],
      ['C', 90, 750],
    ]);
  });
});

describe('fechas y textos', () => {
  it('suma los códigos escaneados por día de la semana', () => {
    const totals = scansByWeekday([
      { date: '2026-12-21T12:00:00', scans: 3 },
      { date: '2026-12-28T12:00:00', scans: 2 },
      { date: 'no es fecha', scans: 9 },
    ] as any);
    // 21 y 28 de diciembre de 2026 son lunes.
    expect(totals).toEqual([0, 5, 0, 0, 0, 0, 0]);
  });

  it('rotula el eje según cómo agrupa el servidor', () => {
    expect(formatPeriodLabel('2026-03-12')).toMatch(/^12 mar/);
    expect(formatPeriodLabel('2026-03')).toMatch(/mar.*2026/);
    expect(formatPeriodLabel('2026-W07')).toBe('Semana 7');
  });

  it('nombres legibles para tienda y categoría', () => {
    expect(storeNameFromSlug('super-fresh-nj')).toBe('Super Fresh Nj');
    expect(storeNameFromSlug('')).toBe('Tienda sin nombre');
    expect(categoryLabel('PRODUCE')).toBe('Frutas y verduras');
    expect(categoryLabel(undefined)).toBe('Otros');
    expect(categoryLabel('mascotas')).toBe('Mascotas');
  });

  it('el período: «Todo» y «Elegir fechas» arrancan sin fechas; los demás cuentan hacia atrás', () => {
    const now = new Date('2026-12-24T12:00:00.000Z');
    expect(rangeForPeriod('all', now)).toEqual({});
    expect(rangeForPeriod('custom', now)).toEqual({});
    expect(rangeForPeriod('7d', now)).toEqual({
      from: '2026-12-17T12:00:00.000Z',
      to: '2026-12-24T12:00:00.000Z',
    });
  });
});
