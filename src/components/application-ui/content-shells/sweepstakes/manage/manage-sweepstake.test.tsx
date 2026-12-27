import { ConfirmProvider } from '@/components/base/confirm';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import { uploadCampaignImage } from '@/services/upload.service';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { renderWithProviders } from 'src/test-utils/render';
import { fillSample } from './confirmation-model';
import { firstPendingStep, parseTab, stepsDeadline, summaryLine } from './manage-model';
import ManageSweepstake from './manage-sweepstake';

jest.mock('@/services/sweepstakes.service', () => ({
  sweepstakesClient: {
    getSweepstakeById: jest.fn(),
    getChecklistProgress: jest.fn(),
    updateSweepstake: jest.fn(),
    patchChecklistStep: jest.fn(),
  },
}));
jest.mock('@/services/upload.service', () => ({ uploadCampaignImage: jest.fn() }));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));
let search = '';
jest.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(search) }));
jest.mock('@/components/application-ui/content-shells/sweepstakes/form/sweepstake-form', () => ({
  __esModule: true,
  default: ({ mode, initialValues, onSubmit }: any) => (
    <button
      type="button"
      onClick={() => onSubmit(initialValues).catch(() => {})}
    >
      Guardar datos ({mode})
    </button>
  ),
}));
jest.mock('@/components/application-ui/content-shells/sweepstakes/form/form-model', () => ({
  toFormValues: (s: any) => ({ name: s.name, winnersCount: s.winnersCount, prizeIds: ['p1'] }),
}));

const client = sweepstakesClient as unknown as Record<string, jest.Mock>;
const upload = uploadCampaignImage as jest.Mock;
const DAY = 24 * 60 * 60 * 1000;

const confirmationRcs = {
  enabled: true,
  imageUrl: '',
  title: '',
  text: 'Hola ',
  buttonText: 'Ver cupón',
  buttonAction: 'success',
  buttonUrl: '',
};
const sweepstake = {
  id: 'sw1',
  name: 'Gana una TV',
  startDate: new Date(2026, 11, 1).toISOString(),
  endDate: new Date(2026, 11, 31).toISOString(),
  status: 'in progress',
  winnersCount: 3,
  createdAt: new Date(Date.now() - 2 * DAY).toISOString(),
  mediaUrl: 'https://drive.google.com/x',
  imageYear: 'https://img/2026.png',
  checklist: { clientBrief: { done: true, notes: 'TV de 55' }, storeInfra: { done: true } },
  confirmationRcs,
};

const renderPage = () =>
  renderWithProviders(
    <ConfirmProvider>
      <ManageSweepstake id="sw1" />
    </ConfirmProvider>
  );
/** La fila de un paso, por su nombre. */
const step = (name: string) =>
  screen.getByRole('button', { name: new RegExp(name) }).closest('li') as HTMLElement;

beforeEach(() => {
  jest.clearAllMocks();
  search = '';
  client.getSweepstakeById.mockResolvedValue(sweepstake);
  client.getChecklistProgress.mockResolvedValue({ totalSteps: 7, completed: 2, progressPercent: 29 });
  client.updateSweepstake.mockResolvedValue({});
  client.patchChecklistStep.mockResolvedValue({ success: true });
});

describe('Administrar un sorteo', () => {
  it('cabecera, avance y Datos del sorteo de entrada', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { level: 1, name: 'Gana una TV' })).toBeInTheDocument();
    expect(
      screen.getByText('Del 1 de diciembre de 2026 al 31 de diciembre de 2026 · En curso')
    ).toBeInTheDocument();
    expect(await screen.findByText('2 de 7 pasos listos')).toBeInTheDocument();
    expect(screen.getByText('A tiempo')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '‹ Sorteos' })).toHaveAttribute(
      'href',
      '/admin/management/sweepstakes'
    );
    expect(screen.getByRole('link', { name: 'Ver resultados' })).toHaveAttribute(
      'href',
      '/admin/management/sweepstakes/sw1/stats'
    );
    expect(screen.getByRole('button', { name: /Guardar datos/ })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Preparar los diseños/ })).not.toBeInTheDocument();
  });

  it('guardar los datos manda los valores más prize y conserva los ganadores', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Guardar datos (edit)' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Datos del sorteo guardados'));
    expect(client.updateSweepstake).toHaveBeenCalledWith('sw1', {
      name: 'Gana una TV',
      winnersCount: 3,
      prizeIds: ['p1'],
      prize: ['p1'],
    });
    expect(client.getSweepstakeById).toHaveBeenCalledTimes(2);
  });

  it('la pestaña queda en la dirección', async () => {
    const replace = jest.spyOn(window.history, 'replaceState');
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Pasos' }));
    expect(replace).toHaveBeenLastCalledWith(null, '', '/?tab=pasos');
  });

  it('si no carga, deja intentar de nuevo', async () => {
    client.getSweepstakeById.mockRejectedValueOnce(new Error('x'));
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Intentar de nuevo' }));
    expect(await screen.findByRole('heading', { name: 'Gana una TV' })).toBeInTheDocument();
  });
});

