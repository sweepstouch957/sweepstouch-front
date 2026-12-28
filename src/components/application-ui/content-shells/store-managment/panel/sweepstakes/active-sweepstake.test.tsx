import { sweepstakesClient } from '@/services/sweepstakes.service';
import { QueryClient } from '@tanstack/react-query';
import { fireEvent, screen } from '@testing-library/react';
import { renderWithProviders } from 'src/test-utils/render';
import { ActiveSweepstakeCard } from './ActiveSweepstakeCard';

jest.mock('@/services/sweepstakes.service', () => ({
  sweepstakesClient: { getSweepstakeByStoreId: jest.fn(), reasignSweepstake: jest.fn() },
}));
jest.mock('@/hooks/fetching/sweepstakes/useSweepstakes', () => ({
  useSweepstakes: () => ({ data: [{ id: 'sw2', name: 'Sorteo B' }], isLoading: false }),
}));
jest.mock('@/components/base/confirm', () => ({ useConfirm: () => jest.fn() }));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));

const getActive = sweepstakesClient.getSweepstakeByStoreId as jest.Mock;

// El hook reintenta los fallos que no son 404: sin espera entre intentos para no alargar el test.
const fastClient = () =>
  new QueryClient({ defaultOptions: { queries: { retryDelay: 0, gcTime: Infinity } } });

describe('sorteo activo de la tienda', () => {
  beforeEach(() => jest.clearAllMocks());

  it('si la carga falla (500) muestra el error y NO ofrece "Asignar"', async () => {
    getActive.mockRejectedValue({ response: { status: 500 } });
    renderWithProviders(<ActiveSweepstakeCard storeId="s1" />, { client: fastClient() });

    expect(await screen.findByText(/No se pudo cargar el sorteo de esta tienda/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Asignar' })).not.toBeInTheDocument();
    expect(screen.queryByText('No hay un sorteo activo')).not.toBeInTheDocument();
  });

  it('un 404 sí es "sin sorteo": ofrece asignar uno', async () => {
    getActive.mockRejectedValue({ response: { status: 404 } });
    renderWithProviders(<ActiveSweepstakeCard storeId="s1" />, { client: fastClient() });

    expect(await screen.findByText('No hay un sorteo activo')).toBeInTheDocument();
    // Deshabilitado hasta elegir un sorteo.
    expect(screen.getByRole('button', { name: 'Asignar' })).toBeDisabled();
    expect(getActive).toHaveBeenCalledTimes(1);
  });

  it('con sorteo muestra nombre, fechas y participantes, y deja editarlo', async () => {
    getActive.mockResolvedValue({
      id: 'sw1',
      name: 'Sorteo A',
      participants: 3218,
      startDate: '2026-12-01T12:00:00',
      endDate: '2026-12-31T12:00:00',
    });
    renderWithProviders(<ActiveSweepstakeCard storeId="s1" />, { client: fastClient() });

    expect(await screen.findByText('Sorteo A')).toBeInTheDocument();
    expect(screen.getByText('Sorteo activo')).toBeInTheDocument();
    expect(
      screen.getByText('Del 1 dic 2026 al 31 dic 2026 · 3,218 participantes')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Editar sorteo' })).toHaveAttribute(
      'href',
      expect.stringContaining('sw1')
    );
    expect(screen.queryByRole('button', { name: 'Asignar' })).not.toBeInTheDocument();
  });

  it('"Cambiar de sorteo" despliega el buscador, y no deja cambiar sin elegir uno', async () => {
    getActive.mockResolvedValue({ id: 'sw1', name: 'Sorteo A', participants: 12 });
    renderWithProviders(<ActiveSweepstakeCard storeId="s1" />, { client: fastClient() });

    const toggle = await screen.findByRole('button', { name: 'Cambiar de sorteo' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByLabelText('Sorteo nuevo para esta tienda')).not.toBeInTheDocument();

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText('Sorteo nuevo para esta tienda')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cambiar sorteo' })).toBeDisabled();
    expect(sweepstakesClient.reasignSweepstake).not.toHaveBeenCalled();
  });
});
