import { ConfirmProvider } from '@/components/base/confirm';
import { api } from '@/libs/axios';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import { nextStage, presetKeyOf, PRESETS, statusMeta, waitingLabel } from './constants';
import { ContactEditForm } from './contact-edit-form';
import { groupByPerson } from './matrix-model';
import RcsMatrix from './rcs-matrix';
import { buildSendBatch, waState } from './whatsapp-bot';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));
jest.mock('@/hooks/use-customization', () => ({ useCustomization: () => ({ stretch: false }) }));

const http = api as jest.Mocked<typeof api>;

const base = {
  pickupAt: null,
  storeId: 's1',
  storeSlug: 'super-31',
  storeName: 'Super Supermarket 31 Memorial Dr, Paterson, NJ',
  storePhone: '+19735550100',
  paymentStatus: 'succeeded',
  deliveryMethod: 'pickup',
  address: '',
  itemCount: 2,
  refundTotalCents: 0,
};

/** Pagó y nadie revisó su pedido: cae en "Por aprobar". */
const order = {
  ...base,
  _id: 'o1',
  orderNumber: '#ORD-1',
  createdAt: new Date(Date.now() - 30 * 60_000).toISOString(),
  customerId: 'aaaaaaaaaaaaaaaaaaaaaaaa',
  customerName: 'Ana Pérez',
  customerPhone: '+12015550001',
  fulfillmentStatus: 'paid',
  subtotalCents: 2500,
  reviewed: false,
};

/** Sólo armó su lista de compras. */
const list = {
  ...base,
  kind: 'list',
  _id: 'l1',
  orderNumber: 'SL-ABC',
  createdAt: new Date(Date.now() - 10 * 60_000).toISOString(),
  customerId: 'bbbbbbbbbbbbbbbbbbbbbbbb',
  customerName: 'Luis Gómez',
  customerPhone: '+12015550002',
  fulfillmentStatus: 'list_pending',
  paymentStatus: '',
  subtotalCents: 1200,
};

const orderDetail = {
  _id: 'o1',
  orderNumber: '#ORD-1',
  createdAt: order.createdAt,
  fulfillmentStatus: 'paid',
  paymentStatus: 'succeeded',
  reviewed: false,
  subtotalCents: 2500,
  refundTotalCents: 0,
  items: [{ name: 'Arroz 5 lb', quantity: 1, lineCents: 2500 }],
};

/** Ana ya recibió el WhatsApp y contestó 1; a Luis no se le ha enviado. */
const waStatus = {
  '2015550001': {
    sentAt: '2026-12-24T14:00:00Z',
    sends: 1,
    option: 1,
    text: '1',
    sentiment: 'positive',
    summary: '',
    repliedAt: '2026-12-24T14:05:00Z',
  },
};

function serve() {
  http.get.mockImplementation(async (url: string) => {
    if (url === '/orders/matrix') return { data: { ok: true, stores: [], items: [order] } };
    if (url === '/tracking/list-admin/matrix') return { data: { ok: true, stores: [], items: [list] } };
    if (url === '/orders/track/o1') return { data: { order: orderDetail } };
    if (url.endsWith('/replies')) return { data: { ok: true, total: 0, data: [] } };
    return { data: [] };
  });
  http.post.mockImplementation(async (url: string) =>
    url.endsWith('/by-phones')
      ? { data: { status: waStatus, byCustomer: {} } }
      : { data: { ok: true, total: 1, skipped: 1 } }
  );
  http.patch.mockResolvedValue({ data: {} });
}

const renderScreen = () =>
  renderWithProviders(
    <ConfirmProvider>
      <RcsMatrix />
    </ConfirmProvider>
  );

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  serve();
});

