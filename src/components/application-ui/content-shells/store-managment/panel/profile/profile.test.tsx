import { updateStorePatch } from '@/services/store.service';
import { act } from '@testing-library/react';
import { renderHookWithClient } from 'src/test-utils/render';
import { pauseState } from './dates';
import { buildProfilePatch, buildProfileValues } from './profile-form';
import { useSaveStoreProfile } from './use-save-store-profile';

jest.mock('@/services/store.service', () => ({
  ...jest.requireActual('@/services/store.service'),
  updateStorePatch: jest.fn(),
}));

const store = {
  _id: 's1',
  id: 's1',
  name: 'Mi Super',
  slug: 'mi-super',
  status: 'active',
  active: true,
  circularssUrl: '',
  location: { type: 'Point', coordinates: [-74, 40.7] },
  contactInfo: [],
  pauseHistory: [],
  contracts: [],
} as any;

describe('perfil: lo que se guarda', () => {
  it('sin cambios no manda nada, aunque a la tienda le falten campos opcionales', () => {
    // Antes escribía defaults que nadie eligió (type, membershipType, socialLinks…).
    expect(buildProfilePatch(store, buildProfileValues(store))).toEqual({});
  });

  it('la URL del circular se guarda (antes nunca viajaba) y sólo eso', () => {
    const values = { ...buildProfileValues(store), circularssUrl: ' https://c.example/x ' };
    expect(buildProfilePatch(store, values)).toEqual({ circularssUrl: 'https://c.example/x' });
  });

  it('cambiar el estado manda también `active`', () => {
    const values = { ...buildProfileValues(store), status: 'suspended' as const };
    expect(buildProfilePatch(store, values)).toEqual({ status: 'suspended', active: false });
  });

  it('media coordenada no mueve la tienda', () => {
    const values = { ...buildProfileValues(store), lng: '-73.9', lat: '' };
    expect(buildProfilePatch(store, values).location).toBeUndefined();
  });
});

describe('pausas', () => {
  it('una pausa futura no dice "En curso"', () => {
    expect(pauseState({ startDate: '2026-12-30', endDate: '2027-01-05' }, '2026-12-23')).toBe(
      'upcoming'
    );
    expect(pauseState({ startDate: '2026-12-20', endDate: '2026-12-25' }, '2026-12-23')).toBe(
      'current'
    );
  });
});

describe('guardar el perfil actualiza la ficha', () => {
  it('pone la respuesta en caché e invalida la tienda', async () => {
    (updateStorePatch as jest.Mock).mockResolvedValue({ ...store, name: 'Nuevo' });
    const { result, client } = renderHookWithClient(() => useSaveStoreProfile('s1'));
    client.setQueryData(['store', 's1'], store);
    const spy = jest.spyOn(client, 'invalidateQueries');
    await act(() => result.current.mutateAsync({ name: 'Nuevo' } as any));
    expect((client.getQueryData(['store', 's1']) as any).name).toBe('Nuevo');
    expect(spy).toHaveBeenCalledWith({ queryKey: ['store', 's1'] });
  });

  it('si el backend falla, rechaza (la tarjeta queda abierta con los datos)', async () => {
    (updateStorePatch as jest.Mock).mockRejectedValue({ response: { data: { error: 'boom' } } });
    const { result } = renderHookWithClient(() => useSaveStoreProfile('s1'));
    await expect(act(() => result.current.mutateAsync({ name: 'X' } as any))).rejects.toBeTruthy();
  });
});
