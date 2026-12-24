import { api } from '@/libs/axios';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import CampaignRequests from './campaign-requests';
import {
  campaignDates,
  campaignDay,
  canSendDesign,
  editableFields,
  emptyMessage,
  listParams,
  pipelineCount,
  statusMeta,
  toCampaignProduct,
} from './constants';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));
const push = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const http = api as jest.Mocked<typeof api>;

const request = {
  _id: 'r1',
  store: 's1',
  storeName: 'Super Fresh Market',
  storePhone: '+19735550101',
  status: 'in_review',
  title: 'Ofertas de fin de año',
  promotionText: 'Carnes y frutas a mitad de precio',
  startDate: '2026-12-10T00:00:00.000Z',
  endDate: '2026-12-17T00:00:00.000Z',
  durationDays: 7,
  products: [
    { name: 'CHICKEN BREAST', price: 2.49, unit: 'lb' },
    { name: 'GREEN BANANAS', price: 0.49, unit: 'lb' },
  ],
  proposals: [
    {
      _id: 'p1',
      imageUrl: 'https://res.cloudinary.com/demo/flyer.png',
      sentAt: '2026-12-02T15:00:00Z',
      sentByName: 'Ana',
      status: 'pending',
      isAIGenerated: false,
    },
  ],
  changeRequests: [],
  previewsSent: [],
  assignedDesignerName: 'Ana',
  createdAt: '2026-12-01T15:00:00Z',
  updatedAt: '2026-12-02T15:00:00Z',
};

const stats = {
  total: 12,
  pending_design: 3,
  in_review: 2,
  change_requested: 1,
  approved: 1,
  scheduled: 2,
  active: 1,
  completed: 2,
};

