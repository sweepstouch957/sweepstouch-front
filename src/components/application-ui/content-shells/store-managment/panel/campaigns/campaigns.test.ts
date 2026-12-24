import { NO_RECIPIENTS_ERROR, recipientsProblem } from './form/campaignPayload';
import { newCampaignOptions } from './new-campaign-options';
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

describe('¿Qué quieres mandar?', () => {
  it('las tres opciones del diseño, y "Repetir la última" nombra la campaña que copia', () => {
    const options = newCampaignOptions({ title: ' Ofertas de la semana ' });
    expect(options.map((o) => o.title)).toEqual([
      'Texto o imagen',
      'Tarjetas con botones',
      'Repetir la última',
    ]);
    expect(options[2].hint).toBe(
      'Mismo texto e imagen de «Ofertas de la semana». Sólo cambias fechas y arte.'
    );
  });
  it('sin título, o mientras carga, habla de "la última campaña"', () => {
    expect(newCampaignOptions(undefined)[2].hint).toMatch(/de la última campaña\./);
    expect(newCampaignOptions(undefined)[2].disabled).toBe(false);
  });
  it('una tienda sin campañas no tiene nada que repetir', () => {
    const quick = newCampaignOptions(null)[2];
    expect(quick.disabled).toBe(true);
    expect(quick.hint).toBe('Todavía no hay campañas para repetir.');
  });
});
