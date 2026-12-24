import { billingService } from '@/services/billing.service';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderHookWithClient, renderWithProviders } from 'src/test-utils/render';
import { NewInvoiceDialog } from './NewInvoiceDialog';
import { RegisterPaymentDialog } from './RegisterPaymentDialog';
import { invoicePending, useCreateInvoice, useRegisterPayment } from './use-store-billing';

jest.mock('@/services/billing.service', () => {
  const actual = jest.requireActual('@/services/billing.service');
  return {
    ...actual,
    billingService: {
      ...actual.billingService,
      createStoreInvoice: jest.fn(),
      registerStorePayment: jest.fn(),
    },
  };
});

const svc = billingService as jest.Mocked<typeof billingService>;

beforeEach(() => jest.clearAllMocks());

describe('lo pendiente de una factura', () => {
  it('es total menos lo pagado (antes era siempre el total)', () => {
    expect(invoicePending({ status: 'partial', total: 100, qboBalance: null } as any, 40)).toBe(60);
  });
  it('pagada = 0, cancelada = no aplica', () => {
    expect(invoicePending({ status: 'paid', total: 100 } as any, 0)).toBe(0);
    expect(invoicePending({ status: 'cancelled', total: 100 } as any, 0)).toBeNull();
  });
  it('QuickBooks manda si su saldo es menor', () => {
    expect(invoicePending({ status: 'open', total: 100, qboBalance: 10 } as any, 0)).toBe(10);
  });
});

describe('guardar refresca la pantalla', () => {
  it('crear factura invalida saldo, facturas y pagos de la tienda', async () => {
    svc.createStoreInvoice.mockResolvedValue({ data: {} } as any);
    const { result, client } = renderHookWithClient(() => useCreateInvoice('s1'));
    const spy = jest.spyOn(client, 'invalidateQueries');
    await act(() => result.current.mutateAsync({ total: 10, subtotal: 10 } as any));
    const keys = spy.mock.calls.map(([f]) => JSON.stringify((f as any).queryKey));
    expect(keys).toEqual(
      expect.arrayContaining([
        JSON.stringify(['billing', 'store-balance', 's1']),
        JSON.stringify(['billing', 'store-invoices', 's1']),
        JSON.stringify(['billing', 'store-payments', 's1']),
      ])
    );
  });

  it('registrar pago también invalida', async () => {
    svc.registerStorePayment.mockResolvedValue({ data: {} } as any);
    const { result, client } = renderHookWithClient(() => useRegisterPayment('s1'));
    const spy = jest.spyOn(client, 'invalidateQueries');
    await act(() => result.current.mutateAsync({ payload: { amount: 5 } as any }));
    expect(spy).toHaveBeenCalled();
  });
});

describe('Nueva factura', () => {
  it('no se puede duplicar: un solo envío aunque hagan doble clic', async () => {
    let resolve: (v: any) => void = () => {};
    svc.createStoreInvoice.mockImplementation(() => new Promise((r) => (resolve = r)));
    const onClose = jest.fn();
    renderWithProviders(
      <NewInvoiceDialog
        storeId="s1"
        onClose={onClose}
      />
    );
    await userEvent.type(screen.getByLabelText('Descripción'), 'Campañas dic');
    await userEvent.type(screen.getByLabelText('Monto'), '120');
    const submit = screen.getByRole('button', { name: 'Crear factura' });
    await userEvent.click(submit);
    // Mientras guarda el botón queda apagado: un segundo clic no hace nada.
    expect(screen.getByRole('button', { name: 'Creando…' })).toBeDisabled();
    expect(svc.createStoreInvoice).toHaveBeenCalledTimes(1);
    await act(async () => resolve({ data: {} }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('sin monto no guarda y lo dice', async () => {
    renderWithProviders(
      <NewInvoiceDialog
        storeId="s1"
        onClose={jest.fn()}
      />
    );
    await userEvent.type(screen.getByLabelText('Descripción'), 'X');
    await userEvent.click(screen.getByRole('button', { name: 'Crear factura' }));
    expect(await screen.findByText('Escribe el monto')).toBeInTheDocument();
    expect(svc.createStoreInvoice).not.toHaveBeenCalled();
  });
});

describe('Registrar pago', () => {
  it('bloquea un pago mayor que lo pendiente', async () => {
    renderWithProviders(
      <RegisterPaymentDialog
        storeId="s1"
        invoice={{ _id: 'inv1', invoiceNumber: 7, currency: 'USD', pending: 50, paid: 0 } as any}
        onClose={jest.fn()}
      />
    );
    await userEvent.type(screen.getByLabelText(/Monto/), '80');
    await userEvent.click(screen.getByRole('button', { name: /Registrar/ }));
    expect(await screen.findByText(/No puede ser mayor que lo pendiente/)).toBeInTheDocument();
    expect(svc.registerStorePayment).not.toHaveBeenCalled();
  });
});
