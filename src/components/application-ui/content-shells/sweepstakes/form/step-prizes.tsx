'use client';

import { usePrizes } from '@/hooks/fetching/sweepstakes/usePrizes';
import type { Prize } from '@/services/sweepstakes.service';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import { Autocomplete, Avatar, Box, Button, IconButton, TextField, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { kitButton } from '../../store-managment/panel-kit';
import type { SweepstakeFormValues } from './form-model';
import PrizeDialog from './prize-dialog';
import Question, { inputSx } from './question';

const money = (value?: number) => (value ? `$${value.toLocaleString('en-US')}` : '');

/** Los premios elegidos, en el orden en que se eligieron. */
export function useSelectedPrizes(ids: string[] = []) {
  const { data: prizes = [], isLoading } = usePrizes();
  const selected = useMemo(
    () => ids.map((id) => prizes.find((p) => p._id === id)).filter(Boolean) as Prize[],
    [ids, prizes]
  );
  return { prizes, selected, isLoading };
}

function PrizeLine({ prize }: { prize: Prize }) {
  return (
    <>
      <Avatar
        src={prize.image || undefined}
        alt=""
        variant="rounded"
        sx={{ width: 40, height: 40, borderRadius: '10px', bgcolor: 'action.hover', color: 'text.secondary' }}
      >
        <EmojiEventsOutlinedIcon fontSize="small" />
      </Avatar>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 13.5, fontWeight: 600, overflowWrap: 'anywhere' }}>{prize.name}</Typography>
        <Typography
          sx={{ fontSize: 12.5, color: 'text.secondary' }}
          noWrap
        >
          {[money(prize.value), prize.description].filter(Boolean).join(' · ')}
        </Typography>
      </Box>
    </>
  );
}

/** Paso 2: buscar premios, verlos elegidos o crear uno sin salir. */
export default function StepPrizes() {
  const { watch, setValue, formState } = useFormContext<SweepstakeFormValues>();
  const ids = watch('prizeIds') || [];
  const { prizes, selected, isLoading } = useSelectedPrizes(ids);
  const [creating, setCreating] = useState(false);
  const optional = watch('optinType') === 'ceo';

  const change = (next: string[]) =>
    setValue('prizeIds', next, { shouldDirty: true, shouldValidate: formState.isSubmitted || !!next.length });

  return (
    <>
      <Question
        label="Buscar un premio"
        help={
          optional
            ? 'Este tipo de evento no necesita premio: puedes seguir sin elegir.'
            : 'Escribe el nombre y tócalo para agregarlo. Puedes poner varios.'
        }
        htmlFor="sorteo-premios"
        optional={optional}
      >
        <Autocomplete
          id="sorteo-premios"
          // Sin valor propio: al elegir uno pasa a la lista de abajo y el buscador queda limpio.
          value={null}
          blurOnSelect
          clearOnBlur
          options={prizes.filter((p) => !ids.includes(p._id as string))}
          loading={isLoading}
          loadingText="Cargando premios…"
          noOptionsText="No hay premios con ese nombre. Créalo con el botón de abajo."
          getOptionLabel={(p) => p.name}
          getOptionKey={(p) => p._id as string}
          onChange={(_, prize) => prize && change([...ids, prize._id as string])}
          renderOption={({ key, ...props }, prize) => (
            <Box
              component="li"
              {...props}
              key={prize._id}
              sx={{ gap: 1.25 }}
            >
              <PrizeLine prize={prize} />
            </Box>
          )}
          renderInput={(params) => (
            <TextField
              {...params}
              placeholder="Ej.: televisor"
              error={!!formState.errors.prizeIds}
              helperText={formState.errors.prizeIds?.message}
              sx={inputSx}
            />
          )}
        />
      </Question>

      {selected.length > 0 && (
        <Box
          component="ul"
          aria-label="Premios elegidos"
          sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1 }}
        >
          {selected.map((prize) => (
            <Box
              component="li"
              key={prize._id}
              sx={{
                px: 1.5,
                py: 1,
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                borderRadius: '12px',
                border: '1px solid',
                borderColor: 'divider',
              }}
            >
              <PrizeLine prize={prize} />
              <IconButton
                aria-label={`Quitar ${prize.name}`}
                onClick={() => change(ids.filter((id) => id !== prize._id))}
              >
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </Box>
          ))}
        </Box>
      )}

      <Box>
        <Button
          startIcon={<AddRoundedIcon fontSize="small" />}
          onClick={() => setCreating(true)}
          sx={kitButton.outline}
        >
          Crear un premio nuevo
        </Button>
      </Box>

      {creating && (
        <PrizeDialog
          onClose={() => setCreating(false)}
          onCreated={(prize) => change([...ids, prize._id as string])}
        />
      )}
    </>
  );
}
