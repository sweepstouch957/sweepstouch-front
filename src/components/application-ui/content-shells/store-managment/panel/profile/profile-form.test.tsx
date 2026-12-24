import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import StoreProfileForm from './StoreProfileForm';

// El mapa (Mapbox/WebGL) no corre en jsdom y no es lo que se prueba acá.
jest.mock('@/components/application-ui/map/store-map', () => ({
  __esModule: true,
  default: () => null,
}));

const store = {
  _id: 's1',
  id: 's1',
  name: 'Mi Super',
  slug: 'mi-super',
  status: 'active',
  active: true,
  address: '1 Main St',
  customerCount: 10,
} as any;

const setup = (onSubmit: jest.Mock) => {
  renderWithProviders(
    <StoreProfileForm
      store={store}
      saving={false}
      onSubmit={onSubmit}
      merchantUrl="https://merchant.example"
      kpis={null}
      merchantAccess={null}
      health={null}
    />
  );
  const card = (title: string) =>
    within(screen.getByRole('heading', { name: title }).closest('section') as HTMLElement);
  return { plan: card('Plan, contrato y cobro'), identity: card('Identidad, imagen y enlaces') };
};

describe('formulario del perfil', () => {
  it('guardar una tarjeta manda sólo lo que se cambió, y la cierra', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn().mockImplementation(async (patch) => ({ ...store, ...patch }));
    const { plan } = setup(onSubmit);

    await user.click(plan.getByRole('button', { name: 'Editar' }));
    await user.type(plan.getByLabelText('URL del circular'), 'https://c.example/x');
    await user.click(plan.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit).toHaveBeenCalledWith({ circularssUrl: 'https://c.example/x' });
    await waitFor(() => expect(plan.getByRole('button', { name: 'Editar' })).toBeInTheDocument());
  });

  it('si el guardado falla, la tarjeta sigue abierta con lo escrito', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn().mockRejectedValue(new Error('boom'));
    const { plan } = setup(onSubmit);

    await user.click(plan.getByRole('button', { name: 'Editar' }));
    const url = plan.getByLabelText('URL del circular');
    await user.type(url, 'https://c.example/x');
    await user.click(plan.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(plan.getByRole('button', { name: 'Guardar' })).toBeInTheDocument();
    expect(url).toHaveValue('https://c.example/x');
  });

  it('cancelar descarta lo escrito y no guarda', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    const { plan } = setup(onSubmit);

    await user.click(plan.getByRole('button', { name: 'Editar' }));
    await user.type(plan.getByLabelText('URL del circular'), 'https://c.example/x');
    await user.click(plan.getByRole('button', { name: 'Cancelar' }));
    await user.click(plan.getByRole('button', { name: 'Editar' }));

    expect(plan.getByLabelText('URL del circular')).toHaveValue('');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('cambiar el slug pide confirmación antes de guardar', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn().mockImplementation(async (patch) => ({ ...store, ...patch }));
    const { identity } = setup(onSubmit);

    await user.click(identity.getByRole('button', { name: 'Editar' }));
    const slug = identity.getByDisplayValue('mi-super');
    await user.clear(slug);
    await user.type(slug, 'otro-slug');
    await user.click(identity.getByRole('button', { name: 'Guardar' }));

    const dialog = within(await screen.findByRole('dialog'));
    expect(onSubmit).not.toHaveBeenCalled();
    await user.click(dialog.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ slug: 'otro-slug' }));
  });
});
