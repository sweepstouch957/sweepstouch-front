import { ConfirmProvider } from '@/components/base/confirm';
import { api } from '@/libs/axios';
import { customerClient } from '@/services/customerService';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import AnalisisNumerosModal from './analisis-numeros-modal';
import { emptyMessage } from './customers-directory';
import CustomersPanel from './customers-panel';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));
jest.mock('@/hooks/use-auth', () => ({ useAuth: () => ({ user: { email: 'alguien@tienda.com' } }) }));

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

describe('Panel de clientes', () => {
  const page = {
    data: [
      {
        _id: 'c1',
        firstName: 'Ana',
        lastName: 'Pérez',
        phoneNumber: '5515550167',
        zipCode: '07306',
        createdAt: '2025-08-19T12:00:00Z',
        active: false,
      },
      { _id: 'c2', firstName: '', phoneNumber: '+18625550190', createdAt: '2026-11-02T12:00:00Z', active: true },
    ],
    total: 2,
    page: 1,
    totalPages: 1,
    stats: { total: 200, active: 190, inactive: 10 },
  };

  const renderPanel = () =>
    renderWithProviders(
      <ConfirmProvider>
        <CustomersPanel
          storeId="s1"
          storeName="Tienda"
          slug="tienda"
        />
      </ConfirmProvider>
    );

  beforeEach(() => http.get.mockResolvedValue({ data: page }));

  it('Directorio: acciones de cabecera, números de la base y la tabla', async () => {
    renderPanel();

    expect(screen.getByRole('link', { name: 'Compartir base' })).toHaveAttribute(
      'href',
      '/admin/applications/audience-share?from=s1'
    );
    expect(screen.getByRole('button', { name: 'Exportar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Importar clientes' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Directorio' })).toHaveAttribute('aria-pressed', 'true');

    expect(await screen.findByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByText('Sin nombre')).toBeInTheDocument();
    ['Cliente', 'Teléfono', 'ZIP', 'Desde', 'Campañas'].forEach((name) =>
      expect(screen.getByRole('columnheader', { name })).toBeInTheDocument()
    );
    expect(screen.getByRole('button', { name: 'Todos: 200' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Reciben campañas: 190' })).toBeInTheDocument();
    expect(screen.getByText('95% de la base')).toBeInTheDocument();
    expect(screen.getByLabelText('Campañas de +15515550167')).not.toBeChecked();
    expect(screen.getByLabelText('Campañas de +18625550190')).toBeChecked();
    // Lo que no está en el diseño espera plegado, sin consultar nada.
    expect(screen.getByRole('button', { name: /Más herramientas/ })).toHaveAttribute('aria-expanded', 'false');
    expect(http.get).toHaveBeenCalledTimes(1);
  });

  it('las tarjetas de números filtran en el servidor', async () => {
    renderPanel();
    await userEvent.click(await screen.findByRole('button', { name: 'No reciben: 10' }));

    await waitFor(() =>
      expect(http.get).toHaveBeenLastCalledWith('/customers/store/s1', {
        params: { page: 1, limit: 25, sort: 'recent', active: 'false' },
      })
    );
    expect(screen.getByRole('button', { name: 'No reciben: 10' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('el interruptor no cambia nada hasta confirmar y avisa que aplica en todas las tiendas', async () => {
    http.patch.mockResolvedValue({ data: { matched: 1 } });
    renderPanel();

    await userEvent.click(await screen.findByLabelText('Campañas de +18625550190'));
    expect(await screen.findByText('¿Inactivar este número?')).toBeInTheDocument();
    expect(http.patch).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Inactivar en todas las tiendas' }));
    await waitFor(() => expect(http.patch).toHaveBeenCalledTimes(1));
    expect(http.patch.mock.calls[0][1]).toMatchObject({
      phoneNumber: '+18625550190',
      active: false,
      respectOptOut: true,
    });
  });

  it('Limpieza: los 4 pasos, las opciones y reactivar con la regla de STOP', async () => {
    renderPanel();
    await userEvent.click(screen.getByRole('button', { name: 'Limpieza de la base' }));

    [
      '1 · Elige qué limpiar',
      '2 · Mira a quién afecta',
      '3 · Confirma con el número exacto',
      '4 · Resultado',
    ].forEach((step) => expect(screen.getByText(step)).toBeInTheDocument());
    [
      'Con un archivo',
      'Por fecha u origen',
      'Por errores de entrega',
      'Analizar números',
      'Validar con la operadora',
      'Arreglar formato',
    ].forEach((title) => expect(screen.getByRole('button', { name: new RegExp(`^${title}`) })).toBeInTheDocument());
    expect(screen.getByText(/Quien respondió STOP nunca se reactiva desde aquí/)).toBeInTheDocument();

    // Abrir la herramienta no manda nada: primero explica y pide la vista previa.
    await userEvent.click(screen.getByRole('button', { name: 'Revisar recuperables' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Nunca se reactiva a quien respondió STOP');
    expect(http.post).not.toHaveBeenCalled();
  });
});

describe('Tabla vacía', () => {
  it('distingue no encontrar, un grupo vacío y una base sin clientes', () => {
    expect(emptyMessage('ana', 'all').title).toBe('Nadie coincide con esa búsqueda');
    expect(emptyMessage('ana', 'off').hint).toBe('Prueba con menos letras o sólo los últimos 4 dígitos.');
    expect(emptyMessage('', 'off').title).toBe('No hay nadie en este grupo');
    expect(emptyMessage('', 'all').title).toBe('Todavía no hay clientes');
  });
});
