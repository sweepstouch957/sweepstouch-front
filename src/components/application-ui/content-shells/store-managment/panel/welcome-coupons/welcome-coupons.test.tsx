import { welcomeCouponClient } from '@/services/sweepstakes.service';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { renderWithProviders } from 'src/test-utils/render';
import { couponConditions, fromDollars, fromPercent, toDollars, toPercent } from './constants';
import WelcomeCouponsPanel from './WelcomeCouponsPanel';

jest.mock('@/services/sweepstakes.service', () => ({
  welcomeCouponClient: {
    getConfig: jest.fn(),
    getMetrics: jest.fn(),
    upsertConfig: jest.fn(),
    toggleActive: jest.fn(),
  },
}));
jest.mock('@/services/upload.service', () => ({ uploadCampaignImage: jest.fn() }));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));
jest.mock('@mui/x-charts/LineChart', () => ({ LineChart: () => null }));

const client = welcomeCouponClient as jest.Mocked<typeof welcomeCouponClient>;

const coupon = {
  active: true,
  welcomeMessage: 'Hola',
  welcomeImageUrl: 'https://img.example/cupon.png',
  title: 'BIENVENIDA',
  discountPercentage: '10%',
};

const input = (container: HTMLElement, name: string) =>
  container.querySelector(`input[name="${name}"]`) as HTMLInputElement;
const titleInput = (container: HTMLElement) => input(container, 'title');

beforeEach(() => {
  jest.clearAllMocks();
  client.getMetrics.mockResolvedValue({
    success: true,
    metrics: { totalWelcomeSent: 0, totalNewCustomers: 0, totalExisting: 0, dailyTrend: [] },
  });
});

