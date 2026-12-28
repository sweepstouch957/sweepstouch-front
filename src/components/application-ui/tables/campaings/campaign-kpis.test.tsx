import { STORE_GROUPS } from '@/components/application-ui/content-shells/store-managment/sections';
import type { FilterStatsResponse } from '@/services/campaing.service';
import { useScreenHelp } from '@/slices/screen-help';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import {
  GUIDE_CONTEXT_MAX,
  guideText,
  SECTION_GUIDES,
} from '../../content-shells/store-managment/section-guides';
import { nySale } from './campaign-constants';
import { buildCampaignKpis, buildStoreMonthKpis, currentMonthRange } from './campaign-kpis';
import { CampaignKpis } from './CampaignKpis';
import { rowNumbers, typeLabel } from './StoreCampaignsTable';
import { statusTabs } from './StoreCampaignsToolbar';

const stats: FilterStatsResponse = {
  ok: true,
  total: 4,
  byStatus: { completed: 3, scheduled: 1 },
  byType: {},
  byPlatform: {},
  messages: {
    totalSent: 10000,
    totalQueued: 0,
    totalNotSent: 0,
    totalErrors: 800,
    totalAudience: 10000,
    avgDeliveryRate: 91.4,
    totalCost: 123.5,
    totalDelivered: 9000,
    totalSmsSent: 2500,
    totalMmsSent: 7000,
  },
};

const byId = (s: FilterStatsResponse) =>
  Object.fromEntries(buildCampaignKpis(s, 'store').map((k) => [k.id, k]));

describe('números del resumen de campañas', () => {
  it('enviados, llegaron, fallaron, texto e imagen salen de las estadísticas', () => {
    const k = byId(stats);
    expect(k.sent.value).toBe('10,000');
    expect(k.sent.hint).toBe('4 campañas');
    expect(k.delivered.value).toBe('9,000');
    expect(k.failed.value).toBe('800');
    expect(k.failed.tone).toBe('error');
    expect(k.sms.value).toBe('2,500');
    expect(k.mms.value).toBe('7,000');
    // Sin centavos: en un total de miles estorban.
    expect(k.cost.value).toBe('$124');
    expect(k.campaigns.hint).toBe('3 terminadas · 1 programadas');
  });

  it('lo que no es texto ni imagen aparece como RCS y otros; si no hay, no aparece', () => {
    expect(byId(stats).other.value).toBe('500');
    const onlyTwo = { ...stats, messages: { ...stats.messages, totalSmsSent: 3000 } };
    expect(byId(onlyTwo).other).toBeUndefined();
  });

  it('la entrega sale de los totales (llegaron ÷ enviados), no del promedio guardado', () => {
    expect(byId(stats).rate.value).toBe('90%');
    expect(byId(stats).rate.hint).toBe('llegan bien');
    const low = { ...stats, messages: { ...stats.messages, totalDelivered: 7000 } };
    expect(byId(low).rate.tone).toBe('warning');
    expect(byId(low).rate.hint).toBe('baja: limpiar la lista');
  });

  it('sin envíos no divide entre cero ni asusta', () => {
    const empty = {
      ...stats,
      total: 0,
      messages: { ...stats.messages, totalSent: 0, totalDelivered: 0, totalSmsSent: 0, totalMmsSent: 0 },
    };
    expect(byId(empty).rate.value).toBe('—');
    expect(byId(empty).rate.tone).toBe('success');
    expect(byId(empty).rate.hint).toBe('todavía no hay envíos');
    expect(byId(empty).sms.hint).toBe('sin envíos');
  });
});

describe('los cuatro números del mes (panel de una tienda)', () => {
  const sentThisMonth: FilterStatsResponse = {
    ...stats,
    total: 2,
    byStatus: { completed: 2 },
    messages: { ...stats.messages, totalAudience: 102779, totalDelivered: 94557, totalCost: 3983.18 },
  };
  const monthById = (s: FilterStatsResponse, scheduled: number) =>
    Object.fromEntries(buildStoreMonthKpis(s, scheduled).map((k) => [k.id, k]));

  it('enviadas, personas alcanzadas, entrega media y costo del mes', () => {
    const k = monthById(sentThisMonth, 2);
    expect(buildStoreMonthKpis(sentThisMonth, 2).map((x) => x.label)).toEqual([
      'Enviadas este mes',
      'Personas alcanzadas',
      'Entrega media',
      'Costo del mes',
    ]);
    expect(k.monthSent.value).toBe('2');
    expect(k.monthSent.hint).toBe('2 más programadas');
    expect(k.monthReached.value).toBe('102,779');
    expect(k.monthRate.value).toBe('92%');
    expect(k.monthCost.value).toBe('$3,983.18');
  });

  it('una sola programada va en singular; ninguna, sin renglón; sin envíos, sin porcentaje', () => {
    expect(monthById(sentThisMonth, 1).monthSent.hint).toBe('1 más programada');
    const none = { ...sentThisMonth, total: 0, messages: { ...stats.messages, totalAudience: 0, totalDelivered: 0, totalCost: 0 } };
    const k = monthById(none, 0);
    expect(k.monthSent.hint).toBe('');
    expect(k.monthRate.value).toBe('—');
    expect(k.monthCost.value).toBe('$0.00');
  });

  it('el mes en curso va del día 1 al último, en hora de Nueva York', () => {
    // 1 mar 2026 03:00 UTC todavía es 28 feb en Nueva York.
    expect(currentMonthRange(new Date('2026-03-01T03:00:00Z'))).toEqual({
      startDate: '2026-02-01',
      endDate: '2026-02-28',
    });
    expect(currentMonthRange(new Date('2026-12-23T15:00:00Z'))).toEqual({
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });
  });
});