describe('Pasos', () => {
  beforeEach(() => {
    search = 'tab=pasos';
  });

  it('abre sólo el primero pendiente y los demás al tocarlos', async () => {
    renderPage();
    await screen.findByRole('list');
    const expanded = screen
      .getAllByRole('button', { expanded: true })
      .map((button) => button.textContent);
    expect(expanded).toEqual([expect.stringContaining('Preparar los diseños')]);

    await userEvent.click(screen.getByRole('button', { name: /Recibir los datos/ }));
    const first = within(step('Recibir los datos'));
    expect(first.getByText(/TV de 55/)).toBeInTheDocument();
    expect(first.getByText('Lo hace: Atención al cliente')).toBeInTheDocument();
    expect(first.queryByRole('button', { name: 'Marcar como listo' })).not.toBeInTheDocument();
  });

  it('marcar como listo, con y sin nota, y los enlaces conservan lo que mandan', async () => {
    renderPage();
    await screen.findByRole('list');
    const design = within(step('Preparar los diseños'));
    const link = design.getByLabelText('Enlace de los diseños');
    expect(link).toHaveValue('https://drive.google.com/x');
    await userEvent.type(link, '/y');
    await userEvent.click(design.getByRole('button', { name: 'Guardar enlace' }));
    expect(client.patchChecklistStep).toHaveBeenLastCalledWith('sw1', 'designAssets', {
      mediaUrl: 'https://drive.google.com/x/y',
    });

    await waitFor(() => expect(design.getByRole('button', { name: 'Marcar como listo' })).toBeEnabled());
    await userEvent.type(design.getByLabelText(/^Nota/), 'Aprobado');
    await userEvent.click(design.getByRole('button', { name: 'Marcar como listo' }));
    expect(client.patchChecklistStep).toHaveBeenLastCalledWith('sw1', 'designAssets', {
      done: true,
      notes: 'Aprobado',
    });

    await userEvent.click(screen.getByRole('button', { name: /página de registro/ }));
    const optin = within(step('Preparar la página de registro'));
    const optinLink = await optin.findByRole('textbox', { name: 'Enlace de la página de registro' });
    await userEvent.type(optinLink, 'https://a.co');
    await waitFor(() => expect(optin.getByRole('button', { name: 'Guardar enlace' })).toBeEnabled());
    await userEvent.click(optin.getByRole('button', { name: 'Guardar enlace' }));
    expect(client.patchChecklistStep).toHaveBeenLastCalledWith('sw1', 'optinMedia', {
      confirmationLink: 'https://a.co',
    });

    await waitFor(() => expect(optin.getByRole('button', { name: 'Marcar como listo' })).toBeEnabled());
    await userEvent.click(optin.getByRole('button', { name: 'Marcar como listo' }));
    expect(client.patchChecklistStep).toHaveBeenLastCalledWith('sw1', 'optinMedia', {
      done: true,
      notes: undefined,
    });
  });

  it('la tienda: vuelve a pendiente, sube la imagen del año y pregunta antes de quitarla', async () => {
    upload.mockResolvedValue({ url: 'https://img/nueva.png' });
    renderPage();
    await screen.findByRole('list');
    await userEvent.click(screen.getByRole('button', { name: /Preparar la tienda/ }));
    const store = within(step('Preparar la tienda'));

    await userEvent.click(await store.findByRole('button', { name: 'Volver a pendiente' }));
    expect(client.patchChecklistStep).toHaveBeenLastCalledWith('sw1', 'storeInfra', { done: false });

    const file = new File(['x'], 'a.png', { type: 'image/png' });
    await store.findByRole('button', { name: 'Quitar Imagen del año' });
    await userEvent.upload(store.getByLabelText('Imagen del año', { selector: 'input' }), file);
    await waitFor(() =>
      expect(client.patchChecklistStep).toHaveBeenLastCalledWith('sw1', 'storeInfra', {
        imageYear: 'https://img/nueva.png',
      })
    );
    expect(upload.mock.calls[0].slice(0, 2)).toEqual([file, 'sweepstakes-year']);

    const calls = client.patchChecklistStep.mock.calls.length;
    await userEvent.click(await store.findByRole('button', { name: 'Quitar Imagen del año' }));
    const dialog = await screen.findByRole('dialog');
    expect(client.patchChecklistStep).toHaveBeenCalledTimes(calls);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Quitar imagen' }));
    await waitFor(() =>
      expect(client.patchChecklistStep).toHaveBeenLastCalledWith('sw1', 'storeInfra', { imageYear: '' })
    );
  });
});

