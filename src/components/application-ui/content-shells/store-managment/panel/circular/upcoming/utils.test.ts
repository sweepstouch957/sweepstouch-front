/** Textos de «Próximo» y estado de las listas: lo que se lee en cada ficha y cada fila. */
import type { StoreProduct, UpcomingGroup } from '@/services/circular';
import { listStatus } from '../lists/constants';
import { originPhrase, saleTitle, upcomingKind } from './utils';

const product = (p: Partial<StoreProduct>) => ({ _id: 'p1', name: 'Arroz', ...p }) as StoreProduct;
const origin = (c: Partial<NonNullable<UpcomingGroup['circular']>>) =>
  c as UpcomingGroup['circular'];

describe('producto que espera fecha', () => {
  const pending = (price: string, extra = {}) => ({ from: '2026-12-24', price, ...extra });

  it('nuevo', () => {
    expect(upcomingKind(product({ pending: pending('$1.29', { isNew: true }) }))).toBe('new');
  });

  it('cambia de precio', () => {
    expect(upcomingKind(product({ price: '$10.99', pending: pending('$9.99') }))).toBe('price');
    expect(upcomingKind(product({ price: '$4.99/ea', pending: pending('$4.99/lb') }))).toBe('price');
  });

  it('mismo precio: ya está en la lista', () => {
    expect(upcomingKind(product({ price: '4/$5', pending: pending('4/$5') }))).toBe('same');
  });

  it('sólo cambia la unidad escrita ("$4.99" → "$4.99/lb"): no es cambio de precio', () => {
    expect(upcomingKind(product({ price: '$4.99', pending: pending('$4.99/lb') }))).toBe('same');
    expect(upcomingKind(product({ price: '$4.99 / LB', pending: pending('$4.99/lb') }))).toBe('same');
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
