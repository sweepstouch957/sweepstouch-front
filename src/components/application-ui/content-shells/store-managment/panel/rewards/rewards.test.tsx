import { referralRewardClient, welcomeCouponClient } from '@/services/sweepstakes.service';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import RewardsPanel from './RewardsPanel';

jest.mock('@/services/sweepstakes.service', () => ({
  welcomeCouponClient: {
    getConfig: jest.fn(),
    getMetrics: jest.fn(),
    upsertConfig: jest.fn(),
    toggleActive: jest.fn(),
  },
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
jest.mock('@mui/x-charts/LineChart', () => ({ LineChart: () => null }));

const coupons = welcomeCouponClient as jest.Mocked<typeof welcomeCouponClient>;
const referrals = referralRewardClient as jest.Mocked<typeof referralRewardClient>;

const couponTitle = () => document.querySelector('input[name="title"]') as HTMLInputElement;
const tab = (name: string) => screen.getByRole('button', { name });

beforeEach(() => {
  jest.clearAllMocks();
  coupons.getConfig.mockResolvedValue({
    success: true,
    config: { active: true, welcomeMessage: 'Hola', welcomeImageUrl: '', title: 'BIENVENIDA' },
  });
  coupons.getMetrics.mockResolvedValue({
    success: true,
    metrics: { totalWelcomeSent: 0, totalNewCustomers: 0, totalExisting: 0, dailyTrend: [] },
  });
  referrals.getConfig.mockResolvedValue({
    success: true,
    config: {
      active: false,
      title: '$10 OFF',
      amount: 10,
      minPurchase: 100,
      referredBonusCoupon: true,
      invitesRequired: 5,
      validDays: 30,
      allowRepeatPhones: true,
    },
    metrics: { awarded: 0, redeemed: 0 },
  });
  referrals.programStats.mockResolvedValue({
    ok: true,
    referrers: [],
    totals: { invites: 0, newCustomers: 0, coupons: 0, redeemed: 0 },
  });
  referrals.listRewards.mockResolvedValue({ success: true, count: 0, data: [] });
});

describe('cupones y referidos: dos pestañas', () => {
  it('abre el cupón y no carga los referidos hasta que se pide esa pestaña', async () => {
    renderWithProviders(<RewardsPanel storeId="s1" />);

    expect(await screen.findByRole('heading', { name: 'El cupón' })).toBeInTheDocument();
    expect(tab('Cupón de bienvenida')).toHaveAttribute('aria-pressed', 'true');
    expect(referrals.getConfig).not.toHaveBeenCalled();

    await userEvent.click(tab('Premio por referidos'));

    expect(await screen.findByRole('heading', { name: 'El premio' })).toBeInTheDocument();
    // Sin cambios pendientes, la pestaña que se cerró se desmonta.
    expect(screen.queryByRole('heading', { name: 'El cupón' })).not.toBeInTheDocument();
    expect(coupons.getConfig).toHaveBeenCalledTimes(1);
  });

  it('initialTab abre directo los referidos', async () => {
    renderWithProviders(
      <RewardsPanel
        storeId="s1"
        initialTab="referral"
      />
    );

    expect(await screen.findByRole('heading', { name: 'El premio' })).toBeInTheDocument();
    expect(coupons.getConfig).not.toHaveBeenCalled();
  });

  it('cambiar de pestaña con cambios sin guardar no los pierde, y avisa', async () => {
    renderWithProviders(<RewardsPanel storeId="s1" />);
    await screen.findByRole('heading', { name: 'El cupón' });
    await waitFor(() => expect(couponTitle().value).toBe('BIENVENIDA'));

    await userEvent.type(couponTitle(), ' NUEVO');
    await userEvent.click(tab('Premio por referidos'));

    expect(await screen.findByRole('heading', { name: 'El premio' })).toBeInTheDocument();
    expect(screen.getByText(/Dejaste cambios sin guardar en «Cupón de bienvenida»/)).toBeInTheDocument();

    await userEvent.click(tab('Cupón de bienvenida'));

    expect(couponTitle().value).toBe('BIENVENIDA NUEVO');
    expect(screen.queryByText(/Dejaste cambios sin guardar/)).not.toBeInTheDocument();
  });
});
