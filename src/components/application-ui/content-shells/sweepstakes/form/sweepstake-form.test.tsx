import { renderWithProviders } from '@/test-utils/render';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { configure, fireEvent, screen, waitFor } from '@testing-library/react';
import { EMPTY_FORM, type SweepstakeFormValues } from './form-model';
import SweepstakeForm from './sweepstake-form';

jest.mock('src/components/base/styles/quill-editor', () => ({ QuillEditor: () => null }));
jest.mock('@/services/upload.service', () => ({ uploadCampaignImage: jest.fn() }));
jest.mock('@/services/ai.service', () => ({}));
jest.mock('@/services/sweepstakes.service', () => ({
  sweepstakesClient: {},
  prizesClient: { getPrizes: jest.fn().mockResolvedValue([{ _id: 'p1', name: 'Televisor', value: 300 }]) },
}));
// Con toda la suite en paralelo, dibujar un paso pasa del segundo que da por defecto.
configure({ asyncUtilTimeout: 10000 });

const toastError = jest.fn();
jest.mock('react-hot-toast', () => ({ __esModule: true, default: { error: (m: string) => toastError(m), success: jest.fn() } }));

const saved: SweepstakeFormValues = {
  ...EMPTY_FORM,
  name: 'Gana un televisor',
  startDate: '2027-01-01T12:00:00.000Z',
  endDate: '2027-01-31T12:00:00.000Z',
  winnersCount: 3,
  image: 'https://img/tv.jpg',
  prizeIds: ['p1'],
};
const show = (form: React.ReactElement) =>
  renderWithProviders(<LocalizationProvider dateAdapter={AdapterDateFns}>{form}</LocalizationProvider>);
const step = (n: number) => screen.getByRole('button', { name: new RegExp(`^Paso ${n}`) });

describe('formulario del sorteo', () => {
  it('no deja pasar del primer paso sin nombre ni fechas, y dice qué falta', async () => {
    const onSubmit = jest.fn();
    show(
      <SweepstakeForm
        mode="create"
        onSubmit={onSubmit}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(await screen.findByText('Escribe el nombre del sorteo')).toBeInTheDocument();
    expect(screen.getByText('Elige cuándo empieza')).toBeInTheDocument();
    expect(step(1)).toHaveAttribute('aria-current', 'step');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('crear: recorre los pasos y sólo manda al final', async () => {
    const onSubmit = jest.fn().mockResolvedValue({});
    const start = Date.now();
    const now = jest.spyOn(Date, 'now').mockReturnValue(start);
    show(
      <SweepstakeForm
        mode="create"
        initialValues={saved}
        onSubmit={onSubmit}
      />
    );
    for (const n of [2, 3, 4]) {
      fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
      await waitFor(() => expect(step(n)).toHaveAttribute('aria-current', 'step'));
    }
    // El segundo clic de un doble clic no crea el sorteo.
    fireEvent.click(screen.getByRole('button', { name: 'Crear sorteo' }));
    expect(onSubmit).not.toHaveBeenCalled();

    now.mockReturnValue(start + 5000);
    fireEvent.click(screen.getByRole('button', { name: 'Crear sorteo' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toEqual({ ...saved, reentryMinutes: null });
    now.mockRestore();
  });

  it('editar: guarda sólo lo cambiado y vuelve al paso donde falta algo', async () => {
    const onSubmit = jest.fn().mockResolvedValue({});
    show(
      <SweepstakeForm
        mode="edit"
        initialValues={saved}
        onSubmit={onSubmit}
      />
    );
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeDisabled();
    const name = screen.getByLabelText('Nombre del sorteo');
    fireEvent.change(name, { target: { value: '' } });
    fireEvent.click(step(3));
    fireEvent.click(screen.getByText('Una sola vez'));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(step(1)).toHaveAttribute('aria-current', 'step'));
    expect(toastError).toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Nombre del sorteo'), { target: { value: 'Otro nombre' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toEqual({ ...saved, name: 'Otro nombre', maxEntries: 1, reentryMinutes: null });
  });

  it('un tipo de evento propone abrir su tienda y el de directores apaga el ticket', async () => {
    show(
      <SweepstakeForm
        mode="create"
        initialValues={saved}
        onSubmit={jest.fn()}
      />
    );
    expect(screen.queryByText('Abrir una tienda para este evento')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Evento de directores' }));
    expect(await screen.findByLabelText('Nombre de la tienda del evento')).toHaveValue('Gana un televisor');
    expect(screen.queryByLabelText('Código postal')).not.toBeInTheDocument();
    fireEvent.click(step(2));
    await waitFor(() => expect(step(2)).toHaveAttribute('aria-current', 'step'));
    fireEvent.click(step(3));
    expect(await screen.findByLabelText('Imprimir ticket en la tienda')).not.toBeChecked();
  });
});
