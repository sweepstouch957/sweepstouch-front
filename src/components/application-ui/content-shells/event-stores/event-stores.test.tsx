import { api } from '@/libs/axios';
import type { EventStoreRow } from '@/services/sweepstakes.service';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import { eventDates, registrationLink, rolesSummary } from './constants';
import EventStores from './event-stores';
import { participantsCsv } from './participants-csv';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn() },
}));
jest.mock('src/components/base/lazy-charts', () => ({
  BarChart: () => <div data-testid="grafica" />,
}));

const http = api as jest.Mocked<typeof api>;

const row: EventStoreRow = {
  store: { _id: 't1', name: 'NSA Miami', slug: 'nsa-miami', genericQr: { secureUrl: 'https://img/qr.png' } },
  parentStore: { _id: 'd1', name: 'La Placita' },
  sweepstake: {
    _id: 's1',
    name: 'Feria de marzo',
    status: 'in progress',
    optinType: 'nsa',
    startDate: '2026-03-03T17:00:00Z',
    endDate: '2026-03-05T17:00:00Z',
    confirmationLink: 'https://st.example/feria/',
  },
  participants: 1200,
  newUsers: 900,
  existingUsers: 300,
  ownerManager: 700,
  sellerBrand: 450,
  noRole: 50,
  lastRegisteredAt: null,
};

const totals = {
  eventos: 4, activos: 1, numeros: 5000, nuevos: 3100, existentes: 1900, ownerManager: 80, sellerBrand: 60,
};
const daily = [{ date: '2026-03-03', total: 12, nuevos: 10, existentes: 2 }];

function serve(rows: EventStoreRow[] = [row]) {
  http.get.mockImplementation(async (url: string) => {
    if (url === '/sweepstakes/event-stores') return { data: { totals, daily, rows } };
    if (url === '/sweepstakes/participants/export') return { data: { rows: [], isNsa: true } };
    if (url.startsWith('/store')) return { data: { data: [{ _id: 't9', name: 'Tienda Feria' }] } };
    return { data: [{ _id: 's9', name: 'Feria de abril' }] };
  });
}

jest.setTimeout(30000);

beforeEach(() => {
  jest.clearAllMocks();
  http.post.mockResolvedValue({ data: { success: true } });
  http.patch.mockResolvedValue({ data: { success: true } });
  serve();
});

const menuOf = async (name: string) => {
  await userEvent.click(await screen.findByRole('button', { name }));
  return within(screen.getByRole('menu'));
};

