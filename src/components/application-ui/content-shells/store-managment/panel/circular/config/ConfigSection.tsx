'use client';

/**
 * Ajustes del circular y las listas de la tienda, en UNA tarjeta: las opciones a la vista,
 * los dos campos y un solo «Guardar ajustes» que manda sólo lo que cambió. Apagar la lista y
 * pasar a «Sólo flyer» siguen pidiendo confirmación antes de guardar.
 *
 * Contenedor: el formulario y los hooks viven acá; las filas sólo pintan.
 */
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import {
  Box,
  Button,
  FormControlLabel,
  Link as MuiLink,
  Switch,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import { useState, type ReactNode } from 'react';
import { Controller, useForm, useWatch, type Control } from 'react-hook-form';
import { linktreeUrl } from 'src/utils/sweepstouch-urls';
import { kitButton, PanelCard, panelDivider } from '../../../panel-kit';
import { digits, prettyPhone, validateListsLink, validateListsPhone } from '../domain/phone';
import { FlyerOnlyDialog } from './FlyerOnlyDialog';
import { NoListDialog } from './NoListDialog';
import { LabeledField, OptionRow, SettingsRow } from './OptionRow';
import { changedGroups, GROUP_FIELDS, savedShape, type SettingsValues } from './settings';
import { useSaveSettings } from './use-save-settings';

type Props = {
  storeId: string;
  storeSlug: string;
  flyerOnly?: boolean;
  circularssUrl?: string;
  circularPriority?: 'circularss' | 'panel';
  listsEnabled?: boolean;
  listsLinkUrl?: string;
  listsPhone?: string;
  listsPhoneEnabled?: boolean;
  /** Botones al pie, a la izquierda de «Guardar ajustes» (los bloques plegados). */
  footerActions?: ReactNode;
};

/** Lo que se quiso guardar espera acá mientras se contestan las confirmaciones. */
type Asking = { values: SettingsValues; noList: boolean; flyerOnly: boolean };

const fieldSx = { '& .MuiInputBase-root': { borderRadius: '12px', fontSize: 13.5 } } as const;

/** Qué va a decir el bot con ese número: se lee debajo del campo. */
function PhoneHint({ control }: { control: Control<SettingsValues> }) {
  const [phone, on] = useWatch({ control, name: ['listsPhone', 'listsPhoneEnabled'] });
  if (!on) return <>Apagado: el bot no muestra ningún número de la tienda.</>;
  if (digits(phone || '').length < 10)
    return <>Falta el número: escríbelo para que el bot lo muestre.</>;
  // El texto es el del bot (en inglés, así le llega al cliente).
  return (
    <>Sale al final de los mensajes del bot: «📞 Questions? Contact the store: {prettyPhone(phone)}»</>
  );
}

/** Sólo con «No quiere»: el link que ocupa el lugar de la lista. */
function NoListLink({
  control,
  children,
}: {
  control: Control<SettingsValues>;
  children: ReactNode;
}) {
  const on = useWatch({ control, name: 'listsEnabled' });
  return on ? null : <SettingsRow>{children}</SettingsRow>;
}

export default function ConfigSection({
  storeId,
  storeSlug,
  flyerOnly = false,
  circularssUrl = '',
  circularPriority = 'circularss',
  listsEnabled = true,
  listsLinkUrl = '',
  listsPhone = '',
  listsPhoneEnabled = false,
  footerActions,
}: Props) {
  const theme = useTheme();
  const { control, register, handleSubmit, formState, resetField } = useForm<SettingsValues>({
    defaultValues: {
      flyerOnly,
      listsEnabled,
      listsLinkUrl,
      panelFirst: circularPriority === 'panel',
      circularssUrl,
      listsPhone,
      listsPhoneEnabled,
    },
  });
  const { errors, dirtyFields, isDirty } = formState;
  const settings = useSaveSettings(storeId, storeSlug);
  useUnsavedChanges(isDirty);
  const [asking, setAsking] = useState<Asking | null>(null);

  const persist = async (values: SettingsValues) => {
    const saved = await settings.save(values, changedGroups(dirtyFields));
    // Lo guardado pasa a ser el punto de partida; lo que falló queda marcado como pendiente.
    const next = savedShape(values);
    saved
      .flatMap((g) => GROUP_FIELDS[g])
      .forEach((field) => resetField(field, { defaultValue: next[field] }));
    setAsking(null);
  };

  const onSubmit = (values: SettingsValues) => {
    const noList = !!dirtyFields.listsEnabled && !values.listsEnabled;
    const onlyFlyer = !!dirtyFields.flyerOnly && values.flyerOnly;
    if (noList || onlyFlyer) setAsking({ values, noList, flyerOnly: onlyFlyer });
    else void persist(values);
  };

  /** Una confirmación contestada: sigue la otra si hace falta; si no, se guarda. */
  const confirm = (kind: 'noList' | 'flyerOnly') => {
    if (!asking) return;
    const rest = { ...asking, [kind]: false };
    if (rest.noList || rest.flyerOnly) setAsking(rest);
    else void persist(asking.values);
  };

  const { ref: linkRef, ...linkField } = register('circularssUrl', {
    validate: (v) => !v.trim() || /^https?:\/\//i.test(v.trim()) || 'Debe empezar con http(s)://',
  });
  const { ref: phoneRef, ...phoneField } = register('listsPhone', {
    validate: (v, f) => validateListsPhone(v, f.listsPhoneEnabled),
  });
  const { ref: altRef, ...altField } = register('listsLinkUrl', { validate: validateListsLink });

  return (
    <PanelCard
      component="form"
      noValidate
      onSubmit={handleSubmit(onSubmit)}
    >
      <Controller
        name="flyerOnly"
        control={control}
        render={({ field }) => (
          <OptionRow
            title="¿De dónde salen los productos?"
            hint="Con «Sólo flyer» el circular semanal no carga nada: la lista vive del arte de las campañas."
            value={field.value ? 'flyer' : 'both'}
            onChange={(v) => field.onChange(v === 'flyer')}
            options={[
              { value: 'both', label: 'Circular + flyer' },
              { value: 'flyer', label: 'Sólo flyer' },
            ]}
          />
        )}
      />
      <Controller
        name="listsEnabled"
        control={control}
        render={({ field }) => (
          <OptionRow
            title="¿La tienda quiere lista?"
            hint="Con «No quiere» la IA deja de cargar productos y el cliente no ve la lista."
            value={field.value ? 'yes' : 'no'}
            onChange={(v) => field.onChange(v === 'yes')}
            options={[
              { value: 'yes', label: 'Sí quiere' },
              { value: 'no', label: 'No quiere' },
            ]}
          />
        )}
      />
      {/* El link sólo tiene sentido con la lista apagada: con «Sí quiere» ni se muestra. */}
      <NoListLink control={control}>
        <Box sx={{ flex: '1 1 300px', minWidth: 0 }}>
          <LabeledField
            id="ci-alt-link"
            label="Link que ocupa el lugar de la lista (opcional)"
          >
            <TextField
              {...altField}
              id="ci-alt-link"
              inputRef={altRef}
              size="small"
              fullWidth
              placeholder="https://…"
              error={!!errors.listsLinkUrl}
              helperText={
                errors.listsLinkUrl?.message ||
                'El linktree y Mi cuenta abren este link. Vacío: no se muestra nada.'
              }
              sx={fieldSx}
            />
          </LabeledField>
        </Box>
      </NoListLink>
      <Controller
        name="panelFirst"
        control={control}
        render={({ field }) => (
          <OptionRow
            title="¿Qué circular abre el linktree?"
            hint="El PDF que subes en este panel o el que publica Circularss."
            value={field.value ? 'panel' : 'circularss'}
            onChange={(v) => field.onChange(v === 'panel')}
            options={[
              { value: 'panel', label: 'El subido aquí' },
              { value: 'circularss', label: 'El de Circularss' },
            ]}
            extra={
              storeSlug ? (
                <MuiLink
                  href={linktreeUrl(storeSlug)}
                  target="_blank"
                  rel="noopener noreferrer"
                  underline="hover"
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.5,
                    fontSize: 12.5,
                    fontWeight: 600,
                  }}
                >
                  Ver el linktree
                  <OpenInNewRoundedIcon sx={{ fontSize: 14 }} />
                </MuiLink>
              ) : undefined
            }
          />
        )}
      />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
          gap: 1.75,
          px: 2.25,
          py: 2,
          borderBottom: `1px solid ${panelDivider(theme)}`,
        }}
      >
        <LabeledField
          id="ci-link"
          label="Link del circular de la tienda"
        >
          <TextField
            {...linkField}
            id="ci-link"
            inputRef={linkRef}
            type="url"
            size="small"
            fullWidth
            placeholder="https://…"
            error={!!errors.circularssUrl}
            helperText={
              errors.circularssUrl?.message ||
              'De ahí se trae el circular de la semana. Vacío: se sube a mano.'
            }
            sx={fieldSx}
          />
        </LabeledField>
        <LabeledField
          id="ci-wa"
          label="WhatsApp de la tienda para dudas de la lista"
        >
          <TextField
            {...phoneField}
            id="ci-wa"
            inputRef={phoneRef}
            type="tel"
            size="small"
            fullWidth
            placeholder="Sin número: no se muestra en el bot"
            error={!!errors.listsPhone}
            helperText={errors.listsPhone?.message || <PhoneHint control={control} />}
            inputProps={{ inputMode: 'tel' }}
            sx={fieldSx}
          />
          <Controller
            name="listsPhoneEnabled"
            control={control}
            render={({ field }) => (
              <FormControlLabel
                sx={{ mt: 0.25 }}
                control={
                  <Switch
                    size="small"
                    checked={field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                  />
                }
                label={
                  <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                    Mostrar este número en el bot
                  </Typography>
                }
              />
            )}
          />
        </LabeledField>
      </Box>

      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.25,
          px: 2.25,
          py: 1.75,
        }}
      >
        {footerActions}
        <Box sx={{ flex: '1 1 40px' }} />
        <Button
          type="submit"
          disabled={settings.isPending || !isDirty}
          sx={kitButton.primary}
        >
          {settings.isPending ? 'Guardando…' : 'Guardar ajustes'}
        </Button>
      </Box>

      <NoListDialog
        open={!!asking?.noList}
        busy={settings.isPending}
        onClose={() => setAsking(null)}
        onConfirm={() => confirm('noList')}
      />
      <FlyerOnlyDialog
        open={!!asking && !asking.noList && asking.flyerOnly}
        busy={settings.isPending}
        onClose={() => setAsking(null)}
        onConfirm={() => confirm('flyerOnly')}
      />
    </PanelCard>
  );
}
