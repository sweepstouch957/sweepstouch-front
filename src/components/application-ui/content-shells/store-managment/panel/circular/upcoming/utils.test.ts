/** Textos de «Próximo» y estado de las listas: lo que se lee en cada ficha y cada fila. */
import type { StoreProduct, UpcomingGroup } from '@/services/circular';
import { listStatus } from '../lists/constants';
import { originPhrase, saleTitle, upcomingKind, upcomingLine } from './utils';

const product = (p: Partial<StoreProduct>) => ({ _id: 'p1', name: 'Arroz', ...p }) as StoreProduct;
const origin = (c: Partial<NonNullable<UpcomingGroup['circular']>>) =>
  c as UpcomingGroup['circular'];

describe('producto que espera fecha', () => {
  it('nuevo: tamaño, precio y regular', () => {
    const p = product({
      size: 'LB',
      pending: { from: '2026-12-24', isNew: true, price: '$1.29', originalPrice: '$1.99' },
    });
    expect(upcomingKind(p)).toBe('new');
    expect(upcomingLine(p)).toBe('LB · $1.29 · regular $1.99');
  });

  it('cambia de precio: muestra el de antes', () => {
    const p = product({
      size: '20 LB',
      price: '$10.99',
      pending: { from: '2026-12-24', price: '$9.99' },
    });
    expect(upcomingKind(p)).toBe('price');
    expect(upcomingLine(p)).toBe('20 LB · $9.99, antes $10.99');
  });

  it('mismo precio: ya está en la lista', () => {
    const p = product({ unit: 'Unidad', price: '4/$5', pending: { from: '2026-12-24', price: '4/$5' } });
    expect(upcomingKind(p)).toBe('same');
    expect(upcomingLine(p)).toBe('Unidad · 4/$5');
  });

  it('sin precio ni tamaño no queda en blanco', () => {
    expect(upcomingLine(product({ pending: { from: '2026-12-24', isNew: true } }))).toBe(
      'Sin precio'
    );
  });
});

describe('cabecera del día de salida', () => {
  it('dice de dónde vienen los productos', () => {
    expect(originPhrase(origin({ fromCampaign: true, title: 'Campaña: Ofertas de la semana' }))).toBe(
      'del flyer de la campaña «Ofertas de la semana»'
    );
    expect(originPhrase(origin({ fromCampaign: false, title: 'Circular' }))).toBe('del circular');
    expect(originPhrase(null)).toBe('');
  });

  it('el título lleva el día sin coma', () => {
    expect(saleTitle('2030-12-24')).toMatch(/^Sale en \d+ días · martes 24 de diciembre$/);
  });
});

describe('estado de una lista', () => {
  const now = Date.parse('2026-12-23T12:00:00Z');

  it('validada gana a cualquier fecha', () => {
    expect(listStatus({ status: 'validated', expiresAt: '2026-12-01T00:00:00Z' }, now).label).toBe(
      'Validada'
    );
  });

  it('sin validar y con la fecha pasada está vencida', () => {
    expect(listStatus({ status: 'pending', expiresAt: '2026-12-22T00:00:00Z' }, now).label).toBe(
      'Vencida'
    );
  });

  it('sin validar y con tiempo está por validar', () => {
    expect(listStatus({ status: 'pending', expiresAt: '2026-12-24T00:00:00Z' }, now)).toEqual({
      label: 'Por validar',
      tone: 'warning',
    });
  });
});