describe('listado dentro de una tienda', () => {
  it('pestañas del diseño con su número; En curso y Canceladas sólo si hay', () => {
    expect(statusTabs({ scheduled: 2, completed: 14, all: 16 }, 'scheduled').map((t) => t.label)).toEqual([
      'Programadas 2',
      'Enviadas 14',
      'Borradores 0',
      'Todas',
    ]);
    expect(statusTabs({ cancelled: 1, all: 1 }, 'all').map((t) => t.value)).toEqual([
      'scheduled',
      'completed',
      'draft',
      'cancelled',
      'all',
    ]);
    // Sin conteos todavía: las etiquetas solas, sin número inventado.
    expect(statusTabs(undefined, 'all').map((t) => t.label)).toEqual([
      'Programadas',
      'Enviadas',
      'Borradores',
      'Todas',
    ]);
  });

  it('"Sale" va en español y en hora de Nueva York; el año sólo si no es el actual', () => {
    const now = new Date('2026-12-23T15:00:00Z');
    expect(nySale('2026-12-24T15:00:00Z', now)).toEqual({ day: 'Jue 24 dic', time: '10:00 am' });
    expect(nySale('2025-12-17T22:00:00Z', now)?.day).toBe('Mié 17 dic 2025');
    expect(nySale(null, now)).toBeNull();
  });

  it('tipo y cifras de la fila: lo que aún no existe va con raya', () => {
    const base = { _id: '1', title: 'Ofertas', type: 'MMS', audience: 51498, sent: 0, cost: 3012.63 } as any;
    expect(typeLabel(base)).toBe('MMS');
    expect(typeLabel({ ...base, type: 'MIXED', image: 'x.jpg' })).toBe('MMS + RCS');
    expect(typeLabel({ ...base, channel: 'rcs' })).toBe('RCS');

    expect(rowNumbers({ ...base, status: 'scheduled' })).toEqual({
      audience: '51,498',
      rate: '—',
      cost: '$3,012.63',
      costHint: 'Estimado',
    });
    expect(rowNumbers({ ...base, status: 'completed', sent: 46863 })).toEqual({
      audience: '51,498',
      rate: '91%',
      cost: '$3,012.63',
      costHint: '',
    });
    expect(rowNumbers({ ...base, status: 'draft', audience: 0, cost: 0 })).toEqual({
      audience: '—',
      rate: '—',
      cost: '—',
      costHint: '',
    });
  });
});

describe('CampaignKpis', () => {
  beforeEach(() => {
    localStorage.clear();
    useScreenHelp.setState({ botReady: false, question: null });
  });

  it('una fila con lo principal; el resto aparece sólo con "Ver más números"', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <CampaignKpis
        stats={stats}
        loading={false}
        scope="network"
      />
    );
    expect(screen.getByText('Enviados')).toBeInTheDocument();
    expect(screen.getByText('Imagen · MMS')).toBeInTheDocument();
    expect(screen.queryByText('Sí llegaron')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ver más números' }));
    expect(screen.getByText('Sí llegaron')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ocultar números' })).toBeInTheDocument();
  });

  it('en una tienda la fila es la del mes y los totales del filtro quedan en "Ver más números"', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <CampaignKpis
        stats={stats}
        loading={false}
        scope="store"
        month={{ sent: { ...stats, total: 2 }, scheduled: 1, loading: false }}
      />
    );
    expect(screen.getByText('Enviadas este mes')).toBeInTheDocument();
    expect(screen.getByText('1 más programada')).toBeInTheDocument();
    expect(screen.getByText('Personas alcanzadas')).toBeInTheDocument();
    expect(screen.getByText('Entrega media')).toBeInTheDocument();
    expect(screen.getByText('Costo del mes')).toBeInTheDocument();
    expect(screen.queryByText('Mensajes enviados')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ver más números' }));
    expect(screen.getByText('Mensajes enviados')).toBeInTheDocument();
    expect(screen.getByText('Con imagen (MMS)')).toBeInTheDocument();
  });

  it('la explicación aparece sólo si la piden, y puede pasarle la pregunta al bot', async () => {
    const user = userEvent.setup();
    useScreenHelp.setState({ botReady: true });
    renderWithProviders(
      <CampaignKpis
        stats={stats}
        loading={false}
        scope="network"
      />
    );
    const help = 'Mensajes que el teléfono del cliente confirmó haber recibido.';
    expect(screen.queryByText(help)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '¿Qué significa cada número?' }));
    expect(screen.getByText(help)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Que me lo explique Sweepstouch Bot' }));
    expect(useScreenHelp.getState().question).toMatch(/resumen de campañas/);
  });
});

describe('guías de las secciones', () => {
  it('todas las secciones del panel tienen guía y cabe en el contexto del bot', () => {
    for (const section of STORE_GROUPS.flatMap((g) => g.items)) {
      const guide = SECTION_GUIDES[section.id];
      expect(guide?.what).toBeTruthy();
      expect(guide.steps.length).toBeGreaterThan(0);
      const text = guideText(section.id);
      expect(text.length).toBeLessThanOrEqual(GUIDE_CONTEXT_MAX);
      // Entera: si se recortara, el bot explicaría la pantalla a medias.
      expect(text.endsWith((guide.tip || guide.steps[guide.steps.length - 1]).slice(-20))).toBe(true);
    }
  });
});
