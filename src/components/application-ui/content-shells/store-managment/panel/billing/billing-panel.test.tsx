import { billingService } from '@/services/billing.service';
import { qboService } from '@/services/qbo.service';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import { invoiceState } from './constants';
import { debtByAge, overdueLabel, sinceLabel } from './debt-age';
import { StoreBillingPanel } from './StoreBillingPanel';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

/** YYYY-MM-DD de hace `n` días, como manda las fechas QuickBooks. */
const daysBack = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
};

const qboInvoice = (qboId: string, age: number, balance: number) => ({
  qboId,
  docNumber: qboId,
  txnDate: daysBack(age),
  dueDate: null,
  total: balance,
  balance,
  paid: 0,
  status: 'open',
  daysOverdue: age,
});

let proposals: jest.SpyInstance;

beforeEach(() => {
  jest.spyOn(billingService, 'getStoreBalance').mockResolvedValue({
    data: {
      ok: true,
      storeId: 's1',
      balance: { totalInvoiced: 300, totalPaid: 100, totalPending: 200, maxDaysOverdue: 3 },
      invoices: [{ _id: 'i1', paid: 100, pending: 200, daysOverdue: 3 }],
    },
  } as any);
  jest.spyOn(billingService, 'listStoreInvoices').mockResolvedValue({
    data: {
      ok: true,
      invoices: [
        {
          _id: 'i1',
          invoiceNumber: '1287',
          items: [{ description: 'Campañas dic' }],
          total: 300,
          currency: 'USD',
          status: 'partial',
          createdAt: '2026-12-01T15:00:00.000Z',
          qboId: 'q1',
        },
      ],
    },
  } as any);
  jest.spyOn(billingService, 'listStorePayments').mockResolvedValue({
    data: {
      ok: true,
      payments: [
        {
          _id: 'p1',
          invoice: 'i1',
          amount: 100,
          currency: 'USD',
          method: 'check',
          createdAt: '2026-12-02T15:00:00.000Z',
        },
      ],
    },
  } as any);
  jest.spyOn(qboService, 'storeDetail').mockResolvedValue({
    ok: true,
    linked: true,
    storeId: 's1',
    storeName: 'Tienda',
    qboCustomerId: 'c1',
    balance: 480,
    openInvoices: 2,
    maxDaysOverdue: 30,
    aging: { current: 0, d1_30: 480, d31_60: 0, d61_90: 0, d90plus: 0 },
    lastPayment: { qboId: 'qp1', date: '2026-12-02', amount: 125, note: null },
    invoices: [qboInvoice('10', 3, 180), qboInvoice('11', 30, 300)],
    payments: [],
  } as any);
  proposals = jest
    .spyOn(qboService, 'linkCustomers')
    .mockResolvedValue({ proposals: [] } as any);
});

afterEach(() => jest.restoreAllMocks());

const panel = (initialTab?: 'resumen' | 'facturas' | 'tarifas' | 'qb') =>
  renderWithProviders(
    <StoreBillingPanel
      storeId="s1"
      storeName="Tienda"
      initialTab={initialTab}
    />
  );

const tab = (name: string) => screen.getByRole('button', { name });