describe('Eventos', () => {
  it('muestra totales, gráfica y cada evento en palabras claras', async () => {
    renderWithProviders(<EventStores />);
    expect(await screen.findByText('Feria de marzo')).toBeInTheDocument();
    expect(screen.getByText('5,000')).toBeInTheDocument();
    expect(screen.getByText('En curso')).toBeInTheDocument();
    expect(screen.getByText('1,200 participantes')).toBeInTheDocument();
    expect(screen.getByText(/50 sin responder/)).toBeInTheDocument();
    expect(screen.getByTestId('grafica')).toBeInTheDocument();
    expect(screen.queryByText(/vendor|kiosko|opt-in/i)).not.toBeInTheDocument();
  });

  it('cambia los días de la gráfica', async () => {
    renderWithProviders(<EventStores />);
    await screen.findByText('Feria de marzo');
    expect(http.get).toHaveBeenCalledWith('/sweepstakes/event-stores', { params: { days: 30 } });
    await userEvent.click(screen.getByRole('button', { name: '7 días' }));
    await waitFor(() =>
      expect(http.get).toHaveBeenCalledWith('/sweepstakes/event-stores', { params: { days: 7 } })
    );
  });

  it('copia el enlace de la tablet y el de registro', async () => {
    const user = userEvent.setup();
    const copied = jest.spyOn(navigator.clipboard, 'writeText');
    renderWithProviders(<EventStores />);
    await user.click(
      await screen.findByRole('button', { name: 'Copiar enlace para la tablet de «Feria de marzo»' })
    );
    expect(copied).toHaveBeenLastCalledWith(expect.stringContaining('/?slug=nsa-miami'));

    await user.click(screen.getByRole('button', { name: 'Compartir «Feria de marzo»' }));
    expect(screen.getByRole('menuitem', { name: /Ver el código QR/ })).toHaveAttribute(
      'href',
      'https://img/qr.png'
    );
    await user.click(screen.getByRole('menuitem', { name: /Copiar enlace para registrarse/ }));
    expect(copied).toHaveBeenLastCalledWith('https://st.example/feria/nsa-miami');
  });

  it('descarga la lista de ese evento', async () => {
    URL.createObjectURL = jest.fn(() => 'blob:x');
    URL.revokeObjectURL = jest.fn();
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    renderWithProviders(<EventStores />);
    await userEvent.click(await screen.findByRole('button', { name: 'Descargar lista de «Feria de marzo»' }));
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(http.get).toHaveBeenCalledWith('/sweepstakes/participants/export', {
      params: { storeId: 't1', sweepstakeId: 's1' },
    });
  });

  it('quitar la tienda dueña avisa y manda null', async () => {
    renderWithProviders(<EventStores />);
    const menu = await menuOf('Cambiar datos de «Feria de marzo»');
    await userEvent.click(menu.getByRole('menuitem', { name: /Cambiar la tienda dueña/ }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByLabelText('Tienda dueña')).toHaveValue('La Placita');
    await userEvent.clear(dialog.getByLabelText('Tienda dueña'));
    expect(dialog.getByText(/dejará de ver este evento/)).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Quitar tienda dueña' }));
    await waitFor(() =>
      expect(http.patch).toHaveBeenCalledWith('/sweepstakes/event-stores/t1/parent', {
        parentStoreId: null,
      })
    );
  });

  it('agrega una tienda existente a un sorteo en curso', async () => {
    renderWithProviders(<EventStores />);
    await userEvent.click(screen.getByRole('button', { name: 'Agregar una tienda existente' }));
    const dialog = within(await screen.findByRole('dialog'));
    const save = dialog.getByRole('button', { name: 'Agregar a eventos' });
    expect(save).toBeDisabled();
    await userEvent.click(dialog.getByLabelText('Sorteo del evento'));
    await userEvent.click(await screen.findByRole('option', { name: 'Feria de abril' }));
    await userEvent.type(dialog.getByLabelText('Tienda del evento'), 'fer');
    await userEvent.click(await screen.findByRole('option', { name: 'Tienda Feria' }));
    await userEvent.click(save);
    await waitFor(() =>
      expect(http.post).toHaveBeenCalledWith('/sweepstakes/s9/event-store', { storeId: 't9' })
    );
  });

  it('sin eventos dice qué hacer', async () => {
    serve([]);
    renderWithProviders(<EventStores />);
    expect(await screen.findByText('Todavía no hay eventos')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Crear sorteo de evento' })).toBeInTheDocument();
  });
});

describe('textos y archivo', () => {
  it('arma enlaces, fechas y roles', () => {
    expect(registrationLink({ ...row, sweepstake: null })).toBe('');
    expect(eventDates({ ...row, sweepstake: null })).toBe('Sin fechas');
    expect(eventDates(row)).toMatch(/^Del 3 mar 2026 al 5 mar 2026$/);
    expect(rolesSummary({ ...row, sweepstake: { ...row.sweepstake!, optinType: 'event' } })).toBe('');
  });

  it('la lista conserva sus columnas; el rol sólo en ferias NSA', () => {
    const person = { phone: '+15550001', method: 'qr', isNewUser: true, nsaRole: null, registeredAt: null } as any;
    expect(participantsCsv([person], true)).toBe(
      '#,Teléfono,Método,Tipo,Rol,Fecha\n1,+15550001,qr,Nuevo,Sin responder,'
    );
    expect(participantsCsv([person], false)).toBe('#,Teléfono,Método,Tipo,Fecha\n1,+15550001,qr,Nuevo,');
  });
});
