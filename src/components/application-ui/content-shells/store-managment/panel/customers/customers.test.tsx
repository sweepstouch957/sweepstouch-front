import { ConfirmProvider } from '@/components/base/confirm';
import { api } from '@/libs/axios';
import { customerClient } from '@/services/customerService';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import AnalisisNumerosModal from './analisis-numeros-modal';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

const http = api as jest.Mocked<typeof api>;

beforeEach(() => jest.clearAllMocks());

describe('Importar clientes', () => {
  it('si se corta a la mitad devuelve lo que entró y lo que faltó (antes no decía nada)', async () => {
    const rows = Array.from({ length: 600 }, (_, i) => ({ phone: `555000${i}` }));
    http.post
      .mockResolvedValueOnce({ data: { total: 500, inserted: 480, updated: 20, failed: 0, errors: [] } })
      .mockRejectedValueOnce({ response: { data: { error: 'timeout' } } });

    const result = await customerClient.importCustomers('s1', rows);

    expect(result.inserted).toBe(480);
    expect(result.interrupted).toEqual({ sent: 500, pending: 100, reason: 'timeout' });
  });

  it('si falla el primer lote es un error: no se guardó nada', async () => {
    http.post.mockRejectedValueOnce(new Error('sin red'));
    await expect(customerClient.importCustomers('s1', [{ phone: '1' }])).rejects.toThrow('sin red');
  });
});

describe('Interruptor de la fila', () => {
  it('pide al backend respetar las bajas (STOP) y manda una nota para la bitácora', async () => {
    http.patch.mockResolvedValue({ data: { matched: 1 } });
    await customerClient.setCustomerActiveByPhone('+15551234567', true);
    const [url, body] = http.patch.mock.calls[0] as [string, any];
    expect(url).toBe('/customers/by-phone');
    expect(body).toMatchObject({ phoneNumber: '+15551234567', active: true, respectOptOut: true });
    expect(body.comments).toMatch(/^\[PANEL\] Activado manualmente/);
  });

  it('un número dado de baja con STOP no se reactiva: el rechazo llega tal cual', async () => {
    const refused = {
      response: { status: 409, data: { code: 'opted_out', error: 'Este número se dio de baja respondiendo STOP.' } },
    };
    http.patch.mockRejectedValue(refused);
    await expect(customerClient.setCustomerActiveByPhone('+15551234567', true)).rejects.toBe(refused);
  });
});

describe('Analizar números', () => {
  const analysis = {
    dryRun: true,
    windowDays: 90,
    minFailures: 3,
    totals: { optout: 2, invalid: 1, recurrent: 0, watch: 4 },
    rows: [],
  };

  it('«Quitar de la tienda (N)» no quita nada hasta confirmar con el número', async () => {
    const analizar = jest
      .spyOn(customerClient, 'analizarPhones')
      .mockResolvedValueOnce(analysis as any)
      .mockResolvedValueOnce({ dryRun: false, matched: 3, updated: 3 } as any);

    renderWithProviders(
      <ConfirmProvider>
        <AnalisisNumerosModal
          storeId="s1"
          onClose={jest.fn()}
        />
      </ConfirmProvider>
    );

    await userEvent.click(screen.getByRole('button', { name: 'Analizar' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Quitar de la tienda (3)' }));

    // Un clic sólo abre la confirmación: todavía no se llamó al backend para quitar.
    expect(await screen.findByText('¿Quitar 3 números de esta tienda?')).toBeInTheDocument();
    expect(analizar).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole('button', { name: 'Quitar 3' }));
    await waitFor(() => expect(analizar).toHaveBeenCalledTimes(2));
    expect(analizar.mock.calls[1][0]).toMatchObject({
      storeId: 's1',
      dryRun: false,
      windowDays: 90,
      minFailures: 3,
      classes: ['optout', 'invalid', 'recurrent'],
    });
  });
});
