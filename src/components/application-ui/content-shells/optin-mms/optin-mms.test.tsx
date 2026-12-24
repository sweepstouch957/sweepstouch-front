import { campaignClient } from '@/services/campaing.service';
import storesService from '@/services/store.service';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { endOfDay, endOfMonth, format, startOfMonth } from 'date-fns';
import { renderWithProviders } from 'src/test-utils/render';
import { emptyMessage, presetRange, toggleSort } from './constants';
import OptinMms from './optin-mms';

jest.mock('@/services/campaing.service', () => ({
  campaignClient: { getOptinMmsCountGrouped: jest.fn() },
}));
jest.mock('@/services/store.service', () => ({
  __esModule: true,
  default: { getStores: jest.fn() },
}));
const push = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const getStores = storesService.getStores as jest.Mock;
const getGrouped = campaignClient.getOptinMmsCountGrouped as jest.Mock;

const stores = [
  { _id: 's1', name: 'Super Fresh Market', type: 'elite', provider: 'infobip', active: true, status: 'active' },
  { _id: 's2', name: 'Bravo Newark', type: 'basic', provider: 'infobip', active: true, status: 'active' },
  { _id: 's3', name: 'Tienda Sin Registros', type: 'free', provider: 'infobip', active: true, status: 'active' },
];

const grouped = {
  s1: { sent: 90, skipped: 10, total: 100, estimatedCost: 5.27 },
  s2: { sent: 300, skipped: 100, total: 400, estimatedCost: 17.55 },
};

/** Pantalla ancha (tabla) o de teléfono (tarjetas). */
function setWide(matches: boolean) {
  window.matchMedia = ((query: string) => ({
    matches,
    media: query,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    addListener: jest.fn(),
    removeListener: jest.fn(),
  })) as any;
}

beforeEach(() => {
  jest.clearAllMocks();
  setWide(false);
  getStores.mockResolvedValue({ data: stores });
  getGrouped.mockResolvedValue(grouped);
});

