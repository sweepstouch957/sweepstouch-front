import { api } from '@/libs/axios';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import RequestDetail from './request-detail';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

const http = api as jest.Mocked<typeof api>;

const products = [
  { name: 'CHICKEN BREAST', price: 2.49, unit: 'lb' },
  { name: 'GREEN BANANAS', price: 0.49, unit: 'lb' },
];

const request = {
  _id: 'r1',
  store: 's1',
  storeName: 'Super Fresh Market',
  storePhone: '+19735550101',
  status: 'change_requested',
  title: 'Ofertas de fin de año',
  startDate: '2026-12-10T00:00:00.000Z',
  endDate: '2026-12-17T00:00:00.000Z',
  durationDays: 7,
  specialNotes: 'Que se vea el logo',
  products,
  proposals: [
    {
      _id: 'p1',
      imageUrl: 'https://res.cloudinary.com/demo/flyer.png',
      sentAt: '2026-12-02T15:00:00Z',
      sentByName: 'Ana',
      status: 'rejected',
      feedback: 'El precio más grande',
      isAIGenerated: false,
    },
  ],
  changeRequests: [{ requestedAt: '2026-12-03T15:00:00Z', description: 'El precio más grande' }],
  previewsSent: [],
  createdAt: '2026-12-01T15:00:00Z',
  updatedAt: '2026-12-03T15:00:00Z',
};

const catalogProduct = {
  id_product: 7,
  desc_full_product: 'Del Monte Corn',
  brand: 'Del Monte',
  url_image: 'https://img/corn.png',
  regular_price: 1.99,
  sale_price: 1.49,
};

const ideas = {
  brief: {
    headline: 'Fin de año con sabor',
    subheadline: 'Sólo esta semana',
    colorScheme: ['#FC0C83'],
    layout: 'Productos en dos columnas',
    emphasis: 'Precios',
    callToAction: 'Ven hoy',
    designNotes: 'Letra grande en los precios',
  },
  products: [],
};

