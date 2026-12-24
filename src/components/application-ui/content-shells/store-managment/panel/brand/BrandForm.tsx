'use client';

import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import type { Store } from '@/services/store.service';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  alpha,
  Autocomplete,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Controller,
  FormProvider,
  useForm,
  useFormContext,
  useFormState,
  useWatch,
} from 'react-hook-form';
import toast from 'react-hot-toast';
import { FilterPill, kitButton, PanelCard, Segmented, StatusPill } from '../../panel-kit';
import { SectionActions as HeaderActions } from '../../SectionFrame';
import {
  brandSchema,
  buildBrandValues,
  COLOR_FIELDS,
  COLOR_NAMES,
  HEADER_STYLE_LABEL,
  isLowContrast,
  type BrandFormValues,
  type HeaderStyle,
} from './brand-form';
import BrandPhonePreview, { type PreviewView } from './BrandPhonePreview';
import ColorField from './ColorField';
import LogoInput from './LogoInput';

/** Una marca del catálogo, con lo que esta pantalla lee de ella. */
export interface BrandOption {
  _id?: string;
  id?: string;
  name?: string;
  image?: string;
}

const optionId = (brand: BrandOption) => String(brand._id ?? brand.id ?? '');

const HEADER_STYLES = Object.entries(HEADER_STYLE_LABEL) as [HeaderStyle, string][];

const PREVIEW_VIEWS: ReadonlyArray<{ value: PreviewView; label: string }> = [
  { value: 'form', label: 'Formulario' },
  { value: 'coupon', label: 'Cupón' },
];

const labelSx = { display: 'block', fontSize: 12.5, fontWeight: 600, mb: 0.75 } as const;
const hintSx = { fontSize: 12, color: 'text.secondary', mt: 0.75, lineHeight: 1.45 } as const;
const inputSx = {
  '& .MuiOutlinedInput-root': { borderRadius: '12px' },
  '& .MuiInputBase-input': { fontSize: 13.5 },
} as const;

/** Título de tarjeta con su aclaración debajo y, si hace falta, una acción a la derecha. */
function CardHead({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}>
      <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
        <Typography
          component="h2"
          sx={{ m: 0, fontSize: 14.5, fontWeight: 700 }}
        >
          {title}
        </Typography>
        {hint && (
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mt: 0.25 }}>{hint}</Typography>
        )}
      </Box>
      {action}
    </Box>
  );
}

function BrandSelect({
  brands,
  loading,
  failed,
}: {
  brands: BrandOption[];
  loading: boolean;
  failed: boolean;
}) {
  const { control, getValues, setValue } = useFormContext<BrandFormValues>();

  if (failed)
    return (
      <Alert severity="warning">
        No se pudieron cargar las marcas. La marca de la tienda no cambia; recarga para elegir
        otra.
      </Alert>
    );

  return (
    <Controller
      name="brand"
      control={control}
      render={({ field }) => {
        const selected = brands.find((brand) => optionId(brand) === field.value) ?? null;
        return (
          <Autocomplete
            options={brands}
            loading={loading}
            value={selected}
            onBlur={field.onBlur}
            onChange={(_, brand) => {
              // Vaciar el campo desasocia la marca al guardar.
              field.onChange(brand ? optionId(brand) : '');
              // La marca presta su logo sólo si la tienda no tiene uno.
              if (brand?.image && !getValues('logo').url) {
                setValue('logo', { url: brand.image, file: null }, { shouldDirty: true });
              }
            }}
            getOptionLabel={(brand) => brand.name || ''}
            isOptionEqualToValue={(a, b) => optionId(a) === optionId(b)}
            noOptionsText="Sin marcas"
            loadingText="Cargando marcas…"
            clearText="Quitar marca"
            renderOption={(props, brand) => (
              <Box
                component="li"
                {...props}
                key={optionId(brand)}
                sx={{ gap: 1.5 }}
              >
                <Avatar
                  src={brand.image}
                  variant="rounded"
                  sx={{ width: 28, height: 28, bgcolor: 'action.hover', flexShrink: 0 }}
                />
                <Typography sx={{ fontSize: 13.5, fontWeight: 500 }}>{brand.name}</Typography>
              </Box>
            )}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder={loading ? 'Cargando marcas…' : 'Sin marca'}
                size="small"
                sx={inputSx}
                inputProps={{ ...params.inputProps, 'aria-label': 'Marca del catálogo' }}
              />
            )}
          />
        );
      }}
    />
  );
}

