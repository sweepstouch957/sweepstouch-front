import { welcomeCouponClient } from '@/services/sweepstakes.service';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { renderWithProviders } from 'src/test-utils/render';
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
jest.mock('react-countup', () => ({ __esModule: true, default: ({ end }: any) => end }));
jest.mock('@mui/x-charts/LineChart', () => ({ LineChart: () => null }));
// El dropzone real no aporta al caso: basta con poder "quitar la imagen".
jest.mock('@/components/application-ui/upload/avatar/avatar-upload-logo', () => ({
  __esModule: true,
  default: ({ label, initialUrl, onSelect }: any) => (
    <div>
      <span>{initialUrl ? `imagen:${initialUrl}` : 'sin imagen'}</span>
      <button type="button"
onClick={() => onSelect(null)}>
        Quitar {label}
      </button>
    </div>
  ),
}));

const client = welcomeCouponClient as jest.Mocked<typeof welcomeCouponClient>;

const coupon = {
  active: true,
  welcomeMessage: 'Hola',
  welcomeImageUrl: 'https://img.example/cupon.png',
  title: 'BIENVENIDA',
  discountPercentage: '10%',
};

const titleInput = (container: HTMLElement) =>
  container.querySelector('input[name="title"]') as HTMLInputElement;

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

    await screen.findByText(`imagen:${coupon.welcomeImageUrl}`);
    await userEvent.click(screen.getByRole('button', { name: 'Quitar Subir imagen' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cupón' }));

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
    await userEvent.click(screen.getByLabelText('Activar o pausar el cupón de bienvenida'));

    await screen.findByText('Pausado');
    expect(titleInput(container).value).toBe('BIENVENIDA NUEVO');
    expect(screen.getByText('Tienes cambios sin guardar.')).toBeInTheDocument();
  });

  it('no deja activar con cambios sin guardar (se activaría lo viejo)', async () => {
    client.getConfig.mockResolvedValue({ success: true, config: { ...coupon, active: false } });
    const { container } = renderWithProviders(<WelcomeCouponsPanel storeId="s1" />);

    await screen.findByText('Pausado');
    await userEvent.type(titleInput(container), ' X');
    await userEvent.click(screen.getByLabelText('Activar o pausar el cupón de bienvenida'));

    expect(client.toggleActive).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('Guarda los cambios antes de activar el cupón.');
  });

  it('no guarda un cupón vacío (sin mensaje ni imagen)', async () => {
    client.getConfig.mockRejectedValue({ response: { status: 404 } });
    renderWithProviders(<WelcomeCouponsPanel storeId="s1" />);

    await userEvent.click(await screen.findByRole('button', { name: 'Guardar cupón' }));

    expect(await screen.findByText(/el cupón no puede ir vacío/)).toBeInTheDocument();
    expect(client.upsertConfig).not.toHaveBeenCalled();
  });
});