function serve(detail: unknown = request) {
  http.get.mockImplementation(async (url: string) => {
    if (url.endsWith('/ai-brief')) return { data: ideas };
    if (url === '/products') return { data: { data: [catalogProduct], pagination: {} } };
    return { data: detail };
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  serve();
  http.post.mockResolvedValue({ data: { ok: true } });
  http.patch.mockResolvedValue({ data: { ok: true } });
});

const renderDetail = () => renderWithProviders(<RequestDetail id="r1" />);

describe('Detalle de una solicitud', () => {
  it('dice en qué paso va, qué falta y lo que pidió la tienda', async () => {
    renderDetail();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Ofertas de fin de año' })
    ).toBeInTheDocument();
    expect(screen.getByRole('listitem', { name: 'Paso 2, Diseño: en curso' })).toHaveAttribute(
      'aria-current',
      'step'
    );
    expect(screen.getByRole('listitem', { name: 'Paso 1, Pedido: hecho' })).toBeInTheDocument();
    expect(
      screen.getByText('La tienda pidió cambios. Hay que corregir el diseño y volver a enviarlo.')
    ).toBeInTheDocument();
    expect(screen.getByText('Lo que pidió: «El precio más grande»')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a solicitudes' })).toHaveAttribute(
      'href',
      '/admin/management/campaign-requests'
    );
    expect(screen.getByText('Que se vea el logo')).toBeInTheDocument();
    expect(screen.getByText('$2.49/lb')).toBeInTheDocument();
    expect(screen.queryByText(/change_requested|rejected/)).not.toBeInTheDocument();
  });

  it('la pestaña Diseños muestra lo enviado y lo que contestó la tienda', async () => {
    renderDetail();

    await userEvent.click(await screen.findByRole('button', { name: 'Diseños (1)' }));
    expect(screen.getByRole('heading', { name: 'Diseño 1' })).toBeInTheDocument();
    expect(screen.getByText('Pidió cambios')).toBeInTheDocument();
    expect(screen.getByText('La tienda contestó: «El precio más grande»')).toBeInTheDocument();
    expect(screen.getByText('Por resolver')).toBeInTheDocument();
  });

  it('enviar un diseño manda sólo el enlace, tal cual se pegó', async () => {
    renderDetail();

    await userEvent.click(await screen.findByRole('button', { name: 'Enviar diseño' }));
    const dialog = await screen.findByRole('dialog', { name: 'Enviar diseño a la tienda' });

    // Sin enlace no se envía nada.
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enviar a la tienda' }));
    expect(await within(dialog).findByText('Pega el enlace de la imagen')).toBeInTheDocument();
    expect(http.post).not.toHaveBeenCalled();

    await userEvent.type(
      within(dialog).getByRole('textbox', { name: 'Enlace de la imagen' }),
      'https://res.cloudinary.com/demo/nuevo.png'
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enviar a la tienda' }));

    await waitFor(() =>
      expect(http.post).toHaveBeenCalledWith('/campaign-requests/r1/proposals', {
        imageUrl: 'https://res.cloudinary.com/demo/nuevo.png',
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('editar el pedido guarda los mismos cinco datos de siempre', async () => {
    renderDetail();

    await userEvent.click(await screen.findByRole('button', { name: 'Editar pedido' }));
    const dialog = await screen.findByRole('dialog', { name: 'Editar pedido' });

    const title = within(dialog).getByRole('textbox', { name: 'Nombre de la campaña' });
    await userEvent.clear(title);
    await userEvent.type(title, 'Ofertas de enero');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Quitar GREEN BANANAS' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(http.patch).toHaveBeenCalledTimes(1));
    expect(http.patch).toHaveBeenCalledWith('/campaign-requests/r1', {
      title: 'Ofertas de enero',
      startDate: '2026-12-10',
      endDate: '2026-12-17',
      specialNotes: 'Que se vea el logo',
      products: [products[0]],
    });
  });

  it('lo que no se toca y no existía no viaja como texto vacío', async () => {
    serve({ ...request, startDate: undefined, endDate: undefined, specialNotes: undefined });
    renderDetail();

    await userEvent.click(await screen.findByRole('button', { name: 'Editar pedido' }));
    const dialog = await screen.findByRole('dialog', { name: 'Editar pedido' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(http.patch).toHaveBeenCalledTimes(1));
    const body = JSON.parse(JSON.stringify(http.patch.mock.calls[0][1]));
    expect(body).toEqual({ title: 'Ofertas de fin de año', products });
  });

  it('los productos del catálogo se agregan al pedido al guardar', async () => {
    renderDetail();

    await userEvent.click(await screen.findByRole('button', { name: 'Editar pedido' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Agregar productos' }));
    const search = await screen.findByRole('dialog', { name: 'Agregar productos al pedido' });

    await userEvent.type(within(search).getByRole('searchbox', { name: 'Buscar producto' }), 'co');
    await waitFor(() =>
      expect(http.get).toHaveBeenCalledWith('/products', {
        params: { q: 'co', limit: 30, hasImage: true },
      })
    );
    await userEvent.click(await within(search).findByRole('button', { name: /Del Monte Corn/ }));
    await userEvent.click(within(search).getByRole('button', { name: 'Agregar 1 producto' }));

    const dialog = screen.getByRole('dialog', { name: 'Editar pedido' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(http.patch).toHaveBeenCalledTimes(1));
    expect((http.patch.mock.calls[0][1] as any).products).toEqual([
      ...products,
      {
        name: 'DEL MONTE CORN',
        price: 1.49,
        originalPrice: 1.99,
        unit: 'EA',
        imageUrl: 'https://img/corn.png',
        description: 'Del Monte',
      },
    ]);
  });

  it('las ideas de la IA sólo se piden al tocar el botón', async () => {
    renderDetail();

    const button = await screen.findByRole('button', { name: 'Ideas para el diseño' });
    expect(http.get).not.toHaveBeenCalledWith('/campaign-requests/r1/ai-brief');

    await userEvent.click(button);
    expect(await screen.findByText('Fin de año con sabor')).toBeInTheDocument();
    expect(
      http.get.mock.calls.filter(([url]) => url === '/campaign-requests/r1/ai-brief')
    ).toHaveLength(1);
  });

  it('en una solicitud aprobada ya no se ofrece enviar otro diseño', async () => {
    serve({ ...request, status: 'approved' });
    renderDetail();

    await screen.findByRole('heading', { level: 1, name: 'Ofertas de fin de año' });
    expect(screen.queryByRole('button', { name: 'Enviar diseño' })).not.toBeInTheDocument();
    expect(screen.getByRole('listitem', { name: 'Paso 4, Campaña: en curso' })).toBeInTheDocument();
  });

  it('si la solicitud no existe lo dice y ofrece volver', async () => {
    serve(null);
    renderDetail();

    expect(await screen.findByText('No encontramos esta solicitud')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a solicitudes' })).toBeInTheDocument();
  });
});
