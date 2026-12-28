import { ConfirmProvider } from '@/components/base/confirm';
import { api } from '@/libs/axios';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import {
  buildRecaptureCampaign,
  campaignSchema,
  localInput,
  suggestedMessage,
  textMessageParts,
} from './campaign-form';
import Recapture from './recapture';
import { matchesStore, milesToKm, nearness, pickNeighbor, pickStore } from './recapture-model';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));
// El mapa necesita WebGL: acá no se prueba.
jest.mock('./recapture-map', () => ({ __esModule: true, default: () => null }));

const http = api as jest.Mocked<typeof api>;

const active = {
  id: 'a1',
  name: 'Bravo Activa',
  slug: 'bravo-activa',
  zipCode: '07102',
  address: '10 Main St',
  coords: null,
  audience: 5000,
  distanceKm: 3.2,
  match: 'zip' as const,
  alreadyThere: 20,
  added: 15,
  recoverable: 980,
};

const full = { ...active, id: 'a2', name: 'Fine Fare Llena', added: 0, recoverable: 0 };

const inactive = {
  store: {
    id: 'i1',
    name: 'Cirilo Inactiva',
    zipCode: '07102',
    address: null,
    coords: null,
    audience: 1000,
  },
  nearby: [full, active],
  campaigns: [],
};

const lonely = {
  store: {
    id: 'i2',
    name: 'Sola Market',
    zipCode: '10451',
    address: null,
    coords: null,
    audience: 4000,
  },
  nearby: [],
  campaigns: [],
};

const response = {
  radiusKm: 16,
  totals: {
    inactiveStores: 2,
    numbers: 5000,
    reachableNumbers: 1000,
    isolatedNumbers: 4000,
    campaigns: 0,
  },
  rows: [lonely, inactive],
};

const MESSAGE =
  'Cirilo Inactiva ya no envia ofertas. Recibe las de Bravo Activa (10 Main St), cerca de ti: swtrcs.com/s/ABC123\nReply STOP to cancel';

const renderScreen = () =>
  renderWithProviders(
    <ConfirmProvider>
      <Recapture />
    </ConfirmProvider>
  );

beforeEach(() => {
  jest.clearAllMocks();
  http.get.mockImplementation(async (url: string) =>
    url.startsWith('/tracking/short-link/linktree/')
      ? { data: { data: { shortUrl: 'https://swtrcs.com/s/ABC123' } } }
      : { data: response }
  );
});

describe('Recaptura de números', () => {
  it('pide el radio en kilómetros y arranca en la tienda que sí tiene a dónde ir', async () => {
    renderScreen();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Recaptura de números' })
    ).toBeInTheDocument();
    expect(await screen.findByRole('combobox', { name: 'Tienda inactiva' })).toHaveValue(
      'Cirilo Inactiva'
    );
    expect(http.get).toHaveBeenCalledWith('/campaigns/audience/recapture', {
      params: { radiusKm: 16 },
    });
    // Elige sola la primera tienda activa a la que todavía se le puede invitar gente.
    expect(screen.getByRole('button', { name: /Bravo Activa/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByRole('button', { name: 'Preparar la invitación' })).toBeEnabled();
  });

  it('si ya todos están en la tienda elegida, no deja invitar y dice por qué', async () => {
    renderScreen();

    await userEvent.click(await screen.findByRole('button', { name: /Fine Fare Llena/ }));

    expect(screen.getByText(/no queda nadie por invitar/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Preparar la invitación' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Pasarlos sin mensaje' })).toBeDisabled();
  });

  it('pasarlos sin mensaje pregunta antes y manda las dos tiendas', async () => {
    http.post.mockResolvedValue({ data: { added: 980 } });
    renderScreen();

    await userEvent.click(await screen.findByRole('button', { name: 'Pasarlos sin mensaje' }));
    const dialog = await screen.findByRole('dialog', {
      name: '¿Pasar los números a Bravo Activa sin mandar mensaje?',
    });
    expect(http.post).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Sí, pasar 980 números' }));
    await waitFor(() =>
      expect(http.post).toHaveBeenCalledWith('/campaigns/audience/recapture/add', {
        sourceStoreId: 'i1',
        targetStoreId: 'a1',
        direct: true,
      })
    );
  });

  it('quitar lo que se le pasó pregunta antes y manda las dos tiendas', async () => {
    http.post.mockResolvedValue({ data: { undone: 15 } });
    renderScreen();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Quitar los 15 que se le pasaron' })
    );
    expect(await screen.findByText('¿Quitar los números que se le pasaron?')).toBeInTheDocument();
    expect(http.post).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Sí, quitarlos' }));
    await waitFor(() =>
      expect(http.post).toHaveBeenCalledWith('/campaigns/audience/recapture/undo', {
        sourceStoreId: 'i1',
        targetStoreId: 'a1',
      })
    );
  });

  it('agendar la invitación pregunta antes y manda la campaña de siempre', async () => {
    http.post.mockResolvedValue({ data: { _id: 'c1' } });
    renderScreen();

    await userEvent.click(await screen.findByRole('button', { name: 'Preparar la invitación' }));
    const form = await screen.findByRole('dialog', {
      name: 'Invitación para los números de Cirilo Inactiva',
    });
    await waitFor(() =>
      expect(within(form).getByRole('textbox', { name: 'Mensaje que reciben' })).toHaveValue(
        MESSAGE
      )
    );

    await userEvent.click(within(form).getByRole('button', { name: 'Agendar para 980 números' }));
    expect(await screen.findByText('¿Agendar esta invitación?')).toBeInTheDocument();
    expect(http.post).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Sí, agendar' }));
    await waitFor(() => expect(http.post).toHaveBeenCalledTimes(1));
    expect(http.post).toHaveBeenCalledWith('/campaigns', {
      title: 'Recaptura: Cirilo Inactiva → Bravo Activa',
      description: 'Recaptura de números de tienda inactiva',
      content: MESSAGE,
      startDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\.000Z$/),
      platform: 'infobip',
      recaptureTargetStore: 'a1',
      store: 'i1',
    });
  });

  it('sin nombre o con un mensaje muy corto no llega ni a preguntar', async () => {
    renderScreen();

    await userEvent.click(await screen.findByRole('button', { name: 'Preparar la invitación' }));
    const form = await screen.findByRole('dialog', {
      name: 'Invitación para los números de Cirilo Inactiva',
    });
    const message = within(form).getByRole('textbox', { name: 'Mensaje que reciben' });
    await waitFor(() => expect(message).toHaveValue(MESSAGE));

    await userEvent.clear(within(form).getByRole('textbox', { name: 'Nombre de la campaña' }));
    await userEvent.click(within(form).getByRole('button', { name: 'Agendar para 980 números' }));

    expect(await within(form).findByText('Ponle un nombre a la campaña')).toBeInTheDocument();
    expect(screen.queryByText('¿Agendar esta invitación?')).not.toBeInTheDocument();
    expect(http.post).not.toHaveBeenCalled();
  });
});

