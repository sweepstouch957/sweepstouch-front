import { ConfirmProvider } from '@/components/base/confirm';
import { api } from '@/libs/axios';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import { emptyMessage, equipmentSummary } from './constants';
import StoreContracts from './store-contracts';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));
jest.mock('@/hooks/use-customization', () => ({ useCustomization: () => ({ stretch: false }) }));

const http = api as jest.Mocked<typeof api>;

const contract = {
  _id: 'k1',
  storeName: 'Super Fresh Market',
  address: '12 Main St, Newark NJ',
  phone: '+19735550101',
  email: 'dueno@superfresh.com',
  cashRegisters: 2,
  tabletType: 'large',
  tabletCount: 3,
  tabletCostEach: 500,
  hasPrinters: true,
  printerCount: 1,
  installationCost: 250,
  status: 'pending',
  source: 'landing',
  createdAt: '2026-11-02T15:00:00Z',
  updatedAt: '2026-11-05T15:00:00Z',
};

const stats = { total: 8, pending: 3, created: 2, signed: 2, cancelled: 1 };

/** La pantalla pide dos cosas: los contadores y la página de contratos. */
function serve(list: unknown[] = [contract]) {
  http.get.mockImplementation(async (url: string) =>
    url.endsWith('/stats')
      ? { data: stats }
      : { data: { data: list, total: list.length, page: 1, totalPages: 1 } }
  );
}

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

const renderScreen = () =>
  renderWithProviders(
    <ConfirmProvider>
      <StoreContracts />
    </ConfirmProvider>
  );

beforeEach(() => {
  jest.clearAllMocks();
  setWide(false);
  serve();
});

describe('Contratos', () => {
  it('todo en español: cabecera, una sola acción principal, contadores y filtros', async () => {
    renderScreen();

    expect(screen.getByRole('heading', { level: 1, name: 'Contratos' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nuevo contrato' })).toHaveAttribute(
      'href',
      '/admin/management/stores/contracts/create'
    );
    const filters = screen.getByRole('group', { name: 'Filtrar por estado' });
    for (const name of ['Todos', 'Pendientes', 'Por firmar', 'Firmados', 'Cancelados']) {
      expect(within(filters).getByRole('button', { name })).toBeInTheDocument();
    }

    expect(await screen.findByText('Super Fresh Market')).toBeInTheDocument();
    expect(screen.getByText('2 cajas · 3 tabletas grandes · 1 impresora')).toBeInTheDocument();
    // Instalación 250 + 3 tabletas de 500.
    expect(screen.getByText('$1,750.00')).toBeInTheDocument();
    expect(screen.queryByText(/pending|created|signed|cancelled/i)).not.toBeInTheDocument();
  });

  it('en pantalla ancha la misma lista sale como tabla', async () => {
    setWide(true);
    renderScreen();

    expect(await screen.findByRole('columnheader', { name: 'Costo total' })).toBeInTheDocument();
    expect(screen.getByRole('rowheader', { name: /Super Fresh Market/ })).toBeInTheDocument();
    // El desglose (instalación + tabletas) sólo sale en «Ver detalle»: en la fila va el total.
    expect(screen.getByText('$1,750.00')).toBeInTheDocument();
    expect(screen.queryByText(/Instalación \$250/)).not.toBeInTheDocument();
  });

  it('el filtro por estado y la búsqueda los resuelve el servidor', async () => {
    renderScreen();
    await screen.findByText('Super Fresh Market');

    await userEvent.click(screen.getByRole('button', { name: 'Firmados' }));
    await waitFor(() =>
      expect(http.get).toHaveBeenCalledWith('/store/contracts', {
        params: { page: 1, limit: 15, search: '', status: 'signed' },
      })
    );

    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar contrato' }), 'fresh');
    await waitFor(() =>
      expect(http.get).toHaveBeenCalledWith('/store/contracts', {
        params: { page: 1, limit: 15, search: 'fresh', status: 'signed' },
      })
    );
  });

  it('cambiar el estado de una fila lo guarda', async () => {
    http.patch.mockResolvedValue({ data: { ...contract, status: 'signed' } });
    renderScreen();

    await userEvent.click(
      await screen.findByRole('combobox', { name: 'Estado del contrato de Super Fresh Market' })
    );
    await userEvent.click(screen.getByRole('option', { name: 'Firmado' }));

    await waitFor(() =>
      expect(http.patch).toHaveBeenCalledWith('/store/contracts/k1', { status: 'signed' })
    );
  });

  it('borrar pregunta antes y no borra nada hasta confirmar', async () => {
    http.delete.mockResolvedValue({ data: {} });
    renderScreen();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Borrar el contrato de Super Fresh Market' })
    );
    expect(await screen.findByText('¿Borrar este contrato?')).toBeInTheDocument();
    expect(http.delete).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Sí, borrar' }));
    await waitFor(() => expect(http.delete).toHaveBeenCalledWith('/store/contracts/k1'));
  });

  it('si el borrado falla, el aviso sale en español dentro de la confirmación', async () => {
    http.delete.mockRejectedValue({ response: { data: { error: 'Contract not found' } } });
    renderScreen();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Borrar el contrato de Super Fresh Market' })
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Sí, borrar' }));

    expect(
      await screen.findByText('No se pudo borrar el contrato. Inténtalo de nuevo.')
    ).toBeInTheDocument();
  });

  it('«Ver detalle» abre el contrato completo y «Cerrar» lo quita', async () => {
    renderScreen();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Ver detalle del contrato de Super Fresh Market' })
    );
    const dialog = await screen.findByRole('dialog', { name: 'Super Fresh Market' });
    expect(within(dialog).getByText('Página web')).toBeInTheDocument();
    expect(within(dialog).getByText('Grande')).toBeInTheDocument();
    expect(within(dialog).getByText('$1,750.00')).toBeInTheDocument();

    // Hay dos «Cerrar»: la equis de arriba y el botón de abajo. Cualquiera sirve.
    await userEvent.click(within(dialog).getAllByRole('button', { name: 'Cerrar' })[1]);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('sin contratos dice qué hacer, y distingue no tener de no encontrar', async () => {
    serve([]);
    renderScreen();

    expect(await screen.findByText('Todavía no hay contratos')).toBeInTheDocument();
    expect(emptyMessage('fresh', 'all').title).toBe('Ningún contrato coincide con esa búsqueda');
    expect(emptyMessage('', 'signed').title).toBe('No hay contratos en este grupo');
  });

  it('el equipo se cuenta en singular y plural, sin lo que la tienda no lleva', () => {
    expect(
      equipmentSummary({ ...contract, cashRegisters: 1, tabletCount: 0, hasPrinters: false } as any)
    ).toBe('1 caja');
    expect(
      equipmentSummary({ ...contract, tabletType: 'small', tabletCount: 1, printerCount: 2 } as any)
    ).toBe('2 cajas · 1 tableta pequeña · 2 impresoras');
  });
});
