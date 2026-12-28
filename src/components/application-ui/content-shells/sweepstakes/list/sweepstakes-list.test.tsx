import { renderWithProviders } from '@/test-utils/render';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { DEFAULT_FILTERS, endingSoon, statusOf, STATUS_OPTIONS, toQuery } from './list-model';
import SweepstakesList from './sweepstakes-list';

const fetchPage = jest.fn();
jest.mock('@/services/sweepstakes.service', () => ({
  sweepstakesClient: { getPaginatedSweepstakes: (f: any) => fetchPage(f) },
}));
const lastList = () => fetchPage.mock.calls.map((c) => c[0]).filter((f) => f.limit > 1).at(-1);

beforeEach(() => {
  fetchPage.mockReset().mockResolvedValue({
    total: 1,
    data: [{ id: '1', name: 'Gana un televisor', status: 'in progress', startDate: '2026-01-01', endDate: '2099-01-01', participants: 1200, stores: 4, checklistProgress: 3 }],
  });
});

describe('modelo del listado', () => {
  const now = new Date(2026, 11, 27, 12);
  it('sólo ofrece estados que existen en el servidor', () => {
    expect(STATUS_OPTIONS.map((o) => o.value)).toEqual(['in progress', 'completed', 'cancelled', '']);
  });
  it('dice cómo va cada sorteo con palabras', () => {
    expect(statusOf({ status: 'in progress', startDate: '2027-01-05' }, now).label).toBe('Por empezar');
    expect(statusOf({ status: 'completed', startDate: '2027-01-05' }, now).label).toBe('Terminado');
    expect(endingSoon({ status: 'in progress', endDate: new Date(2026, 11, 28).toISOString() }, now)).toBe('Termina mañana');
    expect(endingSoon({ status: 'completed', endDate: new Date(2026, 11, 28).toISOString() }, now)).toBe('');
  });
  it('traduce el orden y la página a lo que espera el servidor', () => {
    expect(toQuery({ ...DEFAULT_FILTERS, search: ' tv ', sort: 'participants' }, 2, 15)).toEqual({
      status: 'in progress', q: 'tv', endFrom: '', endTo: '', page: 2, limit: 15, sortBy: 'participants', sortOrder: 'desc',
    });
  });
});

describe('listado de sorteos', () => {
  it('abre en los que están en curso y muestra sus números', async () => {
    renderWithProviders(<SweepstakesList />);
    expect(await screen.findByRole('link', { name: 'Gana un televisor' })).toHaveAttribute('href', '/admin/management/sweepstakes/1/checklist');
    expect(screen.getByText('3 de 7 listos')).toBeInTheDocument();
    expect(lastList().status).toBe('in progress');
  });
  it('si no encuentra en curso, ofrece buscar en todos sin perder lo escrito', async () => {
    fetchPage.mockResolvedValue({ total: 0, data: [] });
    renderWithProviders(<SweepstakesList />);
    fireEvent.change(await screen.findByLabelText('Buscar'), { target: { value: 'navidad' } });
    expect(await screen.findByText('Nada con «navidad» en «En curso»')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Buscar en todos los sorteos' }));
    await waitFor(() => expect(lastList()).toMatchObject({ status: '', q: 'navidad' }));
    fireEvent.click(screen.getByRole('button', { name: 'Quitar filtros' }));
    expect(screen.getByLabelText('Buscar')).toHaveValue('');
  });
});
