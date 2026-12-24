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
import { buildCampaignKpis } from './campaign-kpis';
import { CampaignKpis } from './CampaignKpis';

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
    expect(k.sent.hint).toBe('en 4 campañas');
    expect(k.delivered.value).toBe('9,000');
    expect(k.delivered.hint).toBe('90 de cada 100 enviados');
    expect(k.failed.value).toBe('800');
    expect(k.failed.tone).toBe('error');
    expect(k.sms.value).toBe('2,500');
    expect(k.mms.value).toBe('7,000');
    expect(k.cost.value).toBe('$123.50');
    expect(k.campaigns.hint).toBe('3 terminadas · 1 programadas');
  });

  it('lo que no es texto ni imagen aparece como RCS y otros; si no hay, no aparece', () => {
    expect(byId(stats).other.value).toBe('500');
    const onlyTwo = { ...stats, messages: { ...stats.messages, totalSmsSent: 3000 } };
    expect(byId(onlyTwo).other).toBeUndefined();
  });

  it('entrega baja avisa; sin campañas terminadas no asusta', () => {
    const low = { ...stats, messages: { ...stats.messages, avgDeliveryRate: 70 } };
    expect(byId(low).rate.tone).toBe('warning');
    const none = { ...low, byStatus: {} };
    expect(byId(none).rate.tone).toBe('success');
    expect(byId(none).rate.hint).toBe('aún no hay campañas terminadas');
  });

  it('sin envíos no divide entre cero', () => {
    const empty = {
      ...stats,
      total: 0,
      messages: { ...stats.messages, totalSent: 0, totalDelivered: 0, totalSmsSent: 0, totalMmsSent: 0 },
    };
    expect(byId(empty).delivered.hint).toBe('todavía no hay envíos');
    expect(byId(empty).sms.hint).toBe('sin envíos');
  });
});

describe('CampaignKpis', () => {
  beforeEach(() => {
    localStorage.clear();
    useScreenHelp.setState({ botReady: false, question: null });
  });

  it('muestra principal y detalle; compactar deja sólo lo principal y se recuerda', async () => {
    const user = userEvent.setup();
    const view = renderWithProviders(
      <CampaignKpis
        stats={stats}
        loading={false}
        scope="store"
      />
    );
    expect(screen.getByText('Mensajes enviados')).toBeInTheDocument();
    expect(screen.getByText('Con imagen (MMS)')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Compactar' }));
    expect(screen.getByText('Mensajes enviados')).toBeInTheDocument();
    expect(screen.queryByText('Con imagen (MMS)')).not.toBeInTheDocument();

    view.unmount();
    renderWithProviders(
      <CampaignKpis
        stats={stats}
        loading={false}
        scope="store"
      />
    );
    expect(screen.getByRole('button', { name: 'Ver completo' })).toBeInTheDocument();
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