describe('Cuentas de la recaptura', () => {
  it('la cercanía se dice en millas y con palabras', () => {
    expect(nearness(active)).toBe('A 2.0 millas · mismo código postal');
    expect(nearness({ ...active, match: 'distance' })).toBe('A 2.0 millas');
    expect(nearness({ ...active, distanceKm: null })).toBe('Mismo código postal');
    expect(nearness({ ...active, distanceKm: null, match: 'zone' })).toBe(
      'Misma zona postal (aproximado)'
    );
    expect(milesToKm(10)).toBe(16);
  });

  it('elige tienda y destino con las mismas reglas de siempre', () => {
    const rows = [lonely, inactive];
    expect(pickStore(rows, null)).toBe(inactive);
    expect(pickStore(rows, 'i2')).toBe(lonely);
    expect(pickStore([], null)).toBeNull();
    expect(pickNeighbor(inactive.nearby, null)).toBe(active);
    expect(pickNeighbor(inactive.nearby, 'a2')).toBe(full);
    expect(pickNeighbor([], null)).toBeNull();
    expect(matchesStore(inactive, 'cirilo')).toBe(true);
    expect(matchesStore(inactive, '0710')).toBe(true);
    expect(matchesStore(inactive, 'bronx')).toBe(false);
  });

  it('el mensaje sugerido usa el link corto y, si no hay, el largo', () => {
    expect(suggestedMessage('Cirilo Inactiva', active, 'https://swtrcs.com/s/ABC123')).toBe(
      MESSAGE
    );
    expect(suggestedMessage('Cirilo', { ...active, address: null })).toBe(
      'Cirilo ya no envia ofertas. Recibe las de Bravo Activa, cerca de ti: links.sweepstouch.com/?slug=bravo-activa\nReply STOP to cancel'
    );
    expect(textMessageParts(0)).toBe(1);
    expect(textMessageParts(154)).toBe(2);
  });

  it('la campaña lleva la imagen sólo cuando hay', () => {
    const values = {
      title: '  Vuelve  ',
      content: 'Hola, ven a la tienda',
      when: '2027-01-05T10:30',
    };
    expect(buildRecaptureCampaign(values, 'a1', null)).toEqual({
      title: 'Vuelve',
      description: 'Recaptura de números de tienda inactiva',
      content: 'Hola, ven a la tienda',
      startDate: new Date('2027-01-05T10:30').toISOString(),
      platform: 'infobip',
      recaptureTargetStore: 'a1',
    });
    expect(
      buildRecaptureCampaign(values, 'a1', { url: 'https://img/x.jpg', public_id: 'campaigns/x' })
    ).toMatchObject({ image: 'https://img/x.jpg', imagePublicId: 'campaigns/x' });
  });

  it('no deja agendar para ya, ni sin nombre, ni con un mensaje de menos de 10 letras', () => {
    const soon = localInput(new Date(Date.now() + 60_000));
    const later = localInput(new Date(Date.now() + 30 * 60_000));
    const ok = { title: 'Vuelve', content: 'Hola, ven a la tienda', when: later };
    expect(campaignSchema.safeParse(ok).success).toBe(true);
    expect(campaignSchema.safeParse({ ...ok, when: soon }).success).toBe(false);
    expect(campaignSchema.safeParse({ ...ok, title: '   ' }).success).toBe(false);
    expect(campaignSchema.safeParse({ ...ok, content: 'Hola   ' }).success).toBe(false);
  });
});