/** Los cinco colores, "Restaurar colores" y el aviso cuando el botón no se lee. */
function ColorsCard() {
  const { control, resetField } = useFormContext<BrandFormValues>();
  const { dirtyFields } = useFormState({ control, name: COLOR_NAMES });
  const [primary, textOnPrimary] = useWatch({ control, name: ['primaryColor', 'textOnPrimary'] });
  const touched = COLOR_NAMES.some((name) => dirtyFields[name]);

  return (
    <PanelCard sx={{ p: 2.5 }}>
      <CardHead
        title="Colores"
        hint="Toca un color para cambiarlo. La vista previa se actualiza sola."
        action={
          <Button
            sx={kitButton.outline}
            disabled={!touched}
            // Vuelven a los colores guardados de la tienda; el resto del formulario no se toca.
            onClick={() => COLOR_NAMES.forEach((name) => resetField(name))}
          >
            Restaurar colores
          </Button>
        }
      />
      <Box
        sx={{
          mt: 2,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(270px, 100%), 1fr))',
          gap: 1.25,
        }}
      >
        {COLOR_FIELDS.map((color) => (
          <ColorField
            key={color.name}
            {...color}
          />
        ))}
      </Box>
      {isLowContrast(primary, textOnPrimary) && (
        <Box
          role="status"
          sx={{
            mt: 1.5,
            px: 1.75,
            py: 1.5,
            borderRadius: '12px',
            border: '1px solid',
            borderColor: (theme) => alpha(theme.palette.warning.main, 0.45),
            bgcolor: (theme) => alpha(theme.palette.warning.main, 0.12),
            fontSize: 13,
            lineHeight: 1.45,
          }}
        >
          <Box
            component="span"
            sx={{ fontWeight: 700 }}
          >
            El texto del botón casi no se lee.
          </Box>{' '}
          Elige un color de texto más claro o más oscuro que el color principal.
        </Box>
      )}
    </PanelCard>
  );
}

/** Texto registrado sin controlar: escribir no repinta el formulario. */
function TextInput({
  name,
  label,
  hint,
}: {
  name: 'ctaText' | 'footerText';
  label: string;
  hint: string;
}) {
  const { register } = useFormContext<BrandFormValues>();
  const { ref, ...field } = register(name);
  const id = `brand-${name}`;
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography
        component="label"
        htmlFor={id}
        sx={labelSx}
      >
        {label}
      </Typography>
      <TextField
        id={id}
        fullWidth
        size="small"
        inputRef={ref}
        sx={inputSx}
        {...field}
      />
      <Typography sx={hintSx}>{hint}</Typography>
    </Box>
  );
}

/** Los cuatro estilos a la vista: se elige tocando, sin abrir un desplegable. */
function HeaderStylePicker() {
  const { control } = useFormContext<BrandFormValues>();
  return (
    <Controller
      name="headerStyle"
      control={control}
      render={({ field }) => (
        <Box
          role="group"
          aria-label="Estilo del encabezado"
        >
          <Typography sx={{ ...labelSx, mt: 2 }}>Estilo del encabezado</Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {HEADER_STYLES.map(([value, label]) => (
              <FilterPill
                key={value}
                label={label}
                active={field.value === value}
                onClick={() => field.onChange(value)}
              />
            ))}
          </Box>
          <Typography sx={hintSx}>
            Se guarda con la tienda. Las plantillas de hoy todavía no lo usan, así que por ahora
            sólo cambia esta vista previa.
          </Typography>
        </Box>
      )}
    />
  );
}

function PreviewCard({ storeName }: { storeName?: string }) {
  const [view, setView] = useState<PreviewView>('form');
  const values = useWatch<BrandFormValues>() as BrandFormValues;

  return (
    <PanelCard sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 1.75 }}>
      <CardHead
        title="Vista previa"
        action={
          <Segmented
            value={view}
            onChange={(next) => setView(next)}
            options={PREVIEW_VIEWS}
            ariaLabel="Qué mostrar en la vista previa"
          />
        }
      />
      <BrandPhonePreview
        values={values}
        view={view}
        storeName={storeName}
      />
      <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
        Refleja cada cambio: colores, frase, pie y estilo del encabezado.
      </Typography>
    </PanelCard>
  );
}

