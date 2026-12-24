import { NO_RECIPIENTS_ERROR, recipientsProblem } from './form/campaignPayload';
import { quickTitle, replaceDates } from './quick/quick-campaign-domain';

const num = (phoneNumber: string) => ({ phoneNumber });

describe('"Sólo algunos números" nunca cae a toda la base', () => {
  it('sin números no se puede enviar', () => {
    expect(recipientsProblem('some', [])).toBe(NO_RECIPIENTS_ERROR);
  });
  it('un número corto se marca incompleto', () => {
    expect(recipientsProblem('some', ['20155'])).toMatch(/incompleto/);
  });
  it('un número escrito sin Enter frena el envío', () => {
    expect(recipientsProblem('some', [], '201555014')).toMatch(/Enter/);
  });
  it('con un número completo, ok', () => {
    expect(recipientsProblem('some', [num('2015550142')])).toBeNull();
  });
  it('"Toda la base" no pide números', () => {
    expect(recipientsProblem('all', [])).toBeNull();
  });
});

describe('Campaña rápida', () => {
  const start = new Date(2026, 11, 28);
  const end = new Date(2027, 0, 3);

  it('cambia fechas aunque el rango tenga espacios', () => {
    expect(replaceDates('Ofertas 12/21 - 12/27', start, end, null)).toBe('Ofertas 12/28 \u2013 1/3');
  });
  it('no acumula "(Quick)"', () => {
    expect(quickTitle('Semana (Quick) (Quick)', start, end)).toBe('Semana (Quick)');
  });
});