describe('reglas de la Matriz', () => {
  it('dice cuánto hace en minutos, horas o días', () => {
    expect(waitingLabel(45)).toBe('45 min');
    expect(waitingLabel(120)).toBe('2 h');
    expect(waitingLabel(135)).toBe('2 h 15 min');
    expect(waitingLabel(3 * 24 * 60 + 20)).toBe('3 días');
  });

  it('avanza un pedido aprobado de pagado a preparación, listo y entregado', () => {
    expect(nextStage('paid')?.to).toBe('preparing');
    expect(nextStage('preparing')?.to).toBe('ready');
    expect(nextStage('ready')?.to).toBe('completed');
    expect(nextStage('completed')).toBeNull();
    expect(nextStage('awaiting_payment')).toBeNull();
  });

  it('reconoce el período elegido y deja pasar un estado que no conoce', () => {
    expect(presetKeyOf(PRESETS[2].range())).toBe('7d');
    expect(presetKeyOf({ from: '2020-01-01', to: '2020-01-02' })).toBe('');
    expect(statusMeta('algo_nuevo')).toEqual({ label: 'algo_nuevo', tone: 'neutral' });
  });

  it('lee la respuesta al WhatsApp: opción, texto libre, enviado o nada', () => {
    const blank = { sentAt: null, sends: 0, option: null, text: '', sentiment: '', summary: '', repliedAt: null };
    expect(waState(undefined)).toBe('unsent');
    expect(waState(blank)).toBe('unsent');
    expect(waState({ ...blank, sentAt: 'x' })).toBe('sent');
    expect(waState({ ...blank, sentAt: 'x', repliedAt: 'y' })).toBe('text');
    expect(waState({ ...blank, option: 2 })).toBe('2');
  });

  it('arma el envío con una fila por persona, sin los que no tienen teléfono', () => {
    const people = groupByPerson([order, list, { ...list, _id: 'l2', customerPhone: '', customerId: 'c3' }] as any);
    const batch = buildSendBatch(people, waStatus as any);

    expect(batch.alreadySent).toBe(1);
    expect(batch.targets).toEqual([
      {
        phone: '+12015550001',
        name: 'Ana Pérez',
        customerId: 'aaaaaaaaaaaaaaaaaaaaaaaa',
        storeSlug: 'super-31',
        storeName: 'Super Supermarket',
        storePhone: '+19735550100',
        storeId: 's1',
      },
      {
        phone: '+12015550002',
        name: 'Luis Gómez',
        customerId: 'bbbbbbbbbbbbbbbbbbbbbbbb',
        storeSlug: 'super-31',
        storeName: 'Super Supermarket',
        storePhone: '+19735550100',
        storeId: 's1',
      },
    ]);
  });
});

