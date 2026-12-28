'use client';

import { useStoreById } from '@/hooks/fetching/stores/useStoreById';
import { useStoreSearch } from '@/hooks/fetching/stores/useStoreSearch';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { updateStorePatch } from '@/services/store.service';
import { apiErrorMessage } from '@/utils/api-error';
import { Autocomplete, Box, Button, TextField, Typography } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { kitButton, PanelCard } from '../../panel-kit';

/** Una tienda elegible: sólo hace falta su identificador y cómo se llama. */
interface Target {
  slug: string;
  name: string;
}

/**
 * El campo y su «Guardar». Vacío = la tienda muestra su propio linktree.
 * Se monta de nuevo (`key`) cada vez que cambia lo guardado.
 */
function AliasForm({ storeId, saved }: { storeId: string; saved: string }) {
  const queryClient = useQueryClient();
  // De la tienda guardada sólo se conoce su identificador: se muestra tal cual.
  const [target, setTarget] = useState<Target | null>(saved ? { slug: saved, name: saved } : null);
  const [term, setTerm] = useState('');
  const { options, loading, needsMoreChars } = useStoreSearch(term);

  const choices = useMemo(() => {
    const found: Target[] = options
      .filter((store) => store._id !== storeId && store.slug)
      .map((store) => ({ slug: store.slug as string, name: store.name || (store.slug as string) }));
    // Lo elegido siempre está entre las opciones, aunque la búsqueda ya no lo traiga.
    return target && !found.some((option) => option.slug === target.slug)
      ? [target, ...found]
      : found;
  }, [options, storeId, target]);

  const noOptionsText = needsMoreChars
    ? 'Escribe al menos 2 letras'
    : term.trim()
      ? 'Sin resultados'
      : 'Escribe el nombre de la tienda';

  const chosen = target?.slug ?? '';
  const dirty = chosen !== saved;
  useUnsavedChanges(dirty);

  const save = useMutation({
    mutationFn: (slug: string) => updateStorePatch(storeId, { linktreeStoreSlug: slug }),
    onSuccess: (_result, slug) => {
      toast.success(
        slug ? 'El linktree ahora muestra el de la otra tienda' : 'El linktree vuelve a ser el propio'
      );
      return queryClient.invalidateQueries({ queryKey: ['store', storeId] });
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'No se pudo guardar. Intenta de nuevo.')),
  });

  return (
    <>
      <Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
        <Typography
          component="label"
          htmlFor="linktree-alias"
          sx={{ display: 'block', fontSize: 12.5, fontWeight: 600, mb: 0.75 }}
        >
          Mostrar el linktree de
        </Typography>
        <Autocomplete
          id="linktree-alias"
          value={target}
          onChange={(_, value) => setTarget(value)}
          // Sólo lo que la persona escribe dispara la búsqueda (no el nombre ya elegido).
          onInputChange={(_, value, reason) => {
            if (reason === 'input') setTerm(value);
          }}
          options={choices}
          // La búsqueda la hace el servidor: acá no se vuelve a filtrar.
          filterOptions={(all) => all}
          loading={loading}
          getOptionLabel={(option) => option.name}
          isOptionEqualToValue={(a, b) => a.slug === b.slug}
          noOptionsText={noOptionsText}
          loadingText="Buscando tiendas…"
          clearText="Volver a esta misma tienda"
          renderInput={(params) => (
            <TextField
              {...params}
              size="small"
              placeholder="Esta misma tienda"
              sx={{
                '& .MuiOutlinedInput-root': { borderRadius: '12px' },
                '& .MuiInputBase-input': { fontSize: 13.5 },
              }}
            />
          )}
        />
      </Box>
      <Button
        sx={kitButton.outline}
        disabled={!dirty || save.isPending}
        onClick={() => save.mutate(chosen)}
      >
        {save.isPending ? 'Guardando…' : 'Guardar'}
      </Button>
    </>
  );
}

/**
 * «Linktree compartido» (`Store.linktreeStoreSlug`): el linktree de esta tienda
 * abre el de otra sucursal (ofertas, Mi cuenta, listas, todo). Vacío = el propio.
 */
export function LinktreeAliasCard({ storeId }: { storeId: string }) {
  const { data: store } = useStoreById(storeId);
  const saved = store?.linktreeStoreSlug || '';

  return (
    <PanelCard
      sx={{
        px: 2.5,
        py: 2.25,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        gap: 1.5,
      }}
    >
      <Box sx={{ flex: '999 1 300px', minWidth: 0 }}>
        <Typography
          component="h2"
          sx={{ m: 0, fontSize: 14.5, fontWeight: 700 }}
        >
          Linktree compartido
        </Typography>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mt: 0.25, lineHeight: 1.5 }}>
          Si esta tienda usa las ofertas de otra sucursal, elige cuál. Si no, déjalo vacío y
          muestra el suyo.
        </Typography>
      </Box>
      {/* Sin la tienda cargada no se sabe qué hay guardado: no se ofrece cambiarlo. */}
      {store && (
        <AliasForm
          key={saved}
          storeId={storeId}
          saved={saved}
        />
      )}
    </PanelCard>
  );
}
