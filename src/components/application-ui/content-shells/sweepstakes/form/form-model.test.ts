import { DEFAULT_MESSAGE, EMPTY_FORM, formSchema, toFormValues, toPayload } from './form-model';

const valid = {
  ...EMPTY_FORM,
  name: 'TV',
  startDate: '2027-01-01T12:00:00.000Z',
  endDate: '2027-01-31T12:00:00.000Z',
  prizeIds: ['p1'],
};
const missing = (values: any) => {
  const r = formSchema.safeParse(values);
  return 'error' in r ? r.error.issues.map((i) => i.path[0]) : [];
};

describe('validación del sorteo', () => {
  it('vacío: dice todo lo que falta de una vez', () => {
    expect(missing(EMPTY_FORM)).toEqual(['name', 'startDate', 'endDate', 'prizeIds']);
  });
  it('no deja terminar antes de empezar ni mandar un mensaje sin tienda y código', () => {
    expect(missing({ ...valid, endDate: '2026-12-01T00:00:00.000Z' })).toEqual(['endDate']);
    expect(missing({ ...valid, participationMessage: 'Gracias' })).toEqual(['participationMessage']);
    expect(missing({ ...valid, winnersCount: '' })).toEqual(['winnersCount']);
  });
  it('en un evento el mensaje no es obligatorio; el de directores tampoco pide premio', () => {
    expect(missing({ ...valid, optinType: 'nsa', participationMessage: '' })).toEqual([]);
    expect(missing({ ...valid, optinType: 'event', prizeIds: [] })).toEqual(['prizeIds']);
    expect(missing({ ...valid, optinType: 'ceo', prizeIds: [], participationMessage: '' })).toEqual([]);
  });
});

describe('ida y vuelta con el servidor', () => {
  it('sin espera propia manda null, y 0 se respeta', () => {
    expect(toPayload(valid, 'u').reentryMinutes).toBeNull();
    expect(toPayload({ ...valid, reentryMinutes: 0 }, 'u').reentryMinutes).toBe(0);
  });
  it('al editar conserva ganadores, tipo y ticket; el de promociones no imprime si no está guardado', () => {
    const saved: any = { id: '1', name: 'TV', winnersCount: 5, optinType: 'generic', prize: [{ _id: 'p1' }, 'p2'], participationMessage: DEFAULT_MESSAGE };
    expect(toFormValues(saved)).toMatchObject({ winnersCount: 5, optinType: 'generic', printTicket: false, prizeIds: ['p1', 'p2'] });
    expect(toFormValues({ ...saved, printTicket: true }).printTicket).toBe(true);
  });
});
