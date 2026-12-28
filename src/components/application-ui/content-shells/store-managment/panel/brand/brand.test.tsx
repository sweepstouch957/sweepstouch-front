import { api } from '@/libs/axios';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderHookWithClient, renderWithProviders } from 'src/test-utils/render';
import { buildBrandChanges, buildBrandValues, contrastRatio, isLowContrast } from './brand-form';
import BrandForm from './BrandForm';
import { useSaveStoreBrand } from './use-save-store-brand';

jest.mock('@/libs/axios', () => ({ api: { patch: jest.fn(), get: jest.fn(), post: jest.fn() } }));

const patch = api.patch as jest.Mock;

const store = {
  brand: 'b1',
  mmsTheme: {
    primaryColor: '#111111',
    logoUrl: 'https://img.example/logo.png',
    showQr: false,
    customCss: '.x{}',
  },
} as any;

const brands = [
  { _id: 'b1', name: 'Marca Uno' },
  { _id: 'b2', name: 'Marca Dos' },
];

beforeEach(() => {
  jest.clearAllMocks();
  URL.revokeObjectURL = jest.fn();
});

describe('marca: lo que se guarda', () => {
  const values = buildBrandValues(store);

  it('sin cambios no manda nada (ni defaults que nadie eligió)', () => {
    expect(buildBrandChanges(store, values, values.logo.url)).toEqual({ theme: {} });
  });

  it('cambiar un texto manda sólo ese texto: no pisa el resto del tema', () => {
    const changes = buildBrandChanges(store, { ...values, ctaText: 'MUESTRA ESTO' }, values.logo.url);
    expect(changes).toEqual({ theme: { ctaText: 'MUESTRA ESTO' } });
  });

  it('quitar el logo lo guarda vacío', () => {
    expect(buildBrandChanges(store, values, '')).toEqual({ theme: { logoUrl: '' } });
  });

  it('vaciar la marca la desasocia (brand: null)', () => {
    expect(buildBrandChanges(store, { ...values, brand: '' }, values.logo.url)).toEqual({
      theme: {},
      brand: null,
    });
  });
});

describe('marca: contraste del botón', () => {
  it('blanco sobre negro es el máximo (21) y un color consigo mismo el mínimo (1)', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#DC1F26', '#DC1F26')).toBeCloseTo(1, 5);
  });

  it('avisa por debajo de 4.5 y no opina con un color a medias', () => {
    expect(isLowContrast('#FFD700', '#FFFFFF')).toBe(true);
    expect(isLowContrast('#0B6B43', '#FFFFFF')).toBe(false);
    expect(isLowContrast('#12', '#FFFFFF')).toBe(false);
  });
});

describe('guardar la marca', () => {
  it('manda cada clave como mmsTheme.<clave>, actualiza la caché e invalida la tienda', async () => {
    patch.mockResolvedValue({ data: { ...store, mmsTheme: { ...store.mmsTheme, logoUrl: '' } } });
    const { result, client } = renderHookWithClient(() => useSaveStoreBrand('s1', store));
    client.setQueryData(['store', 's1'], store);
    const invalidate = jest.spyOn(client, 'invalidateQueries');

    const values = buildBrandValues(store);
    await act(() => result.current.mutateAsync({ ...values, logo: { url: '', file: null } }));

    expect(patch).toHaveBeenCalledWith('/store/s1', { 'mmsTheme.logoUrl': '' });
    expect((client.getQueryData(['store', 's1']) as any).mmsTheme.logoUrl).toBe('');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['store', 's1'] });
  });

  it('nunca guarda un blob: como logo', async () => {
    const { result } = renderHookWithClient(() => useSaveStoreBrand('s1', store));
    const values = { ...buildBrandValues(store), logo: { url: 'blob:http://x/1', file: null } };
    await expect(act(() => result.current.mutateAsync(values))).rejects.toBeTruthy();
    expect(patch).not.toHaveBeenCalled();
  });
});

describe('formulario de marca', () => {
  const setup = (onSubmit = jest.fn().mockResolvedValue(null)) => {
    renderWithProviders(
      <BrandForm
        store={store}
        brands={brands}
        brandsLoading={false}
        brandsFailed={false}
        saving={false}
        onSubmit={onSubmit}
      />
    );
    return { onSubmit, save: () => screen.getByRole('button', { name: 'Guardar cambios' }) };
  };

  it('sin cambios no deja guardar y dice que todo está guardado', () => {
    const { save } = setup();
    expect(save()).toBeDisabled();
    expect(screen.getByText('Todo está guardado')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Descartar' })).toBeDisabled();
  });

  it('avisa cuando el texto del botón no se lee y «Restaurar colores» lo deshace', async () => {
    const user = userEvent.setup();
    setup();
    expect(screen.queryByText(/casi no se lee/i)).not.toBeInTheDocument();

    // Texto casi del mismo color que el principal (#111111).
    const text = screen.getByRole('textbox', { name: 'Texto sobre principal' });
    await user.clear(text);
    await user.type(text, '#222222');
    expect(await screen.findByText(/casi no se lee/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Restaurar colores' }));
    await waitFor(() => expect(screen.queryByText(/casi no se lee/i)).not.toBeInTheDocument());
    expect(text).toHaveValue('#FFFFFF');
    expect(screen.getByText('Todo está guardado')).toBeInTheDocument();
  });

  it('el estilo del encabezado se elige a la vista y la vista previa cambia de pestaña', async () => {
    const user = userEvent.setup();
    const { onSubmit, save } = setup();

    expect(screen.getByRole('button', { name: 'Clásico' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'Fuerte' }));

    expect(screen.getByText('Participar')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cupón' }));
    expect(screen.queryByText('Participar')).not.toBeInTheDocument();
    expect(screen.getByText('SHOW THIS AT CHECKOUT:')).toBeInTheDocument();

    await user.click(save());
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0].headerStyle).toBe('bold');
  });

  it('quitar el logo y guardar entrega el logo vacío', async () => {
    const user = userEvent.setup();
    const { onSubmit, save } = setup();

    await user.click(screen.getByRole('button', { name: 'Quitar logo' }));
    expect(screen.getByText('Tienes cambios sin guardar')).toBeInTheDocument();
    await user.click(save());

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0].logo).toEqual({ url: '', file: null });
  });

  it('un color a medias no se guarda', async () => {
    const user = userEvent.setup();
    const { onSubmit, save } = setup();

    const input = screen.getByRole('textbox', { name: 'Principal' });
    await user.clear(input);
    await user.type(input, '#12');
    await user.click(save());

    expect(await screen.findByText(/color hex completo/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('si guardar falla, lo escrito se queda para reintentar', async () => {
    const user = userEvent.setup();
    const { onSubmit, save } = setup(jest.fn().mockRejectedValue(new Error('boom')));

    const cta = screen.getByRole('textbox', { name: 'Frase del cupón' });
    await user.clear(cta);
    await user.type(cta, 'NUEVO');
    await user.click(save());

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(cta).toHaveValue('NUEVO');
    expect(save()).toBeEnabled();
  });
});
