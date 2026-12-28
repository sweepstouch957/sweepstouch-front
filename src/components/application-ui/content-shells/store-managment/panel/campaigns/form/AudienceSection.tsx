'use client';

import { tint } from '@/theme/semantic';
import { Autocomplete, Box, ButtonBase, Stack, TextField, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import { recipientPhonesOf, recipientsProblem, type RecipientOption } from './campaignPayload';
import FormSection from './FormSection';
import type { CampaignFormInputs } from './types';
import { useRecipientSearch } from './useCampaignForm';

const phoneOf = (o: RecipientOption) => String(typeof o === 'string' ? o : o?.phoneNumber || '');
const nameOf = (o: RecipientOption) =>
  typeof o === 'string' ? '' : [o.firstName, o.lastName].filter(Boolean).join(' ');

/**
 * Paso 3: toda la base activa o sólo algunos números (pruebas y envíos puntuales). La opción
 * elegida es un campo del formulario (`audienceMode`): con "Sólo algunos" y sin un número
 * completo la campaña NO se agenda, nunca cae a toda la base.
 */
export default function AudienceSection({
  storeId,
  totalAudience,
}: {
  storeId?: string;
  totalAudience: number;
}) {
  const { control, setValue } = useFormContext<CampaignFormInputs>();
  const [mode, recipients] = useWatch({ control, name: ['audienceMode', 'recipients'] });
  const some = mode === 'some';
  const count = recipientPhonesOf(recipients).length;

  const sendToAll = () => {
    setValue('audienceMode', 'all', { shouldDirty: true });
    setValue('recipients', [], { shouldDirty: true, shouldValidate: true });
  };
  const sendToSome = () => setValue('audienceMode', 'some', { shouldDirty: true });

  return (
    <FormSection
      step={3}
      title="Audiencia"
      hint="A quién le llega esta campaña."
    >
      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
        <AudienceOption
          selected={!some}
          onClick={sendToAll}
          title="Toda la base activa"
        >
          <Typography
            component="span"
            sx={{ fontSize: 18, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
          >
            {totalAudience.toLocaleString()}
          </Typography>{' '}
          clientes
        </AudienceOption>
        <AudienceOption
          selected={some}
          onClick={sendToSome}
          title="Sólo algunos números"
        >
          Elige clientes de la tienda o pega teléfonos. Para pruebas y envíos puntuales.
        </AudienceOption>
      </Box>

      {some && (
        <RecipientsField
          storeId={storeId}
          count={count}
        />
      )}
      <Typography
        variant="body2"
        color={some && !count ? 'error.main' : 'text.secondary'}
        sx={{ mt: 1.5 }}
      >
        {!some
          ? `Se envía a toda la audiencia activa de la tienda (${totalAudience.toLocaleString()} clientes).`
          : count
            ? `Sale sólo a ${count} destinatario(s).`
            : 'Todavía no hay ningún número completo: así la campaña no se puede agendar.'}
      </Typography>
    </FormSection>
  );
}

function AudienceOption({
  selected,
  onClick,
  title,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <ButtonBase
      onClick={onClick}
      aria-pressed={selected}
      sx={{
        display: 'block',
        textAlign: 'left',
        p: 2,
        minHeight: 84,
        borderRadius: 2,
        border: '2px solid',
        borderColor: selected ? 'primary.main' : 'divider',
        bgcolor: (t) => (selected ? tint(t, 'primary', 0.06) : 'background.paper'),
        transition: 'border-color .15s, background-color .15s',
        '&:hover': { borderColor: 'primary.main' },
        '&.Mui-focusVisible': {
          outline: '2px solid',
          outlineColor: 'text.primary',
          outlineOffset: 2,
        },
      }}
    >
      <Typography
        variant="subtitle2"
        fontWeight={800}
      >
        {title}
      </Typography>
      <Typography
        variant="body2"
        color="text.secondary"
        component="div"
        sx={{ mt: 0.5 }}
      >
        {children}
      </Typography>
    </ButtonBase>
  );
}

/** Buscador de clientes de la tienda; también acepta un teléfono escrito a mano + Enter. */
function RecipientsField({ storeId, count }: { storeId?: string; count: number }) {
  const { control } = useFormContext<CampaignFormInputs>();
  const search = useRecipientSearch(storeId);
  return (
    <Controller
      name="recipients"
      control={control}
      rules={{
        validate: (value, form) =>
          recipientsProblem(form.audienceMode === 'some' ? 'some' : 'all', value, search.input) ||
          true,
      }}
      render={({ field, fieldState }) => (
        <Autocomplete
          multiple
          freeSolo
          size="small"
          sx={{ mt: 2 }}
          options={search.options}
          value={field.value || []}
          inputValue={search.input}
          onInputChange={(_, v) => search.setInput(v)}
          onChange={(_, v) => field.onChange(v)}
          onBlur={field.onBlur}
          loading={search.loading}
          // Los resultados ya vienen filtrados del backend.
          filterOptions={(x) => x}
          getOptionLabel={(o) =>
            typeof o === 'string' ? o : `${nameOf(o) || 'Cliente'} · ${phoneOf(o)}`
          }
          isOptionEqualToValue={(o, v) => phoneOf(o) === phoneOf(v)}
          renderOption={(props, o) => (
            <li
              key={(typeof o !== 'string' && o._id) || phoneOf(o)}
              {...props}
            >
              <Stack minWidth={0}>
                <Typography
                  variant="body2"
                  fontWeight={600}
                  noWrap
                >
                  {nameOf(o) || 'Sin nombre'}
                  {typeof o !== 'string' && o.email ? ` · ${o.email}` : ''}
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  {phoneOf(o)}
                </Typography>
              </Stack>
            </li>
          )}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Destinatarios"
              placeholder="Buscar nombre o teléfono, o pegar un número y Enter…"
              error={!!fieldState.error}
              helperText={
                fieldState.error?.message ||
                (count
                  ? 'Para volver a toda la base, elige "Toda la base activa".'
                  : 'Busca por nombre o teléfono, o escribe el número completo (10 dígitos) y presiona Enter.')
              }
            />
          )}
        />
      )}
    />
  );
}
