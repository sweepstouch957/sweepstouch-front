import { ConfirmProvider } from '@/components/base/confirm';
import { api } from '@/libs/axios';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import RcsMonitor from './rcs-monitor';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));
jest.mock('@/hooks/use-customization', () => ({ useCustomization: () => ({ stretch: false }) }));
// Las gráficas se cargan aparte y el feed abre un socket: acá sólo importa que se monten.
jest.mock('src/components/base/lazy-charts', () => ({
  LineChart: () => <div data-testid="grafica-lineas" />,
  BarChart: () => <div data-testid="grafica-barras" />,
}));
jest.mock('@/components/admin/support/SupportOrderFeed', () => () => <div data-testid="feed" />);
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));

const store = {
  _id: 's1',
  name: 'Super Fresh',
  slug: 'super-fresh',
  address: '12 Main St',
  image: '',
  phoneNumber: '+19735550101',
  accessCode: 'AC 1',
};
jest.mock('@/hooks/fetching/stores/useStoreSearch', () => ({
  useStoreSearch: () => ({ options: [store], loading: false }),
}));

const http = api as jest.Mocked<typeof api>;

const overview = {
  kpis: {
    totalScans: 1200,
    uniqueCustomers: 340,
    confirmedPurchases: 480,
    totalPoints: 9100,
    totalProductsPurchased: 77,
    totalProductsInCampaign: 90,
    conversionRate: 40,
  },
  shoppingLists: { total: 12, validated: 5, pending: 7, totalItems: 60, uniqueCustomers: 9 },
  messaging: { total: 5000, delivered: 4550, errors: 450, mms: 3000, sms: 2000, deliveryRate: 91 },
};

const campaign = {
  circularId: 'c1',
  storeId: 's1',
  storeSlug: 'super-fresh',
  totalScans: 20,
  uniqueCustomers: 10,
  confirmedPurchases: 8,
  totalPoints: 300,
  productsPurchased: 4,
  conversionRate: 40,
  firstScan: '2026-12-01T15:00:00Z',
  lastScan: '2026-12-05T15:00:00Z',
};

function serve() {
  http.get.mockImplementation(async (url: string) => {
    if (url.endsWith('/overview')) return { data: overview };
    if (url.endsWith('/timeline')) return { data: { scans: [], shoppingLists: [] } };
    if (url.endsWith('/campaigns')) return { data: { campaigns: [campaign] } };
    if (url.endsWith('/campaigns/products')) {
      return {
        data: {
          purchased: [],
          selected: [],
          byCampaign: {
            c1: {
              storeSlug: 'super-fresh',
              products: [
                {
                  product: 'Pollo entero',
                  category: 'meat',
                  price: '$1.99',
                  quantity: 6,
                  uniqueCustomers: 3,
                  matched: true,
                },
              ],
            },
          },
        },
      };
    }
    if (url.includes('/short-link/by-store/')) {
      return {
        data: {
          storeSlug: 'super-fresh',
          count: 1,
          totalClicks: 3,
          clickedLinks: 1,
          links: [
            { code: 'AB12', url: 'https://st.test/rcs/aaaaaaaa1?store=super-fresh', hits: 3 },
          ],
        },
      };
    }
    if (url.includes('/short-link/stats/campaigns/')) return { data: { campaigns: [] } };
    return { data: {} };
  });
}

const renderScreen = () =>
  renderWithProviders(
    <ConfirmProvider>
      <RcsMonitor />
    </ConfirmProvider>
  );

const paramsOf = (path: string) =>
  http.get.mock.calls
    .filter(([url]) => String(url).endsWith(path))
    .map(([, config]) => config?.params);

async function pickStore(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('combobox', { name: 'Tienda' }));
  await user.click(await screen.findByRole('option', { name: /Super Fresh/ }));
}

const openTab = (user: ReturnType<typeof userEvent.setup>, name: string) =>
  user.click(
    within(screen.getByRole('group', { name: 'Vistas del monitoreo' })).getByRole('button', {
      name,
    })
  );

beforeEach(() => {
  jest.clearAllMocks();
  serve();
});