describe('Facturación: las cuatro pestañas', () => {
  it('Resumen dice lo que debe hoy según QuickBooks y qué tan vieja es la deuda', async () => {
    panel();
    const debt = await screen.findByRole('region', { name: 'Debe hoy' });
    expect(within(debt).getByText('$480.00')).toBeInTheDocument();
    expect(
      within(debt).getByText('2 facturas abiertas · la más vieja tiene 5 semanas')
    ).toBeInTheDocument();
    expect(within(debt).getByText('Atraso: 4+ semanas')).toBeInTheDocument();
    expect(within(debt).getByText(/Último pago: \$125\.00 · 2 dic/)).toBeInTheDocument();
    // $180 es de esta semana; $300 lleva más de cuatro.
    expect(screen.getByText('$180.00')).toBeInTheDocument();
    expect(screen.getByText('$300.00')).toBeInTheDocument();
    expect(screen.getByText('Conectada a QuickBooks')).toBeInTheDocument();
  });

  it('sin conexión con QuickBooks muestra lo registrado aquí y lo dice', async () => {
    jest.spyOn(qboService, 'storeDetail').mockResolvedValue({
      ok: true,
      linked: false,
      reason: 'not_linked',
    });
    panel();
    const debt = await screen.findByRole('region', { name: 'Debe hoy' });
    expect(within(debt).getByText('$200.00')).toBeInTheDocument();
    expect(within(debt).getByText(/no está conectada a QuickBooks/)).toBeInTheDocument();
    expect(screen.getByText('Sin conectar a QuickBooks')).toBeInTheDocument();
  });

  it('QuickBooks sólo consulta al abrirse, y los candidatos sólo al pedir cambiar de cliente', async () => {
    panel();
    await screen.findByRole('region', { name: 'Debe hoy' });
    expect(proposals).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Ver conexión' }));
    expect(tab('QuickBooks')).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByText('Zona de cuidado')).toBeInTheDocument();
    expect(proposals).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Cambiar de cliente' }));
    await waitFor(() => expect(proposals).toHaveBeenCalledTimes(1));
  });

  it('Facturas y pagos: la tabla del diseño con su total pendiente y a qué se aplicó cada pago', async () => {
    panel('facturas');
    const invoices = (await screen.findAllByRole('table'))[0];
    expect(
      within(invoices)
        .getAllByRole('columnheader')
        .map((th) => th.textContent)
    ).toEqual(['Factura', 'Fecha', 'Origen', 'Total', 'Pagado', 'Pendiente', 'Estado', 'Acciones']);
    expect(within(invoices).getByText('#1287 · Campañas dic')).toBeInTheDocument();
    expect(within(invoices).getByText('Vencida · pago parcial')).toBeInTheDocument();
    expect(within(invoices).getByText('Total pendiente')).toBeInTheDocument();

    const payments = screen.getAllByRole('table')[1];
    expect(within(payments).getByText('#1287 · Campañas dic')).toBeInTheDocument();
    expect(within(payments).getByText('Cheque')).toBeInTheDocument();
  });

  it('Tarifas no pierde lo escrito al cambiar de pestaña, y la pestaña lo avisa', async () => {
    panel('tarifas');
    await userEvent.type(screen.getByLabelText('Precio por SMS'), '0.02');
    await userEvent.click(tab('Resumen'));
    expect(tab('Tarifas · sin guardar')).toBeInTheDocument();
    await userEvent.click(tab('Tarifas · sin guardar'));
    expect(screen.getByLabelText('Precio por SMS')).toHaveValue('0.02');
  });
});

describe('la edad de la deuda', () => {
  const now = new Date(2026, 11, 23);

  it('reparte cada factura abierta en su semana y dice cuál es la más vieja', () => {
    const aged = debtByAge(
      [
        { amount: 100, date: '2026-12-20' },
        { amount: 50, date: '2026-12-10' },
        { amount: 30, date: '2026-12-05T12:00:00.000Z' },
        { amount: 20, date: '2026-11-01' },
        { amount: 0, date: '2020-01-01' },
      ],
      now
    );
    expect(aged.amounts).toEqual([100, 50, 30, 20]);
    expect(aged.total).toBe(200);
    expect(aged.oldest).toBe('8 semanas');
  });

  it('sin facturas abiertas no hay "más vieja"', () => {
    expect(debtByAge([], now)).toEqual({ amounts: [0, 0, 0, 0], total: 0, oldest: null });
  });

  it('el atraso se dice en semanas y se corta en 4+', () => {
    expect(overdueLabel(0).label).toBe('Al día');
    expect(overdueLabel(7).label).toBe('Atraso: 1 semana');
    expect(overdueLabel(8).label).toBe('Atraso: 2 semanas');
    expect(overdueLabel(22)).toEqual({ label: 'Atraso: 4+ semanas', tone: 'error' });
  });

  it('"actualizado hace…" en minutos, horas y días', () => {
    const at = 1_000_000_000;
    expect(sinceLabel(at, at + 20_000)).toBe('hace un momento');
    expect(sinceLabel(at, at + 12 * 60_000)).toBe('hace 12 min');
    expect(sinceLabel(at, at + 3 * 3_600_000)).toBe('hace 3 h');
    expect(sinceLabel(at, at + 24 * 3_600_000)).toBe('hace 1 día');
  });
});

describe('el estado de una factura', () => {
  it('abierta o vencida según el atraso; pagada y cancelada no vencen', () => {
    expect(invoiceState({ status: 'open', daysOverdue: 0 }).label).toBe('Abierta');
    expect(invoiceState({ status: 'open', daysOverdue: 4 }).label).toBe('Vencida');
    expect(invoiceState({ status: 'partial' }).label).toBe('Pago parcial');
    expect(invoiceState({ status: 'partial', daysOverdue: 4 }).label).toBe('Vencida · pago parcial');
    expect(invoiceState({ status: 'paid', daysOverdue: 4 }).label).toBe('Pagada');
    expect(invoiceState({ status: 'cancelled', daysOverdue: 4 }).label).toBe('Cancelada');
  });
});