describe('pantalla Matriz RCS', () => {
  it('pide pedidos y listas de hoy de todas las tiendas y muestra a las personas', async () => {
    renderScreen();

    expect(screen.getByRole('heading', { level: 1, name: 'Matriz RCS' })).toBeInTheDocument();
    expect(await screen.findByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByText('Luis Gómez')).toBeInTheDocument();

    const today = PRESETS[0].range();
    const params = { params: { from: today.from, to: today.to, store: 'all' } };
    expect(http.get).toHaveBeenCalledWith('/orders/matrix', params);
    expect(http.get).toHaveBeenCalledWith('/tracking/list-admin/matrix', params);

    // Lo que contestó Ana se ve en su fila en cuanto llega el estado del WhatsApp.
    const row = screen.getByText('Ana Pérez').closest('[data-person]') as HTMLElement;
    expect(await within(row).findByText('Va esta semana')).toBeInTheDocument();
    expect(http.post).toHaveBeenCalledWith('/whatsapp-bot/shopper/by-phones', {
      phones: ['+12015550001', '+12015550002'],
      customerIds: ['aaaaaaaaaaaaaaaaaaaaaaaa', 'bbbbbbbbbbbbbbbbbbbbbbbb'],
    });
  });

  it('no envía nada hasta confirmar, y manda la misma lista de destinatarios de siempre', async () => {
    const user = userEvent.setup();
    renderScreen();
    await screen.findByText('Ana Pérez');
    const row = screen.getByText('Ana Pérez').closest('[data-person]') as HTMLElement;
    await within(row).findByText('Va esta semana');

    await user.click(screen.getByRole('button', { name: 'Enviar WhatsApp a todas' }));
    const dialog = await screen.findByRole('dialog');
    expect(http.post).not.toHaveBeenCalledWith('/whatsapp-bot/shopper/send', expect.anything());

    // Ana ya lo recibió: sin marcar la casilla sólo le sale a Luis.
    await user.click(within(dialog).getByRole('button', { name: 'Enviar a 1 persona' }));

    await waitFor(() =>
      expect(http.post).toHaveBeenCalledWith('/whatsapp-bot/shopper/send', {
        targets: [
          expect.objectContaining({ phone: '+12015550001', name: 'Ana Pérez', storeSlug: 'super-31' }),
          expect.objectContaining({ phone: '+12015550002', name: 'Luis Gómez', storeSlug: 'super-31' }),
        ],
        resend: false,
      })
    );
  });

  it('abre la ficha con las formas de contacto y aprueba o cancela el pedido', async () => {
    const user = userEvent.setup();
    renderScreen();
    await user.click(await screen.findByText('Ana Pérez'));

    const panel = await screen.findByRole('presentation');
    expect(within(panel).getByRole('link', { name: 'Escribirle por WhatsApp' })).toHaveAttribute(
      'href',
      'https://wa.me/12015550001'
    );
    expect(within(panel).getByRole('link', { name: 'Llamarle por teléfono' })).toHaveAttribute(
      'href',
      'tel:+12015550001'
    );
    expect(within(panel).getByRole('link', { name: 'Enviarle un mensaje de texto' })).toHaveAttribute(
      'href',
      'sms:+12015550001'
    );
    expect(within(panel).getByRole('button', { name: 'Copiar su número de teléfono' })).toBeInTheDocument();

    await user.click(await within(panel).findByRole('button', { name: 'Aprobar pedido' }));
    await waitFor(() => expect(http.patch).toHaveBeenCalledWith('/orders/o1/review'));

    await user.click(await within(panel).findByRole('button', { name: 'Cancelar pedido' }));
    expect(http.patch).not.toHaveBeenCalledWith('/orders/o1/fulfillment', expect.anything());
    await user.click(await screen.findByRole('button', { name: 'Sí, cancelar el pedido' }));
    await waitFor(() =>
      expect(http.patch).toHaveBeenCalledWith('/orders/o1/fulfillment', { status: 'cancelled' })
    );
  });

  it('marcar como atendida saca a la persona de la lista', async () => {
    const user = userEvent.setup();
    renderScreen();
    const row = (await screen.findByText('Luis Gómez')).closest('[data-person]') as HTMLElement;

    await user.click(within(row).getByRole('button', { name: /Marcar como atendida/ }));

    await waitFor(() => expect(screen.queryByText('Luis Gómez')).not.toBeInTheDocument());
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument();
  });
});

describe('corregir los datos de la persona', () => {
  it('guarda el nombre sin espacios de más y el correo sólo si se escribió', async () => {
    const user = userEvent.setup();
    const onSaved = jest.fn();
    renderWithProviders(
      <ContactEditForm
        customerId="aaaaaaaaaaaaaaaaaaaaaaaa"
        name=""
        onSaved={onSaved}
        onCancel={jest.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByText('Escribe el nombre')).toBeInTheDocument();
    expect(http.patch).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Nombre y apellido'), '  Ana Pérez ');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() =>
      expect(http.patch).toHaveBeenCalledWith('/customers/aaaaaaaaaaaaaaaaaaaaaaaa', { fullName: 'Ana Pérez' })
    );
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith('Ana Pérez'));
  });
});