/**
 * Formulario de "Marca y colores". No sabe de red: recibe la tienda y las
 * marcas, y entrega los valores a guardar.
 */
export default function BrandForm({
  store,
  storeName,
  brands,
  brandsLoading,
  brandsFailed,
  saving,
  onSubmit,
}: {
  store: Pick<Store, 'mmsTheme' | 'brand'>;
  /** Nombre de la tienda, para el encabezado de la vista previa. */
  storeName?: string;
  brands: BrandOption[];
  brandsLoading: boolean;
  brandsFailed: boolean;
  saving: boolean;
  /** Guarda y devuelve la tienda guardada (`null` si no había nada que mandar). Si falla, rechaza. */
  onSubmit: (values: BrandFormValues) => Promise<Pick<Store, 'mmsTheme' | 'brand'> | null>;
}) {
  const storeValues = useMemo(() => buildBrandValues(store), [store]);
  const form = useForm<BrandFormValues>({
    defaultValues: storeValues,
    mode: 'onChange',
    resolver: zodResolver(brandSchema, undefined, { raw: true }),
  });
  const { isDirty } = form.formState;

  // Sin cambios locales, el formulario sigue a la tienda (un refresco trae lo que
  // guardó otra persona). Con cambios, no: lo escrito no se pisa.
  useEffect(() => {
    if (!form.formState.isDirty) form.reset(storeValues);
  }, [storeValues, form]);

  // Salir de la sección, cerrar o recargar con cambios sin guardar pide confirmación.
  useUnsavedChanges(isDirty);

  const submit = form.handleSubmit(
    async (values) => {
      try {
        const updated = await onSubmit(values);
        form.reset(buildBrandValues(updated ?? store));
      } catch {
        // El aviso lo da la mutación. Lo escrito se queda para reintentar.
      }
    },
    () => {
      toast.error('Hay colores incompletos. Corrígelos antes de guardar.');
    }
  );

  return (
    <FormProvider {...form}>
      <HeaderActions>
        <StatusPill
          label={isDirty ? 'Tienes cambios sin guardar' : 'Todo está guardado'}
          tone={isDirty ? 'warning' : 'neutral'}
        />
        <Button
          onClick={() => form.reset(storeValues)}
          disabled={!isDirty || saving}
          sx={kitButton.outline}
        >
          Descartar
        </Button>
        <Button
          sx={kitButton.primary}
          onClick={submit}
          disabled={!isDirty || saving}
          startIcon={
            saving ? (
              <CircularProgress
                size={16}
                color="inherit"
              />
            ) : undefined
          }
        >
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </HeaderActions>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 340px' },
          gap: 2,
          alignItems: 'start',
        }}
      >
        <Stack
          gap={2}
          sx={{ minWidth: 0 }}
        >
          <PanelCard sx={{ p: 2.5 }}>
            <CardHead
              title="Marca y logo"
              hint="El logo sale arriba del formulario y en los mensajes con imagen."
            />
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 2 }}>
              <Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
                <Typography sx={labelSx}>Marca del catálogo</Typography>
                <BrandSelect
                  brands={brands}
                  loading={brandsLoading}
                  failed={brandsFailed}
                />
                <Typography sx={hintSx}>
                  Déjalo vacío si la tienda no es de ninguna marca. Si la tienda no tiene logo, se
                  usa el de la marca.
                </Typography>
              </Box>
              <Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
                <LogoInput />
              </Box>
            </Box>
          </PanelCard>

          <ColorsCard />

          <PanelCard sx={{ p: 2.5 }}>
            <CardHead title="Textos" />
            <Box
              sx={{
                mt: 1.75,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))',
                gap: 1.75,
              }}
            >
              <TextInput
                name="ctaText"
                label="Frase del cupón"
                hint="Lo que lee la cajera encima del código."
              />
              <TextInput
                name="footerText"
                label="Texto al pie"
                hint="Sale al final del formulario y del cupón."
              />
            </Box>
            <HeaderStylePicker />
          </PanelCard>
        </Stack>

        <Box sx={{ position: { lg: 'sticky' }, top: { lg: 88 }, minWidth: 0 }}>
          <PreviewCard storeName={storeName} />
        </Box>
      </Box>
    </FormProvider>
  );
}
