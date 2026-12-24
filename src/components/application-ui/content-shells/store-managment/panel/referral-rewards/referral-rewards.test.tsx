import { referralRewardClient } from '@/services/sweepstakes.service';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { renderWithProviders } from 'src/test-utils/render';
import ReferralRewardsPanel from './ReferralRewardsPanel';
import { rewardState } from './constants';

jest.mock('@/services/sweepstakes.service', () => ({
  referralRewardClient: {
    getConfig: jest.fn(),
    programStats: jest.fn(),
    listRewards: jest.fn(),
    upsertConfig: jest.fn(),
    toggleActive: jest.fn(),
  },
}));
jest.mock('@/services/upload.service', () => ({ uploadCampaignImage: jest.fn() }));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));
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

const client = referralRewardClient as jest.Mocked<typeof referralRewardClient>;

const reward = {
  active: false,
  title: '$10 OFF',
  amount: 10,
  minPurchase: 100,
  imageUrl: 'https://img.example/cupon.png',
  referredBonusCoupon: true,
  invitesRequired: 5,
  validDays: 30,
  allowRepeatPhones: true,
};
const metrics = { awarded: 0, redeemed: 0 };

const field = (container: HTMLElement, name: string) =>
  container.querySelector(`input[name="${name}"]`) as HTMLInputElement;

beforeEach(() => {
  jest.clearAllMocks();
  client.programStats.mockResolvedValue({
    ok: true,
    referrers: [],
    totals: { invites: 0, newCustomers: 0, coupons: 0, redeemed: 0 },
  });
  client.listRewards.mockResolvedValue({ success: true, count: 0, data: [] });
  client.upsertConfig.mockImplementation(async (data) => ({ success: true, config: data }));
});

describe('recompensa por referidos', () => {
  it('los números se pueden borrar y volver a escribir (antes saltaban a 5 o 30)', async () => {
    client.getConfig.mockResolvedValue({ success: true, config: reward, metrics });
    const { container } = renderWithProviders(<ReferralRewardsPanel storeId="s1" />);
    await screen.findByText(`imagen:${reward.imageUrl}`);

    const invites = field(container, 'invitesRequired');
    const days = field(container, 'validDays');
    await userEvent.clear(invites);
    expect(invites.value).toBe('');
    await userEvent.type(invites, '3');
    await userEvent.clear(days);
    expect(days.value).toBe('');
    await userEvent.type(days, '45');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar recompensa' }));

    await waitFor(() => expect(client.upsertConfig).toHaveBeenCalledTimes(1));
    expect(client.upsertConfig).toHaveBeenCalledWith(
      expect.objectContaining({ storeId: 's1', invitesRequired: 3, validDays: 45, amount: 10 })
    );
  });

  it('un número vacío no se guarda: avisa en el campo', async () => {
    client.getConfig.mockResolvedValue({ success: true, config: reward, metrics });
    const { container } = renderWithProviders(<ReferralRewardsPanel storeId="s1" />);
    await screen.findByText(`imagen:${reward.imageUrl}`);

    await userEvent.clear(field(container, 'invitesRequired'));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar recompensa' }));

    expect(await screen.findByText('Escribe un número.')).toBeInTheDocument();
    expect(client.upsertConfig).not.toHaveBeenCalled();
  });

  it('quitar la imagen del cupón se guarda', async () => {
    client.getConfig.mockResolvedValue({ success: true, config: reward, metrics });
    renderWithProviders(<ReferralRewardsPanel storeId="s1" />);
    await screen.findByText(`imagen:${reward.imageUrl}`);

    await userEvent.click(screen.getByRole('button', { name: 'Quitar Subir imagen' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar recompensa' }));

    await waitFor(() => expect(client.upsertConfig).toHaveBeenCalledTimes(1));
    expect(client.upsertConfig).toHaveBeenCalledWith(
      expect.objectContaining({ imageUrl: '', title: '$10 OFF' })
    );
  });

  it('tienda sin configuración: no se activa sin guardar primero', async () => {
    client.getConfig.mockResolvedValue({ success: true, config: null, metrics });
    renderWithProviders(<ReferralRewardsPanel storeId="s1" />);

    await userEvent.click(
      await screen.findByLabelText('Activar o pausar la recompensa por referidos')
    );

    expect(client.toggleActive).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith(
      'Primero guarda la recompensa; después la puedes activar.'
    );
  });

  it('activar no borra lo escrito... porque exige guardar antes', async () => {
    client.getConfig.mockResolvedValue({ success: true, config: reward, metrics });
    const { container } = renderWithProviders(<ReferralRewardsPanel storeId="s1" />);
    await screen.findByText(`imagen:${reward.imageUrl}`);

    await userEvent.type(field(container, 'title'), ' HOY');
    await userEvent.click(screen.getByLabelText('Activar o pausar la recompensa por referidos'));

    expect(client.toggleActive).not.toHaveBeenCalled();
    expect(field(container, 'title').value).toBe('$10 OFF HOY');
  });

  it('pausar conserva lo escrito sin guardar', async () => {
    const live = { ...reward, active: true };
    client.getConfig
      .mockResolvedValueOnce({ success: true, config: live, metrics })
      .mockResolvedValue({ success: true, config: reward, metrics });
    client.toggleActive.mockResolvedValue({ success: true, active: false, config: reward });
    const { container } = renderWithProviders(<ReferralRewardsPanel storeId="s1" />);
    await screen.findByText('Activa');

    await userEvent.type(field(container, 'title'), ' HOY');
    await userEvent.click(screen.getByLabelText('Activar o pausar la recompensa por referidos'));

    await screen.findByText('Pausada');
    expect(field(container, 'title').value).toBe('$10 OFF HOY');
  });
});

describe('estado de un cupón emitido', () => {
  it('un pendiente ya vencido se muestra vencido, no pendiente', () => {
    expect(rewardState({ status: 'pending', expiresAt: '2020-01-01T00:00:00Z' })).toBe('expired');
    expect(rewardState({ status: 'pending', expiresAt: '2999-01-01T00:00:00Z' })).toBe('pending');
    expect(rewardState({ status: 'redeemed', expiresAt: '2020-01-01T00:00:00Z' })).toBe('redeemed');
  });
});
