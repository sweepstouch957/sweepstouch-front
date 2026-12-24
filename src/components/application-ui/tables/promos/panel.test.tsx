import { promoService } from '@/services/promo.service';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { renderWithProviders } from 'src/test-utils/render';
import { PromoDashboard } from './panel';

jest.mock('@/services/promo.service', () => ({
  promoService: { getAllPromosWithPagination: jest.fn(), deletePromo: jest.fn() },
}));
jest.mock('@/hooks/fetching/sweepstakes/useSweepstakes', () => ({
  useSweepstakes: () => ({ data: [], isLoading: false }),
}));
jest.mock('@/hooks/use-customization', () => ({ useCustomization: () => ({ stretch: false }) }));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k, i18n: { getFixedT: () => (k: string) => k } }),
}));
jest.mock('../../dialogs/promo/promoDialog', () => ({
  CreateOrEditPromoModal: ({ promo }: any) => <div>dialogo:{promo ? promo.title : 'nuevo'}</div>,
}));
jest.mock('../../dialogs/promo/bulk-by-image-dialog', () => ({ BulkByImageDialog: () => null }));

const service = promoService as jest.Mocked<typeof promoService>;

const ad = {
  _id: 'p1',
  title: 'Oferta de pavo',
  imageMobile: 'https://img.example/a.png',
  type: 'tablet',
  category: 'custom',
  status: 'pending',
  isActive: true,
  startDate: '2026-12-01T05:00:00.000Z',
  endDate: '2026-12-31T05:00:00.000Z',
};
const page = (rows: any[], total: number) => ({
  customPromos: rows,
  genericPromos: [],
  meta: { customTotal: total, genericTotal: 0, total, skip: 0, limit: 10 },
});

// El primer render carga todo MUI: en frío pasa de los 5 s por defecto.
jest.setTimeout(30000);

beforeEach(() => {
  jest.clearAllMocks();
  service.getAllPromosWithPagination.mockImplementation(async (params: any = {}) =>
    params.status ? page([], 1) : page([ad], 7)
  );
});

describe('anuncios de la tienda', () => {
  it('lista los anuncios y abre el formulario nuevo o el de edición', async () => {
    renderWithProviders(<PromoDashboard storeId="s1" />);

    expect(await screen.findByText('Oferta de pavo')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Edit ad' }));
    expect(screen.getByText('dialogo:Oferta de pavo')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'New Ad' }));
    expect(screen.getByText('dialogo:nuevo')).toBeInTheDocument();
  });

  it('eliminar pide confirmación, borra, refresca la lista y cierra el diálogo', async () => {
    service.deletePromo.mockResolvedValue({ data: {} } as any);
    renderWithProviders(<PromoDashboard storeId="s1" />);
    await screen.findByText('Oferta de pavo');
    const listCalls = service.getAllPromosWithPagination.mock.calls.length;

    await userEvent.click(screen.getByRole('button', { name: 'Delete ad' }));
    expect(service.deletePromo).not.toHaveBeenCalled();
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Ad deleted'));
    expect(service.deletePromo).toHaveBeenCalledWith('p1');
    expect(service.getAllPromosWithPagination.mock.calls.length).toBeGreaterThan(listCalls);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), {
      timeout: 4000,
    });
  });

  it('si eliminar falla avisa con un toast, no con alert() del navegador', async () => {
    service.deletePromo.mockRejectedValue(new Error('x'));
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
    renderWithProviders(<PromoDashboard storeId="s1" />);
    await screen.findByText('Oferta de pavo');

    await userEvent.click(screen.getByRole('button', { name: 'Delete ad' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('There was an error deleting the promotion.')
    );
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it('si la lista no carga muestra el error con reintentar, no una tabla vacía', async () => {
    service.getAllPromosWithPagination.mockRejectedValue(new Error('x'));
    renderWithProviders(<PromoDashboard storeId="s1" />);

    expect(await screen.findByRole('button', { name: /Reintentar/i })).toBeInTheDocument();
    expect(screen.queryByText('No ads found')).not.toBeInTheDocument();
  });
});