describe('Monitoreo RCS', () => {
  it('cabecera, los cuatro números y las pestañas, todo en español', async () => {
    renderScreen();

    expect(screen.getByRole('heading', { level: 1, name: 'Monitoreo RCS' })).toBeInTheDocument();
    expect(await screen.findByText('5,000')).toBeInTheDocument();
    expect(screen.getByText('Enviados en campañas; 91% llegó al teléfono')).toBeInTheDocument();
    expect(
      screen.getByText('Confirmadas en caja: 40% de 1,200 códigos escaneados')
    ).toBeInTheDocument();

    const tabs = within(screen.getByRole('group', { name: 'Vistas del monitoreo' }));
    expect(tabs.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Resumen',
      'Campañas',
      'Productos',
      'Clientes',
      'Tienda',
      'En vivo',
    ]);
    expect(tabs.getByRole('button', { name: 'Resumen' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('sin filtros pide todo; el período y la tienda viajan como antes', async () => {
    const user = userEvent.setup();
    renderScreen();
    await screen.findByText('5,000');

    expect(paramsOf('/overview')[0]).toEqual({});
    expect(paramsOf('/timeline')[0]).toEqual({ groupBy: 'day' });

    await user.click(
      within(screen.getByRole('group', { name: 'Período' })).getByRole('button', {
        name: '30 días',
      })
    );
    await waitFor(() => expect(paramsOf('/overview')).toHaveLength(2));
    const ranged = paramsOf('/overview')[1];
    expect(Object.keys(ranged).sort()).toEqual(['from', 'to']);
    expect(new Date(ranged.to).getTime() - new Date(ranged.from).getTime()).toBe(30 * 86_400_000);

    await pickStore(user);
    await waitFor(() => expect(paramsOf('/overview').at(-1)).toMatchObject({ storeId: 's1' }));

    await user.click(screen.getByRole('button', { name: 'Quitar filtros' }));
    expect(screen.getByRole('combobox', { name: 'Tienda' })).toHaveValue('');
  });

  it('una campaña se abre y muestra sus productos', async () => {
    const user = userEvent.setup();
    renderScreen();
    await openTab(user, 'Campañas');

    const row = await screen.findByRole('button', { name: /Super Fresh/ });
    expect(row).toHaveTextContent('40% compró');
    expect(row).toHaveTextContent('20 códigos escaneados · 10 clientes · 8 compras · 300 puntos');

    await user.click(row);
    expect(await screen.findByText('Pollo entero')).toBeInTheDocument();
    expect(screen.getByText('En oferta')).toBeInTheDocument();
    expect(screen.getByText('Carnes · $1.99 · 3 clientes')).toBeInTheDocument();
  });

  it('la pestaña Tienda pide elegir una tienda antes de mostrar nada', async () => {
    const user = userEvent.setup();
    renderScreen();
    await openTab(user, 'Tienda');

    expect(screen.getByText('Elige una tienda')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: /Qué ver de/ })).not.toBeInTheDocument();
  });

  it('avisar al dueño pide confirmación y manda el mismo mensaje de siempre', async () => {
    const user = userEvent.setup();
    http.post.mockResolvedValue({ data: { ok: true, sent: true } });
    renderScreen();
    await pickStore(user);
    await openTab(user, 'Tienda');
    await user.click(screen.getByRole('button', { name: 'Panel del dueño' }));

    await user.click(screen.getByRole('button', { name: 'Avisar al dueño por WhatsApp' }));
    expect(http.post).not.toHaveBeenCalled();

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('+19735550101');
    await user.click(within(dialog).getByRole('button', { name: 'Sí, avisar' }));

    await waitFor(() => expect(http.post).toHaveBeenCalledTimes(1));
    expect(http.post).toHaveBeenCalledWith('/whatsapp-bot/bot/send-custom', {
      phoneNumber: '+19735550101',
      message:
        '*Super Fresh* — tienes pedidos en línea por revisar.\n\nEntra a tu panel: https://merchant.sweepstouch.com/?ac=AC%201&r=orders',
    });
  });

  it('el código QR se genera del enlace elegido, con el mismo tamaño y margen', async () => {
    const user = userEvent.setup();
    http.post.mockResolvedValue({ data: { previewDataUrl: 'data:image/png;base64,AAAA' } });
    renderScreen();
    await pickStore(user);
    await openTab(user, 'Tienda');
    await user.click(screen.getByRole('button', { name: 'Enlaces' }));

    await user.click(await screen.findByRole('button', { name: /\/s\/AB12/ }));
    expect(screen.getByTitle('Vista del cliente')).toHaveAttribute(
      'src',
      'https://st.test/rcs/aaaaaaaa1?store=super-fresh'
    );

    await user.click(screen.getByRole('button', { name: 'Generar código' }));
    await waitFor(() =>
      expect(http.post).toHaveBeenCalledWith('/qr', {
        url: 'https://st.test/rcs/aaaaaaaa1?store=super-fresh',
        size: 420,
        margin: 2,
      })
    );
    expect(await screen.findByAltText('Código QR del enlace')).toBeInTheDocument();
  });
});
