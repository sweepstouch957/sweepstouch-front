import { ConfirmProvider } from '@/components/base/confirm';
import { api } from '@/libs/axios';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import { RequestCard } from './request-card';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

const http = api as jest.Mocked<typeof api>;

const row = {
  _id: 'o1',
  orderNumber: '#ORD-1',
  createdAt: '2026-12-24T15:00:00Z',
  pickupAt: '2026-12-24T20:00:00Z',
  storeId: 's1',
  storeSlug: 'super-31',
  storeName: 'Super Supermarket',
  storePhone: '',
  customerId: 'c1',
  customerName: 'Ana Pérez',
  customerPhone: '+12015550001',
  fulfillmentStatus: 'paid',
  paymentStatus: 'succeeded',
  deliveryMethod: 'pickup',
  address: '',
  itemCount: 2,
  subtotalCents: 2500,
  refundTotalCents: 0,
} as any;

const detail = {
  _id: 'o1',
  orderNumber: '#ORD-1',
  createdAt: row.createdAt,
  fulfillmentStatus: 'paid',
  paymentStatus: 'succeeded',
  reviewed: true,
  pickupAt: row.pickupAt,
  pickupConfirmed: false,
  subtotalCents: 2500,
  refundTotalCents: 0,
  items: [
    { name: 'Arroz 5 lb', quantity: 1, lineCents: 1500 },
    { name: 'Frijol negro', quantity: 2, lineCents: 1000 },
  ],
};

function renderCard(order: object, onChanged = jest.fn()) {
  http.get.mockResolvedValue({ data: { order } });
  http.patch.mockResolvedValue({ data: {} });
  http.post.mockResolvedValue({ data: {} });
  renderWithProviders(
    <ConfirmProvider>
      <RequestCard
        row={row}
        expanded
        onToggle={jest.fn()}
        onChanged={onChanged}
      />
    </ConfirmProvider>
  );
  return onChanged;
}

beforeEach(() => jest.clearAllMocks());

describe('acciones de un pedido', () => {
  it('pide el detalle del pedido abierto y lo avanza al paso siguiente', async () => {
    const user = userEvent.setup();
    const onChanged = renderCard(detail);

    await user.click(await screen.findByRole('button', { name: 'Empezar a preparar' }));

    expect(http.get).toHaveBeenCalledWith('/orders/track/o1');
    await waitFor(() =>
      expect(http.patch).toHaveBeenCalledWith('/orders/o1/fulfillment', { status: 'preparing' })
    );
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    // Ya aprobado: no vuelve a ofrecer aprobarlo.
    expect(screen.queryByRole('button', { name: 'Aprobar pedido' })).not.toBeInTheDocument();
  });

  it('confirma la hora de recogida', async () => {
    const user = userEvent.setup();
    renderCard(detail);

    await user.click(await screen.findByRole('button', { name: 'Confirmar hora de recogida' }));

    await waitFor(() => expect(http.patch).toHaveBeenCalledWith('/orders/o1/pickup-confirm'));
  });

  it('quita un producto que no había sólo después de confirmar', async () => {
    const user = userEvent.setup();
    renderCard(detail);

    await user.click((await screen.findAllByRole('button', { name: 'No había' }))[1]);
    expect(http.patch).not.toHaveBeenCalled();
    await user.click(await screen.findByRole('button', { name: 'No había, devolver el dinero' }));

    await waitFor(() => expect(http.patch).toHaveBeenCalledWith('/orders/o1/items/1/unavailable'));
  });

  it('marca un producto como agotado en la tienda sólo después de confirmar', async () => {
    const user = userEvent.setup();
    renderCard(detail);

    await user.click(
      (await screen.findAllByRole('button', { name: /Se acabó en la tienda/ }))[0]
    );
    expect(http.post).not.toHaveBeenCalled();
    await user.click(await screen.findByRole('button', { name: 'Sí, se acabó' }));

    await waitFor(() =>
      expect(http.post).toHaveBeenCalledWith('/circulars/store/super-31/out-of-stock', {
        name: 'Arroz 5 lb',
        available: false,
      })
    );
  });

  it('un pedido sin pagar se puede dar por pagado en la tienda, y no ofrece devolver productos', async () => {
    const user = userEvent.setup();
    renderCard({ ...detail, fulfillmentStatus: 'awaiting_payment', reviewed: false, pickupAt: null });

    await user.click(await screen.findByRole('button', { name: 'Ya pagó en la tienda' }));

    await waitFor(() => expect(http.post).toHaveBeenCalledWith('/orders/o1/pay-in-store'));
    expect(screen.queryByRole('button', { name: 'No había' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Aprobar pedido' })).not.toBeInTheDocument();
  });
});