describe('cupón de bienvenida', () => {
  it('quitar la imagen se guarda (antes volvía la imagen vieja)', async () => {
    client.getConfig.mockResolvedValue({ success: true, config: coupon });
    client.upsertConfig.mockResolvedValue({
      success: true,
      config: { ...coupon, welcomeImageUrl: '' },
    });
    renderWithProviders(<WelcomeCouponsPanel storeId="s1" />);

    await userEvent.click(await screen.findByRole('button', { name: 'Quitar imagen del cupón' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(client.upsertConfig).toHaveBeenCalledTimes(1));
    expect(client.upsertConfig).toHaveBeenCalledWith(
      expect.objectContaining({
        storeId: 's1',
        active: true,
        welcomeMessage: 'Hola',
        welcomeImageUrl: '',
      })
    );
  });

  it('pausar no borra lo escrito sin guardar', async () => {
    client.getConfig
      .mockResolvedValueOnce({ success: true, config: coupon })
      .mockResolvedValue({ success: true, config: { ...coupon, active: false } });
    client.toggleActive.mockResolvedValue({
      success: true,
      active: false,
      config: { ...coupon, active: false },
    });
    const { container } = renderWithProviders(<WelcomeCouponsPanel storeId="s1" />);

    await screen.findByText('Activo');
    await userEvent.type(titleInput(container), ' NUEVO');
    await userEvent.click(screen.getByRole('button', { name: 'Pausar' }));

    await screen.findByText('En pausa');
    expect(titleInput(container).value).toBe('BIENVENIDA NUEVO');
    expect(screen.getByText('Tienes cambios sin guardar.')).toBeInTheDocument();
  });

  it('no deja activar con cambios sin guardar (se activaría lo viejo)', async () => {
    client.getConfig.mockResolvedValue({ success: true, config: { ...coupon, active: false } });
    const { container } = renderWithProviders(<WelcomeCouponsPanel storeId="s1" />);

    await screen.findByText('En pausa');
    await userEvent.type(titleInput(container), ' X');
    await userEvent.click(screen.getByRole('button', { name: 'Activar' }));

    expect(client.toggleActive).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('Guarda los cambios antes de activar el cupón.');
  });

  it('no guarda un cupón vacío (sin mensaje ni imagen)', async () => {
    client.getConfig.mockRejectedValue({ response: { status: 404 } });
    renderWithProviders(<WelcomeCouponsPanel storeId="s1" />);

    await userEvent.click(await screen.findByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText(/el cupón no puede ir vacío/)).toBeInTheDocument();
    expect(client.upsertConfig).not.toHaveBeenCalled();
  });

  it('descuento y compra mínima se escriben en número y se guardan como los lee el cliente', async () => {
    client.getConfig.mockResolvedValue({
      success: true,
      config: { ...coupon, minPurchaseAmount: '$80' },
    });
    client.upsertConfig.mockImplementation(async (data: any) => ({ success: true, config: data }));
    const { container } = renderWithProviders(<WelcomeCouponsPanel storeId="s1" />);

    await screen.findByText('Activo');
    expect(input(container, 'discountPercentage').value).toBe('10');
    expect(input(container, 'minPurchaseAmount').value).toBe('80');

    await userEvent.clear(input(container, 'discountPercentage'));
    await userEvent.type(input(container, 'discountPercentage'), '15');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(client.upsertConfig).toHaveBeenCalledTimes(1));
    expect(client.upsertConfig).toHaveBeenCalledWith(
      expect.objectContaining({ discountPercentage: '15%', minPurchaseAmount: '$80' })
    );
  });

  it('"Así le llega" muestra el cupón mientras se escribe', async () => {
    client.getConfig.mockResolvedValue({
      success: true,
      config: { ...coupon, minPurchaseAmount: '$80', terms: 'Un cupón por cliente.' },
    });
    const { container } = renderWithProviders(<WelcomeCouponsPanel storeId="s1" />);

    const preview = await screen.findByRole('complementary', { name: 'Así le llega' });
    expect(preview).toHaveTextContent('10% OFF');
    expect(preview).toHaveTextContent('En compras de $80 o más');
    expect(preview).toHaveTextContent('Un cupón por cliente.');

    await userEvent.type(titleInput(container), ' HOY');
    expect(preview).toHaveTextContent('BIENVENIDA HOY');
  });

  it('el resumen muestra los números reales del cupón', async () => {
    client.getConfig.mockResolvedValue({ success: true, config: coupon });
    client.getMetrics.mockResolvedValue({
      success: true,
      metrics: { totalWelcomeSent: 412, totalNewCustomers: 287, totalExisting: 125, dailyTrend: [] },
    });
    renderWithProviders(<WelcomeCouponsPanel storeId="s1" />);

    expect(await screen.findByText('412')).toBeInTheDocument();
    expect(screen.getByText('287')).toBeInTheDocument();
    expect(screen.getByText('125')).toBeInTheDocument();
  });

  it('si los números no cargan no se pinta un cero que parezca real', async () => {
    client.getConfig.mockResolvedValue({ success: true, config: coupon });
    client.getMetrics.mockRejectedValue(new Error('caído'));
    renderWithProviders(<WelcomeCouponsPanel storeId="s1" />);

    expect(
      await screen.findByText('No se pudieron cargar los números del cupón.', {}, { timeout: 8000 })
    ).toBeInTheDocument();
    expect(screen.getAllByText('—')).toHaveLength(3);
  }, 12000);
});

describe('descuento y compra mínima: del texto guardado al número del formulario', () => {
  it('quita y pone el símbolo sólo cuando es un número', () => {
    expect(fromPercent('10%')).toBe('10');
    expect(toPercent('10')).toBe('10%');
    expect(fromDollars('$80')).toBe('80');
    expect(toDollars('80')).toBe('$80');
  });

  it('un texto libre de antes se deja como está', () => {
    expect(fromPercent('2x1')).toBe('2x1');
    expect(toPercent('2x1')).toBe('2x1');
    expect(fromDollars('$80 o más')).toBe('$80 o más');
    expect(toDollars('$80 o más')).toBe('$80 o más');
    expect(fromPercent(undefined)).toBe('');
  });

  it('arma la línea de condiciones del cupón', () => {
    expect(couponConditions({ minPurchaseAmount: '80', validUntil: '2026-12-31' })).toBe(
      'En compras de $80 o más · hasta el 31 dic'
    );
    expect(couponConditions({ minPurchaseAmount: '', validUntil: '2026-12-31' })).toBe(
      'Válido hasta el 31 dic'
    );
    expect(couponConditions({ minPurchaseAmount: '$80 o más', validUntil: '' })).toBe(
      'Compra mínima: $80 o más'
    );
    expect(couponConditions({ minPurchaseAmount: '', validUntil: '' })).toBe('');
  });
});