describe('Mensajes de confirmación (Opt-in MMS)', () => {
  it('pide lo mismo que antes: tiendas activas y los números del mes en curso', async () => {
    renderWithProviders(<OptinMms />);
    await screen.findByText('Bravo Newark');

    expect(getStores).toHaveBeenCalledWith({
      limit: 1000,
      sortBy: 'name',
      order: 'asc',
      status: 'active',
    });
    expect(getGrouped).toHaveBeenCalledTimes(1);
    const { startDate, endDate } = getGrouped.mock.calls[0][0];
    expect(startDate).toBe(startOfMonth(new Date()).toISOString());
    expect(endDate).toBe(endOfDay(new Date()).toISOString());
  });

  it('todo en español: cabecera, una sola acción principal y el resumen del período', async () => {
    renderWithProviders(<OptinMms />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Mensajes de confirmación' })
    ).toBeInTheDocument();
    const months = screen.getByRole('group', { name: 'Mes de los números' });
    expect(within(months).getByRole('button', { name: 'Este mes' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    await screen.findByText('Bravo Newark');
    // 500 registros, 390 con mensaje (78%), 110 sin mensaje (22%), $22.82.
    expect(screen.getByText('500')).toBeInTheDocument();
    expect(screen.getByText('Recibieron la confirmación · 78%')).toBeInTheDocument();
    expect(screen.getByText('No se cobran · 22%')).toBeInTheDocument();
    expect(screen.getByText('$22.82')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Descargar reporte' })).toBeEnabled();
    expect(screen.queryByText(/opt-?in|omitidos|skipped|msgs?\b/i)).not.toBeInTheDocument();
  });

  it('ordena por costo, esconde las tiendas sin registros y las trae con «Todas las tiendas»', async () => {
    renderWithProviders(<OptinMms />);
    await screen.findByText('Bravo Newark');

    const names = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(names).toEqual(['Bravo Newark', 'Super Fresh Market']);
    expect(
      screen.getByText('400 registros · 300 con mensaje (75%) · 100 sin mensaje')
    ).toBeInTheDocument();
    expect(screen.getByText(/En total \(2 tiendas\):/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Todas las tiendas' }));
    expect(screen.getByText('Tienda Sin Registros')).toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar tienda' }), 'zzz');
    expect(screen.getByText('Ninguna tienda coincide con esa búsqueda')).toBeInTheDocument();
  });

  it('«Ver tienda» abre la sección Captación de esa tienda', async () => {
    renderWithProviders(<OptinMms />);

    await userEvent.click(
      await screen.findByRole('button', { name: 'Ver la tienda Super Fresh Market' })
    );
    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith('/admin/management/stores/edit/s1?tag=opt-in');
  });

  it('en pantalla ancha sale como tabla: el encabezado ordena y la fila abre la tienda', async () => {
    setWide(true);
    renderWithProviders(<OptinMms />);

    const firstStore = () => screen.getAllByRole('rowheader')[0];
    await screen.findByRole('columnheader', { name: /Costo/ });
    expect(firstStore()).toHaveTextContent('Bravo Newark');

    // Misma columna: se invierte. Columna nueva: arranca de mayor a menor.
    await userEvent.click(screen.getByRole('button', { name: /Costo/ }));
    expect(firstStore()).toHaveTextContent('Super Fresh Market');
    await userEvent.click(screen.getByRole('button', { name: /^Registros/ }));
    expect(firstStore()).toHaveTextContent('Bravo Newark');

    await userEvent.click(screen.getByRole('button', { name: 'Ver la tienda Bravo Newark' }));
    expect(push).toHaveBeenCalledTimes(1);
    await userEvent.click(firstStore());
    expect(push).toHaveBeenLastCalledWith('/admin/management/stores/edit/s2?tag=opt-in');
  });

  it('cambiar de mes pide ese mes completo', async () => {
    renderWithProviders(<OptinMms />);
    await screen.findByText('Bravo Newark');

    await userEvent.click(screen.getByRole('button', { name: 'Mes pasado' }));
    await waitFor(() => expect(getGrouped).toHaveBeenCalledTimes(2));

    const lastMonth = presetRange('last1');
    expect(getGrouped.mock.calls[1][0]).toEqual({
      startDate: lastMonth.start.toISOString(),
      endDate: lastMonth.end.toISOString(),
    });
  });

  it('«Otras fechas» muestra los dos campos y «Descargar reporte» genera el archivo', async () => {
    const createObjectURL = jest.fn(() => 'blob:reporte');
    Object.assign(URL, { createObjectURL, revokeObjectURL: jest.fn() });
    const downloads: string[] = [];
    const click = jest
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        downloads.push(this.download);
      });
    renderWithProviders(<OptinMms />);
    await screen.findByText('Bravo Newark');

    await userEvent.click(screen.getByRole('button', { name: 'Otras fechas' }));
    expect(screen.getByText('Desde', { selector: 'label' })).toBeInTheDocument();
    expect(screen.getByText('Hasta', { selector: 'label' })).toBeInTheDocument();
    // El calendario también habla español.
    expect(screen.queryByLabelText(/choose date/i)).not.toBeInTheDocument();
    // Abrir los campos no cambia el período ni vuelve a consultar.
    expect(getGrouped).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole('button', { name: 'Descargar reporte' }));
    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    const today = new Date();
    expect(downloads).toEqual([
      `optin-mms-${format(startOfMonth(today), 'yyyy-MM-dd')}_${format(today, 'yyyy-MM-dd')}.csv`,
    ]);
    click.mockRestore();
  });

  it('si los números no llegan lo dice, sin pintar ceros ni dejar descargar', async () => {
    getGrouped.mockRejectedValue(new Error('500'));
    renderWithProviders(<OptinMms />);

    expect(
      await screen.findByText(/No se pudieron cargar los números de estas fechas/)
    ).toBeInTheDocument();
    expect(screen.getAllByText('—')).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Descargar reporte' })).toBeDisabled();
  });

  it('las fechas de cada mes: el actual llega hasta hoy, los anteriores van completos', () => {
    const now = new Date(2026, 11, 24, 10, 30);

    expect(presetRange('current', now)).toEqual({
      start: new Date(2026, 11, 1),
      end: endOfDay(now),
    });
    expect(presetRange('last2', now)).toEqual({
      start: new Date(2026, 9, 1),
      end: endOfMonth(new Date(2026, 9, 1)),
    });
  });

  it('el orden y los mensajes de lista vacía', () => {
    expect(toggleSort({ field: 'cost', dir: 'desc' }, 'cost')).toEqual({ field: 'cost', dir: 'asc' });
    expect(toggleSort({ field: 'cost', dir: 'asc' }, 'cost')).toEqual({ field: 'cost', dir: 'desc' });
    expect(toggleSort({ field: 'cost', dir: 'asc' }, 'name')).toEqual({ field: 'name', dir: 'desc' });

    expect(emptyMessage('', true).title).toBe('Ninguna tienda tuvo registros en estas fechas');
    expect(emptyMessage('', false).title).toBe('No hay tiendas activas');
  });
});
