import { referralRewardClient } from '@/services/sweepstakes.service';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { renderWithProviders } from 'src/test-utils/render';
import ReferralRewardsPanel from './ReferralRewardsPanel';
import { couponsByCustomer, rewardState, REWARDS_LIMIT } from './constants';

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

/** El formulario ya cargó lo guardado: aparece el botón de quitar la imagen que trae. */
const formLoaded = () => screen.findByRole('button', { name: 'Quitar imagen del cupón' });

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
    await formLoaded();

    const invites = field(container, 'invitesRequired');
    const days = field(container, 'validDays');
    await userEvent.clear(invites);
    expect(invites.value).toBe('');
    await userEvent.type(invites, '3');
    await userEvent.clear(days);
    expect(days.value).toBe('');
    await userEvent.type(days, '45');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(client.upsertConfig).toHaveBeenCalledTimes(1));
    expect(client.upsertConfig).toHaveBeenCalledWith(
      expect.objectContaining({ storeId: 's1', invitesRequired: 3, validDays: 45, amount: 10 })
    );
  });

  it('un número vacío no se guarda: avisa en el campo', async () => {
    client.getConfig.mockResolvedValue({ success: true, config: reward, metrics });
    const { container } = renderWithProviders(<ReferralRewardsPanel storeId="s1" />);
    await formLoaded();

    await userEvent.clear(field(container, 'invitesRequired'));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('Escribe un número.')).toBeInTheDocument();
    expect(client.upsertConfig).not.toHaveBeenCalled();
  });

  it('quitar la imagen del cupón se guarda', async () => {
    client.getConfig.mockResolvedValue({ success: true, config: reward, metrics });
    renderWithProviders(<ReferralRewardsPanel storeId="s1" />);

    await userEvent.click(await formLoaded());
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(client.upsertConfig).toHaveBeenCalledTimes(1));
    expect(client.upsertConfig).toHaveBeenCalledWith(
      expect.objectContaining({ imageUrl: '', title: '$10 OFF' })
    );
  });

  it('lo que está en "Más opciones" se guarda aunque el bloque siga cerrado', async () => {
    client.getConfig.mockResolvedValue({
      success: true,
      config: { ...reward, terms: 'Un solo uso.', allowRepeatPhones: false },
      metrics,
    });
    const { container } = renderWithProviders(<ReferralRewardsPanel storeId="s1" />);
    await formLoaded();

    await userEvent.type(field(container, 'title'), ' HOY');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(client.upsertConfig).toHaveBeenCalledTimes(1));
    expect(client.upsertConfig).toHaveBeenCalledWith(
      expect.objectContaining({
        title: '$10 OFF HOY',
        terms: 'Un solo uso.',
        allowRepeatPhones: false,
        referredBonusCoupon: true,
      })
    );
  });

  it('tienda sin configuración: no se activa sin guardar primero', async () => {
    client.getConfig.mockResolvedValue({ success: true, config: null, metrics });
    renderWithProviders(<ReferralRewardsPanel storeId="s1" />);

    await userEvent.click(await screen.findByRole('button', { name: 'Activar' }));

    expect(client.toggleActive).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith(
      'Primero guarda la recompensa; después la puedes activar.'
    );
  });

  it('activar no borra lo escrito... porque exige guardar antes', async () => {
    client.getConfig.mockResolvedValue({ success: true, config: reward, metrics });
    const { container } = renderWithProviders(<ReferralRewardsPanel storeId="s1" />);
    await formLoaded();

    await userEvent.type(field(container, 'title'), ' HOY');
    await userEvent.click(screen.getByRole('button', { name: 'Activar' }));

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
    await screen.findByText('Activo');

    await userEvent.type(field(container, 'title'), ' HOY');
    await userEvent.click(screen.getByRole('button', { name: 'Pausar' }));

    await screen.findByText('En pausa');
    expect(field(container, 'title').value).toBe('$10 OFF HOY');
  });
});

describe('quién trajo más gente', () => {
  const referrer = {
    customerId: 'c1',
    name: 'maría r.',
    phone: '(201) ***-0142',
    invites: 15,
    rounds: 3,
    replied: 6,
    shopsYes: 4,
    shopsNo: 2,
    zips: 1,
    newCustomers: 11,
    lastAt: '2026-12-01T00:00:00Z',
  };
  const issued = (over: object = {}) => ({
    _id: 'r1',
    code: 'RF-AAAAAA',
    customer: 'c1',
    status: 'pending' as const,
    createdAt: '2026-12-10T00:00:00Z',
    expiresAt: '2999-01-01T00:00:00Z',
    ...over,
  });

  it('cada fila trae sus cupones y cómo va el último, sacados de los cupones emitidos', async () => {
    client.getConfig.mockResolvedValue({ success: true, config: reward, metrics });
    client.programStats.mockResolvedValue({
      ok: true,
      referrers: [referrer, { ...referrer, customerId: 'c2', name: 'josé l.', rounds: 1, zips: 0 }],
      totals: { invites: 96, newCustomers: 61, coupons: 14, redeemed: 9 },
    });
    client.listRewards.mockResolvedValue({
      success: true,
      count: 2,
      data: [issued(), issued({ _id: 'r2', code: 'RF-BBBBBB', status: 'redeemed' })],
    });
    renderWithProviders(<ReferralRewardsPanel storeId="s1" />);

    const row = (await screen.findByRole('rowheader', { name: /maría r\./ })).closest('tr')!;
    await waitFor(() => expect(row).toHaveTextContent('Sin canjear'));
    expect(row).toHaveTextContent('en 3 rondas');
    expect(screen.getByRole('rowheader', { name: /josé l\./ }).closest('tr')).toHaveTextContent(
      'Aún no gana'
    );
    // Los números del resumen son los del programa, no datos de ejemplo.
    expect(screen.getByText('96')).toBeInTheDocument();
    expect(screen.getByText('61')).toBeInTheDocument();
  });

  it('con la lista de cupones cortada no se cuentan cupones por cliente', () => {
    const full = Array.from({ length: REWARDS_LIMIT }, (_, i) => issued({ _id: `r${i}` }));
    expect(couponsByCustomer(full)).toBeNull();
    expect(couponsByCustomer(undefined)).toBeNull();
    expect(couponsByCustomer([issued(), issued({ status: 'redeemed' })])?.get('c1')).toEqual({
      count: 2,
      last: 'pending',
    });
  });
});

describe('estado de un cupón emitido', () => {
  it('un pendiente ya vencido se muestra vencido, no pendiente', () => {
    expect(rewardState({ status: 'pending', expiresAt: '2020-01-01T00:00:00Z' })).toBe('expired');
    expect(rewardState({ status: 'pending', expiresAt: '2999-01-01T00:00:00Z' })).toBe('pending');
    expect(rewardState({ status: 'redeemed', expiresAt: '2020-01-01T00:00:00Z' })).toBe('redeemed');
  });
});
