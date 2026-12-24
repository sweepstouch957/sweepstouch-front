import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import { StoreHealthCard } from './ProfileSummary';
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

const summary = {
  audience: 10,
  campaignsSent: 3,
  campaignsThisWeek: 1,
  tablets: { online: 1, total: 2 },
  startContractDate: '',
  contracts: 0,
  contacts: 1,
};

type User = ReturnType<typeof userEvent.setup>;

const setup = (onSubmit: jest.Mock, onGoToSection?: (id: string) => void) => {
  renderWithProviders(
    <StoreProfileForm
      store={store}
      saving={false}
      onSubmit={onSubmit}
      renderHealth={(goToTab) => (
        <StoreHealthCard
          data={summary}
          onGoToTab={goToTab}
          onGoToSection={onGoToSection}
        />
      )}
    />
  );
};

const openTab = (user: User, name: string) => user.click(screen.getByRole('button', { name }));

/** La tarjeta (su `<section>`) por el título que se lee en pantalla. */
const card = (title: string) =>
  within(screen.getByRole('heading', { name: title }).closest('section') as HTMLElement);

describe('formulario del perfil', () => {
  it('guardar una tarjeta manda sólo lo que se cambió, y la cierra', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn().mockImplementation(async (patch) => ({ ...store, ...patch }));
    setup(onSubmit);
    await openTab(user, 'Comercial');
    const plan = card('Plan y cobro');

    await user.click(plan.getByRole('button', { name: 'Editar' }));
    await user.type(plan.getByLabelText('Link del circular'), 'https://c.example/x');
    await user.click(plan.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit).toHaveBeenCalledWith({ circularssUrl: 'https://c.example/x' });
    await waitFor(() => expect(plan.getByRole('button', { name: 'Editar' })).toBeInTheDocument());
  });

  it('si el guardado falla, la tarjeta sigue abierta con lo escrito', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn().mockRejectedValue(new Error('boom'));
    setup(onSubmit);
    await openTab(user, 'Comercial');
    const plan = card('Plan y cobro');

    await user.click(plan.getByRole('button', { name: 'Editar' }));
    const url = plan.getByLabelText('Link del circular');
    await user.type(url, 'https://c.example/x');
    await user.click(plan.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(plan.getByRole('button', { name: 'Guardar' })).toBeInTheDocument();
    expect(url).toHaveValue('https://c.example/x');
  });

  it('cancelar descarta lo escrito y no guarda', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    setup(onSubmit);
    await openTab(user, 'Comercial');
    const plan = card('Plan y cobro');

    await user.click(plan.getByRole('button', { name: 'Editar' }));
    await user.type(plan.getByLabelText('Link del circular'), 'https://c.example/x');
    await user.click(plan.getByRole('button', { name: 'Cancelar' }));
    await user.click(plan.getByRole('button', { name: 'Editar' }));

    expect(plan.getByLabelText('Link del circular')).toHaveValue('');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('cambiar el identificador pide confirmación antes de guardar', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn().mockImplementation(async (patch) => ({ ...store, ...patch }));
    setup(onSubmit);
    await openTab(user, 'Datos');
    const zone = card('Zona sensible');

    await user.click(zone.getByRole('button', { name: 'Cambiar' }));
    const slug = zone.getByLabelText('Identificador en links');
    expect(slug).toHaveValue('mi-super');
    await user.clear(slug);
    await user.type(slug, 'otro-slug');
    await user.click(zone.getByRole('button', { name: 'Guardar' }));

    const dialog = within(await screen.findByRole('dialog'));
    expect(onSubmit).not.toHaveBeenCalled();
    await user.click(dialog.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ slug: 'otro-slug' }));
  });
});

describe('pestañas del perfil', () => {
  it('cada pestaña muestra sólo sus tarjetas', async () => {
    const user = userEvent.setup();
    setup(jest.fn());

    expect(screen.getByRole('heading', { name: 'Contactos' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Identidad' })).not.toBeInTheDocument();

    await openTab(user, 'Accesos y envío');
    expect(screen.getByRole('heading', { name: 'Mensajería' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Contactos' })).not.toBeInTheDocument();
  });

  it('con algo escrito no deja cambiar de pestaña: lo escrito sigue ahí', async () => {
    const user = userEvent.setup();
    setup(jest.fn());
    await openTab(user, 'Datos');
    const identity = card('Identidad');

    await user.click(identity.getByRole('button', { name: 'Editar' }));
    await user.type(identity.getByLabelText('Teléfono'), '5551234');
    await openTab(user, 'Comercial');

    expect(screen.queryByRole('heading', { name: 'Plan y cobro' })).not.toBeInTheDocument();
    expect(identity.getByLabelText('Teléfono')).toHaveValue('5551234');
  });

  it('una tarjeta abierta sin tocar no traba las pestañas', async () => {
    const user = userEvent.setup();
    setup(jest.fn());
    await openTab(user, 'Datos');

    await user.click(card('Identidad').getByRole('button', { name: 'Editar' }));
    await openTab(user, 'Comercial');

    expect(screen.getByRole('heading', { name: 'Plan y cobro' })).toBeInTheDocument();
    expect(card('Plan y cobro').getByRole('button', { name: 'Editar' })).toBeEnabled();
  });

  it('"Agregar contacto" abre la tarjeta con una fila lista para escribir', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn().mockImplementation(async (patch) => ({ ...store, ...patch }));
    setup(onSubmit);
    const contacts = card('Contactos');

    await user.click(contacts.getByRole('button', { name: 'Agregar contacto' }));
    await user.type(contacts.getByLabelText('Nombre'), 'Ana');
    await user.click(contacts.getByRole('button', { name: 'Guardar' }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        contactInfo: [{ type: 'other', name: 'Ana', phone: '' }],
      })
    );
  });
});

describe('salud de la tienda', () => {
  it('el pendiente del contrato lleva a la pestaña Comercial', async () => {
    const user = userEvent.setup();
    setup(jest.fn());

    expect(screen.getByText('2 pendientes')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Falta el contrato firmado/ }));

    expect(screen.getByRole('heading', { name: 'Contratos firmados' })).toBeInTheDocument();
  });

  it('el pendiente de tablets lleva a "Tablets y equipos" sólo si el panel sabe navegar', async () => {
    const user = userEvent.setup();
    const onGoToSection = jest.fn();
    setup(jest.fn(), onGoToSection);

    await user.click(screen.getByRole('button', { name: /1 tablet sin conexión/ }));
    expect(onGoToSection).toHaveBeenCalledWith('equipment');
  });

  it('sin navegación, el pendiente de tablets se lee pero no es un botón', () => {
    setup(jest.fn());

    expect(screen.getByText('1 tablet sin conexión')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /1 tablet sin conexión/ })).not.toBeInTheDocument();
  });
});