/** La pantalla pide dos cosas: los contadores y la página de solicitudes. */
function serve(list: unknown[] = [request], total = list.length) {
  http.get.mockImplementation(async (url: string) =>
    url.endsWith('/stats') ? { data: stats } : { data: { data: list, total, page: 0, limit: 25 } }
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

beforeEach(() => {
  jest.clearAllMocks();
  setWide(false);
  serve();
});

describe('Solicitudes', () => {
  it('todo en español: cabecera, números del camino y la solicitud con su estado', async () => {
    renderWithProviders(<CampaignRequests />);

    expect(screen.getByRole('heading', { level: 1, name: 'Solicitudes' })).toBeInTheDocument();
    expect(await screen.findByText('Super Fresh Market')).toBeInTheDocument();
    expect(screen.getByText('Ofertas de fin de año')).toBeInTheDocument();
    expect(screen.getByText('Por aprobar', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByText('Esperando respuesta')).toBeInTheDocument();
    expect(screen.getByText('Lo diseña Ana')).toBeInTheDocument();
    // Aprobadas suma aprobadas + programadas + en curso: 1 + 2 + 1.
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.queryByText(/in_review|pending_design|change_requested/)).not.toBeInTheDocument();
  });

  it('pide la primera página como siempre: página 0 y 25 por página', async () => {
    renderWithProviders(<CampaignRequests />);
    await screen.findByText('Super Fresh Market');

    expect(http.get).toHaveBeenCalledWith('/campaign-requests', { params: { page: 0, limit: 25 } });
    expect(http.get).toHaveBeenCalledWith('/campaign-requests/stats');
  });

  it('en pantalla ancha la misma lista sale como tabla', async () => {
    setWide(true);
    renderWithProviders(<CampaignRequests />);

    expect(await screen.findByRole('columnheader', { name: 'Diseño' })).toBeInTheDocument();
    const row = screen.getByRole('rowheader', { name: /Super Fresh Market/ }).closest('tr')!;
    expect(within(row).getByText('CHICKEN BREAST')).toBeInTheDocument();
    expect(within(row).getByText('$2.49/lb')).toBeInTheDocument();
  });

  it('el filtro por estado lo resuelve el servidor y «Quitar filtros» lo deshace', async () => {
    renderWithProviders(<CampaignRequests />);
    await screen.findByText('Super Fresh Market');

    await userEvent.click(screen.getByRole('combobox', { name: 'Estado' }));
    await userEvent.click(screen.getByRole('option', { name: 'Con cambios' }));
    await waitFor(() =>
      expect(http.get).toHaveBeenCalledWith('/campaign-requests', {
        params: { page: 0, limit: 25, status: 'change_requested' },
      })
    );

    http.get.mockClear();
    await userEvent.click(screen.getByRole('button', { name: 'Quitar filtros' }));
    await waitFor(() =>
      expect(http.get).toHaveBeenCalledWith('/campaign-requests', { params: { page: 0, limit: 25 } })
    );
  });

  it('«Siguiente» pide la página que sigue', async () => {
    serve([request], 60);
    renderWithProviders(<CampaignRequests />);

    expect(await screen.findByText(/Página 1 de 3 · 60 solicitudes/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    await waitFor(() =>
      expect(http.get).toHaveBeenCalledWith('/campaign-requests', { params: { page: 1, limit: 25 } })
    );
  });

  it('tocar la solicitud la abre, y «Abrir» es un enlace a la misma página', async () => {
    renderWithProviders(<CampaignRequests />);

    const link = await screen.findByRole('link', { name: 'Abrir la solicitud de Super Fresh Market' });
    expect(link).toHaveAttribute('href', '/admin/management/campaign-requests/r1');

    await userEvent.click(screen.getByText('Ofertas de fin de año'));
    expect(push).toHaveBeenCalledWith('/admin/management/campaign-requests/r1');
  });

  it('sin solicitudes dice qué esperar, y distingue no tener de no encontrar', async () => {
    serve([]);
    renderWithProviders(<CampaignRequests />);

    expect(await screen.findByText('Todavía no hay solicitudes')).toBeInTheDocument();
    expect(emptyMessage(true).title).toBe('No hay solicitudes con ese filtro');
  });
});

describe('Solicitudes: reglas sueltas', () => {
  it('los filtros viajan sólo si están puestos', () => {
    expect(listParams({ page: 2, status: 'all' })).toEqual({ page: 2, limit: 25 });
    expect(listParams({ page: 0, status: 'approved', storeId: 's1' })).toEqual({
      page: 0,
      limit: 25,
      status: 'approved',
      store: 's1',
    });
  });

  it('los números del resumen suman sus estados y no fallan si falta alguno', () => {
    expect(pipelineCount(stats, ['approved', 'scheduled', 'active'])).toBe(4);
    expect(pipelineCount({ total: 0 }, ['completed'])).toBe(0);
  });

  it('cada estado sabe en qué paso va; uno desconocido se muestra tal cual', () => {
    expect(statusMeta('pending_design').step).toBe(1);
    expect(statusMeta('in_review').step).toBe(2);
    expect(statusMeta('completed').step).toBe(4);
    expect(statusMeta('cancelled').step).toBe(-1);
    expect(statusMeta('raro' as any)).toMatchObject({ label: 'raro', tone: 'neutral' });
  });

  it('el día de la campaña es el que pidió la tienda, sin correrse por la zona horaria', () => {
    expect(campaignDay('2026-12-10T00:00:00.000Z')).toMatch(/^10 dic\.? 2026$/);
    expect(campaignDay(undefined)).toBe('');
    expect(campaignDates({ startDate: undefined, endDate: undefined })).toBe('');
    expect(campaignDates(request)).toMatch(/^10 dic\.? 2026 al 17 dic\.? 2026$/);
  });

  it('se puede enviar diseño igual que antes: nunca en estados cerrados, salvo el primero', () => {
    const sent = request.proposals as any;
    for (const status of ['collecting', 'pending_design', 'in_review', 'change_requested', 'scheduled']) {
      expect(canSendDesign({ status: status as any, proposals: sent })).toBe(true);
    }
    for (const status of ['approved', 'active', 'completed', 'cancelled']) {
      expect(canSendDesign({ status: status as any, proposals: sent })).toBe(false);
      expect(canSendDesign({ status: status as any, proposals: [] })).toBe(true);
    }
  });

  it('al editar, lo que la solicitud no trae queda sin definir y las fechas van sin hora', () => {
    expect(editableFields(request as any)).toEqual({
      title: 'Ofertas de fin de año',
      startDate: '2026-12-10',
      endDate: '2026-12-17',
      specialNotes: undefined,
      products: request.products,
    });
    const bare = editableFields({ ...request, title: undefined, startDate: undefined, products: undefined } as any);
    expect(bare.title).toBeUndefined();
    expect(bare.startDate).toBeUndefined();
    expect(bare.products).toEqual([]);
  });

  it('un producto del catálogo entra al pedido con el mismo formato de siempre', () => {
    expect(
      toCampaignProduct({
        id_product: 7,
        desc_full_product: 'Del Monte Corn',
        brand: 'Del Monte',
        url_image: 'https://img/corn.png',
        regular_price: 1.99,
        sale_price: 1.49,
      })
    ).toEqual({
      name: 'DEL MONTE CORN',
      price: 1.49,
      originalPrice: 1.99,
      unit: 'EA',
      imageUrl: 'https://img/corn.png',
      description: 'Del Monte',
    });
    expect(toCampaignProduct({ desc_full_product: 'Sin precio' })).toEqual({
      name: 'SIN PRECIO',
      price: 0,
      originalPrice: undefined,
      unit: 'EA',
      imageUrl: '',
      description: '',
    });
  });
});