describe('Mensaje de confirmación', () => {
  beforeEach(() => {
    search = 'tab=mensaje';
  });

  it('inserta datos con botones, se ve en el teléfono y guarda el mensaje completo', async () => {
    renderPage();
    const preview = within(await screen.findByRole('complementary'));
    const save = screen.getByRole('button', { name: 'Guardar mensaje' });
    expect(save).toBeDisabled();

    await userEvent.click(screen.getByRole('textbox', { name: 'Mensaje' }));
    await userEvent.click(screen.getByRole('button', { name: 'Nombre' }));
    expect(preview.getByText('Hola Ana')).toBeInTheDocument();
    await userEvent.click(save);
    await waitFor(() =>
      expect(client.updateSweepstake).toHaveBeenCalledWith('sw1', {
        confirmationRcs: { ...confirmationRcs, text: 'Hola {name}' },
      })
    );
    expect(toast.success).toHaveBeenCalledWith('Mensaje de confirmación guardado');
  });

  it('no guarda un mensaje vacío ni un enlace incompleto', async () => {
    renderPage();
    await userEvent.clear(await screen.findByRole('textbox', { name: 'Mensaje' }));
    await userEvent.click(screen.getByRole('radio', { name: 'A otra página' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Enlace del botón' }), 'midominio');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar mensaje' }));

    expect(await screen.findByText('Escribe el mensaje o sube una imagen')).toBeInTheDocument();
    expect(screen.getByText(/Escribe el enlace completo/)).toBeInTheDocument();
    expect(client.updateSweepstake).not.toHaveBeenCalled();
  });

  it('apagado se guarda aunque esté vacío', async () => {
    client.getSweepstakeById.mockResolvedValue({
      ...sweepstake,
      confirmationRcs: { ...confirmationRcs, text: '' },
    });
    renderPage();
    await userEvent.click(await screen.findByRole('checkbox', { name: /imagen y botón/ }));
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar mensaje' }));
    await waitFor(() =>
      expect(client.updateSweepstake).toHaveBeenCalledWith('sw1', {
        confirmationRcs: { ...confirmationRcs, text: '', enabled: false },
      })
    );
  });
});

describe('reglas', () => {
  const now = Date.now();
  const createdAgo = (days: number) => stepsDeadline(new Date(now - days * DAY).toISOString(), now);

  it('el plazo es de 7 días desde que se creó', () => {
    expect(createdAgo(1)).toMatchObject({ label: 'A tiempo', text: 'Tiempo para terminarlos: 6 días' });
    expect(createdAgo(4.5)).toMatchObject({
      label: 'Por vencer',
      text: 'Tiempo para terminarlos: 2 días y 12 horas',
    });
    expect(createdAgo(8)).toMatchObject({
      label: 'Atrasado',
      text: 'El plazo de 7 días venció hace 1 día',
    });
  });

  it('pestaña desconocida, pasos terminados y sorteo sin fechas', () => {
    expect(parseTab('otra')).toBe('datos');
    expect(firstPendingStep(undefined)).toBe('clientBrief');
    expect(summaryLine({ status: 'cancelled' } as any)).toBe('Sin fechas todavía · Cancelado');
    expect(fillSample('{name} {code} {referralCode}')).toBe('Ana SWP-482913 K7P2QX');
  });
});
