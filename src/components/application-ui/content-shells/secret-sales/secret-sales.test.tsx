import { ConfirmProvider } from '@/components/base/confirm';
import { api } from '@/libs/axios';
import { uploadCampaignImage } from '@/services/upload.service';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { renderHookWithClient, renderWithProviders } from 'src/test-utils/render';
import { expiryHint, filterSales, saleCounts, saleStatus } from './constants';
import { leadsCsv, leadsFileName } from './leads-csv';
import { saleDefaults, saleSchema, toSalePayload } from './sale-form';
import SecretSales from './secret-sales';
import { useSecretSaleMutations } from './use-secret-sale-mutations';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));
jest.mock('@/hooks/fetching/stores/useStores', () => ({
  useStores: () => ({
    data: [
      { _id: 's1', name: 'La Placita' },
      { _id: 's2', name: 'Super Fresh Market' },
    ],
    isPending: false,
  }),
}));
jest.mock('@/services/upload.service', () => ({
  ...jest.requireActual('@/services/upload.service'),
  uploadCampaignImage: jest.fn(),
}));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));
jest.mock('next/image', () => ({
  __esModule: true,
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ fill: _fill, ...props }: any) => <img {...props} />,
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k, i18n: { getFixedT: () => (k: string) => k } }),
}));

const http = api as jest.Mocked<typeof api>;
const upload = uploadCampaignImage as jest.MockedFunction<typeof uploadCampaignImage>;
const BASE = '/promos/secret-sales';

const DAY = 24 * 60 * 60 * 1000;
const now = new Date('2026-12-10T15:00:00.000Z');
const iso = (offsetDays: number) => new Date(now.getTime() + offsetDays * DAY).toISOString();

const sale = (patch: Record<string, unknown>) => ({
  _id: 'x1',
  storeId: 's1',
  title: 'Ofertas de la semana',
  description: 'Carnes y verduras',
  flyerImage: 'https://res.cloudinary.com/demo/flyer.png',
  startDate: iso(-2),
  endDate: iso(5),
  isActive: true,
  leadCount: 12,
  createdAt: iso(-2),
  updatedAt: iso(-2),
  ...patch,
});

const active = sale({});
const expired = sale({ _id: 'x2', title: 'Semana pasada', startDate: iso(-12), endDate: iso(-5), leadCount: 1 });
const scheduled = sale({ _id: 'x3', title: 'La que viene', startDate: iso(3), endDate: iso(10), leadCount: 0 });
const paused = sale({ _id: 'x4', title: 'En pausa', isActive: false, leadCount: 0 });

/** La pantalla pide las ventas de la tienda y, en su pestaña, el código QR. */
function serve(list: unknown[] = [active, expired, scheduled, paused]) {
  http.get.mockImplementation(async (url: string) =>
    url.endsWith('/qr')
      ? { data: { data: { _id: 'q1', storeId: 's1', slug: 'la-placita', link: 'https://l.example/s?slug=la-placita', qrUrl: 'https://res.cloudinary.com/demo/qr.png' } } }
      : { data: { data: list } }
  );
}

const renderScreen = () =>
  renderWithProviders(
    <ConfirmProvider>
      <SecretSales />
    </ConfirmProvider>
  );

async function pickStore(name = 'La Placita') {
  await userEvent.click(screen.getByRole('combobox', { name: 'Tienda' }));
  await userEvent.click(await screen.findByRole('option', { name }));
}

// El primer render carga todo MUI: en frío pasa de los 5 s por defecto.
jest.setTimeout(30000);

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ now, doNotFake: ['setTimeout', 'setInterval', 'queueMicrotask', 'nextTick', 'setImmediate'] });
  serve();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('Ventas secretas', () => {
  it('sin tienda pide elegir una y no consulta nada', () => {
    renderScreen();

    expect(screen.getByRole('heading', { level: 1, name: 'Ventas secretas' })).toBeInTheDocument();
    expect(screen.getByText('Elige una tienda para empezar')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nueva venta secreta' })).toBeDisabled();
    expect(http.get).not.toHaveBeenCalled();
  });

  it('al elegir la tienda trae todas sus ventas (también las vencidas) y las cuenta', async () => {
    renderScreen();
    await pickStore();

    expect(await screen.findByText('Ofertas de la semana')).toBeInTheDocument();
    expect(http.get).toHaveBeenCalledWith(BASE, { params: { storeId: 's1', includeExpired: 1 } });
    for (const title of ['Semana pasada', 'La que viene', 'En pausa']) {
      expect(screen.getByText(title)).toBeInTheDocument();
    }
    for (const label of ['Vigente', 'Vencida', 'Programada', 'Pausada']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(screen.getByText('Vence en 5 días')).toBeInTheDocument();
    // 12 + 1 personas dejaron sus datos.
    expect(screen.getByText('13')).toBeInTheDocument();
    expect(screen.queryByText(/secret sale|lead|flyer/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nueva venta secreta' })).toBeEnabled();
  });

  it('el filtro por estado y el buscador dejan sólo lo que se pide', async () => {
    renderScreen();
    await pickStore();
    await screen.findByText('Ofertas de la semana');

    const states = screen.getByRole('group', { name: 'Filtrar por estado' });
    await userEvent.click(within(states).getByRole('button', { name: 'Vencidas' }));
    expect(screen.getByText('Semana pasada')).toBeInTheDocument();
    expect(screen.queryByText('Ofertas de la semana')).not.toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar venta secreta' }), 'zzz');
    expect(screen.getByText('Ninguna venta secreta coincide')).toBeInTheDocument();
  });

  it('pausar pregunta antes; reanudar va directo, y los dos mandan sólo isActive', async () => {
    http.put.mockResolvedValue({ data: { data: {} } });
    renderScreen();
    await pickStore();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Pausar «Ofertas de la semana»' })
    );
    expect(await screen.findByText('¿Pausar esta venta secreta?')).toBeInTheDocument();
    expect(http.put).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Sí, pausar' }));
    await waitFor(() => expect(http.put).toHaveBeenCalledWith(`${BASE}/x1`, { isActive: false }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Venta secreta pausada'));

    // Mientras la confirmación se cierra, el resto de la pantalla no es alcanzable.
    await userEvent.click(await screen.findByRole('button', { name: 'Reanudar «En pausa»' }));
    await waitFor(() => expect(http.put).toHaveBeenCalledWith(`${BASE}/x4`, { isActive: true }));
  });

  it('eliminar pregunta antes y no borra nada hasta confirmar', async () => {
    http.delete.mockResolvedValue({ data: {} });
    renderScreen();
    await pickStore();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Eliminar «Ofertas de la semana»' })
    );
    expect(await screen.findByText('¿Eliminar esta venta secreta?')).toBeInTheDocument();
    expect(http.delete).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Sí, eliminar' }));
    await waitFor(() => expect(http.delete).toHaveBeenCalledWith(`${BASE}/x1`));
  });

  it('la pestaña del código QR pide el de la tienda sin rehacerlo', async () => {
    renderScreen();
    await pickStore();

    await userEvent.click(screen.getByRole('button', { name: 'Código QR de la tienda' }));

    expect(await screen.findByDisplayValue('https://l.example/s?slug=la-placita')).toBeInTheDocument();
    expect(http.get).toHaveBeenCalledWith(`${BASE}/qr`, { params: { storeId: 's1', force: undefined } });
    expect(screen.getByRole('button', { name: 'Descargar para imprimir' })).toBeEnabled();
  });

  it('crear: no guarda sin título ni volante; con ellos sube la imagen y manda la venta con su tienda', async () => {
    http.post.mockResolvedValue({ data: { data: {} } });
    upload.mockResolvedValue({ url: 'https://res.cloudinary.com/demo/nuevo.png' } as any);
    renderScreen();
    await pickStore();
    await screen.findByText('Ofertas de la semana');

    await userEvent.click(screen.getByRole('button', { name: 'Nueva venta secreta' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Crear venta secreta' }));
    expect(await within(dialog).findByText('Escribe un título')).toBeInTheDocument();
    expect(within(dialog).getByText('Sube el volante antes de guardar')).toBeInTheDocument();
    expect(http.post).not.toHaveBeenCalled();

    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Título' }), 'Ofertas de Navidad');
    const file = new File(['x'], 'volante.png', { type: 'image/png' });
    await userEvent.upload(dialog.querySelector('input[type="file"]') as HTMLInputElement, file);
    await waitFor(() => expect(upload).toHaveBeenCalledWith(file, 'secret-sales'));
    await within(dialog).findByRole('button', { name: 'Cambiar volante' });

    await userEvent.click(within(dialog).getByRole('button', { name: 'Crear venta secreta' }));

    await waitFor(() => expect(http.post).toHaveBeenCalledTimes(1));
    const [url, body] = http.post.mock.calls[0] as [string, Record<string, string>];
    expect(url).toBe(BASE);
    expect(body).toMatchObject({
      storeId: 's1',
      title: 'Ofertas de Navidad',
      description: '',
      flyerImage: 'https://res.cloudinary.com/demo/nuevo.png',
    });
    // Nace hoy y dura una semana.
    expect(new Date(body.startDate).getTime()).toBe(now.getTime());
    expect(new Date(body.endDate).getTime()).toBe(now.getTime() + 7 * DAY);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('el botón de personas abre la lista de quienes dejaron sus datos', async () => {
    serve([active]);
    http.get.mockImplementation(async (url: string) =>
      url.endsWith('/leads')
        ? {
            data: {
              data: [
                {
                  _id: 'l1',
                  storeId: 's1',
                  firstName: 'Ana',
                  lastName: 'Pérez',
                  email: 'ana@example.com',
                  phone: '+13055550123',
                  unlockCount: 3,
                  lastUnlockAt: iso(-1),
                  createdAt: iso(-1),
                },
              ],
            },
          }
        : { data: { data: [active] } }
    );
    renderScreen();
    await pickStore();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Ver las personas que abrieron «Ofertas de la semana»' })
    );

    const dialog = await screen.findByRole('dialog', {
      name: 'Personas que abrieron «Ofertas de la semana»',
    });
    expect(await within(dialog).findByText('Ana Pérez')).toBeInTheDocument();
    expect(within(dialog).getByText('(305) 555-0123')).toBeInTheDocument();
    expect(within(dialog).getByText('3 veces')).toBeInTheDocument();
    expect(http.get).toHaveBeenCalledWith(`${BASE}/x1/leads`);
    expect(within(dialog).getByRole('button', { name: 'Descargar la lista' })).toBeEnabled();
  });

  it('sin ventas dice qué hacer', async () => {
    serve([]);
    renderScreen();
    await pickStore();

    expect(
      await screen.findByText('Esta tienda todavía no tiene ventas secretas')
    ).toBeInTheDocument();
  });
});

describe('guardar, pausar y eliminar mandan lo mismo de siempre', () => {
  const values = {
    title: 'Ofertas',
    description: '',
    flyerImage: 'https://res.cloudinary.com/demo/f.png',
    startDate: '2026-12-10T00:00:00-05:00',
    endDate: '2026-12-17T00:00:00-05:00',
  };

  it('crear agrega la tienda; editar manda sólo los campos del formulario', async () => {
    http.post.mockResolvedValue({ data: { data: {} } });
    http.put.mockResolvedValue({ data: { data: {} } });
    const { result, client } = renderHookWithClient(() => useSecretSaleMutations('s1'));
    const invalidate = jest.spyOn(client, 'invalidateQueries');

    await act(() => result.current.save.mutateAsync({ values, editing: null }));
    expect(http.post).toHaveBeenCalledWith(BASE, { ...values, storeId: 's1' });
    expect(toast.success).toHaveBeenCalledWith('Venta secreta creada');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['secret-sales', 's1'] });

    await act(() => result.current.save.mutateAsync({ values, editing: active as any }));
    expect(http.put).toHaveBeenCalledWith(`${BASE}/x1`, values);
    expect(toast.success).toHaveBeenCalledWith('Venta secreta actualizada');
  });

  it('si guardar falla muestra el mensaje del servidor', async () => {
    http.post.mockRejectedValue({ response: { data: { message: 'La tienda no existe' } } });
    const { result } = renderHookWithClient(() => useSecretSaleMutations('s1'));

    await act(() => result.current.save.mutateAsync({ values, editing: null }).catch(() => {}));
    expect(toast.error).toHaveBeenCalledWith('La tienda no existe');
  });
});

describe('reglas de una venta secreta', () => {
  it('el estado sale de las fechas y del interruptor, no se guarda', () => {
    expect([active, expired, scheduled, paused].map((s) => saleStatus(s as any, now))).toEqual([
      'active',
      'expired',
      'scheduled',
      'paused',
    ]);
    expect(expiryHint(active as any, now)).toBe('Vence en 5 días');
    expect(expiryHint(sale({ endDate: iso(0.5) }) as any, now)).toBe('Vence en menos de un día');
    expect(expiryHint(expired as any, now)).toBe('');
  });

  it('cuenta por estado, suma las personas y filtra por título y estado', () => {
    const all = [active, expired, scheduled, paused] as any[];
    expect(saleCounts(all, now)).toEqual({ active: 1, scheduled: 1, expired: 1, paused: 1, people: 13 });
    expect(filterSales(all, { search: '', status: 'all' }, now)).toHaveLength(4);
    expect(filterSales(all, { search: ' SEMANA ', status: 'all' }, now).map((s) => s._id)).toEqual([
      'x1',
      'x2',
    ]);
    expect(filterSales(all, { search: '', status: 'paused' }, now).map((s) => s._id)).toEqual(['x4']);
  });

  it('el formulario exige título y volante, y vencer después de empezar', () => {
    const base = saleDefaults(null, now);
    const messages = (input: unknown) => {
      const parsed = saleSchema.safeParse(input);
      return 'error' in parsed ? parsed.error.issues.map((i) => i.message) : [];
    };

    expect(base.endDate.getTime() - base.startDate.getTime()).toBe(7 * DAY);
    expect(messages(base)).toEqual(['Escribe un título', 'Sube el volante antes de guardar']);
    expect(messages({ ...base, title: 'Ofertas', flyerImage: 'https://x/f.png' })).toEqual([]);
    expect(
      messages({ ...base, title: 'Ofertas', flyerImage: 'https://x/f.png', endDate: base.startDate })
    ).toEqual(['El vencimiento tiene que ser después del inicio']);
    expect(messages({ ...base, title: 'Ofertas', flyerImage: 'https://x/f.png', endDate: null })).toEqual([
      'Elige la fecha de vencimiento',
    ]);
  });

  it('al guardar recorta los textos y manda las fechas en ISO', () => {
    const start = new Date(2026, 11, 10, 9, 30);
    const end = new Date(2026, 11, 17, 9, 30);
    const payload = toSalePayload({
      title: '  Ofertas  ',
      description: ' Carnes ',
      flyerImage: 'https://x/f.png',
      startDate: start,
      endDate: end,
    });

    expect(payload).toMatchObject({ title: 'Ofertas', description: 'Carnes', flyerImage: 'https://x/f.png' });
    expect(new Date(payload.startDate).getTime()).toBe(start.getTime());
    expect(new Date(payload.endDate).getTime()).toBe(end.getTime());
    expect(Object.keys(payload).sort()).toEqual(['description', 'endDate', 'flyerImage', 'startDate', 'title']);
  });

  it('editar arranca con los datos de la venta', () => {
    const defaults = saleDefaults(active as any, now);
    expect(defaults.title).toBe('Ofertas de la semana');
    expect(defaults.startDate.toISOString()).toBe(active.startDate);
    expect(defaults.endDate.toISOString()).toBe(active.endDate);
  });

  it('la lista descargable conserva sus columnas y el nombre del archivo', () => {
    const csv = leadsCsv([
      {
        _id: 'l1',
        storeId: 's1',
        firstName: 'Ana "La Jefa"',
        lastName: 'Pérez',
        email: 'ana@example.com',
        phone: '+13055550123',
        unlockCount: 3,
        lastUnlockAt: new Date(2026, 11, 9, 14, 5).toISOString(),
        createdAt: iso(-3),
      },
    ]);

    expect(csv.split('\n')).toEqual([
      'Nombre,Apellido,Email,Teléfono,Desbloqueos,Último',
      '"Ana ""La Jefa""","Pérez","ana@example.com","(305) 555-0123","3","2026-12-09 14:05"',
    ]);
    expect(leadsCsv([])).toBe('');
    expect(leadsFileName('Ofertas de la Semana')).toBe('contactos-ofertas-de-la-semana.csv');
  });
});
