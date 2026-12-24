'use client';

import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import AvatarUploadLogo from '@/components/application-ui/upload/avatar/avatar-upload-logo';
import type { Store } from '@/services/store.service';
import { zodResolver } from '@hookform/resolvers/zod';
import BrandingWatermarkOutlined from '@mui/icons-material/BrandingWatermarkOutlined';
import PaletteOutlined from '@mui/icons-material/PaletteOutlined';
import SaveOutlined from '@mui/icons-material/SaveOutlined';
import SmartphoneOutlined from '@mui/icons-material/SmartphoneOutlined';
import TextFieldsOutlined from '@mui/icons-material/TextFieldsOutlined';
import {
  Alert,
  Autocomplete,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useMemo, type ReactNode } from 'react';
import { Controller, FormProvider, useForm, useFormContext, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import { PanelCard, SectionHeader, StatusPill } from '../../panel-kit';
import {
  brandSchema,
  buildBrandValues,
  COLOR_FIELDS,
  HEADER_STYLE_LABEL,
  type BrandFormValues,
} from './brand-form';
import BrandPhonePreview from './BrandPhonePreview';
import ColorField from './ColorField';

/** Una marca del catálogo, con lo que esta pantalla lee de ella. */
export interface BrandOption {
  _id?: string;
  id?: string;
  name?: string;
  image?: string;
}

const optionId = (brand: BrandOption) => String(brand._id ?? brand.id ?? '');

function Labeled({
  label,
  description,
  children,
}: {
  label: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Box>
      <Typography sx={{ fontSize: 13, fontWeight: 600, mb: 0.5 }}>{label}</Typography>
      <Typography sx={{ fontSize: 11.5, color: 'text.secondary', mb: 1, lineHeight: 1.45 }}>
        {description}
      </Typography>
      {children}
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
                <Typography
                  variant="body2"
                  fontWeight={500}
                >
                  {brand.name}
                </Typography>
              </Box>
            )}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder={loading ? 'Cargando marcas…' : 'Sin marca. Buscar marca…'}
                size="small"
                inputProps={{ ...params.inputProps, 'aria-label': 'Marca' }}
              />
            )}
          />
        );
      }}
    />
  );
}

function LogoInput() {
  const { control } = useFormContext<BrandFormValues>();
  return (
    <Controller
      name="logo"
      control={control}
      render={({ field }) => (
        <AvatarUploadLogo
          label="Logo de la tienda"
          imagesOnly
          initialUrl={field.value.url}
          // Quitar el logo llega como (null, ''): se guarda vacío, no se ignora.
          onSelect={(file, url) => field.onChange({ url: url || '', file })}
        />
      )}
    />
  );
}

/** Texto registrado sin controlar: escribir no repinta el formulario. */
function TextInput({ name, label }: { name: 'ctaText' | 'footerText'; label: string }) {
  const { register } = useFormContext<BrandFormValues>();
  const { ref, ...field } = register(name);
  return (
    <TextField
      fullWidth
      size="small"
      inputRef={ref}
      inputProps={{ 'aria-label': label }}
      {...field}
    />
  );
}

function LivePreview() {
  const values = useWatch<BrandFormValues>() as BrandFormValues;
  return <BrandPhonePreview values={values} />;
}

/**
 * Formulario de "Marca y arte". No sabe de red: recibe la tienda y las marcas,
 * y entrega los valores a guardar.
 */
export default function BrandForm({
  store,
  brands,
  brandsLoading,
  brandsFailed,
  saving,
  onSubmit,
}: {
  store: Pick<Store, 'mmsTheme' | 'brand'>;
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
      <Box sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          alignItems={{ sm: 'center' }}
          justifyContent="space-between"
          spacing={2}
          sx={{ mb: 2 }}
        >
          <Box>
            <Typography
              variant="h6"
              fontWeight={700}
            >
              Marca y arte
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.25 }}
            >
              Marca, logo, colores y textos de los mensajes y formularios del cliente
            </Typography>
          </Box>
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ flexShrink: 0 }}
          >
            {isDirty && (
              <>
                <StatusPill
                  label="Cambios sin guardar"
                  tone="warning"
                />
                <Button
                  onClick={() => form.reset(storeValues)}
                  disabled={saving}
                  sx={{ color: 'text.secondary' }}
                >
                  Descartar
                </Button>
              </>
            )}
            <Button
              variant="contained"
              disableElevation
              onClick={submit}
              disabled={!isDirty || saving}
              startIcon={
                saving ? (
                  <CircularProgress
                    size={16}
                    color="inherit"
                  />
                ) : (
                  <SaveOutlined sx={{ fontSize: 18 }} />
                )
              }
            >
              {saving ? 'Guardando…' : 'Guardar cambios'}
            </Button>
          </Stack>
        </Stack>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: '1fr 250px' },
            gap: 1.5,
            alignItems: 'start',
          }}
        >
          <Stack spacing={1.5}>
            <PanelCard>
              <SectionHeader
                icon={<BrandingWatermarkOutlined sx={{ fontSize: 18, color: 'primary.main' }} />}
                title="Marca y logo"
              />
              <Stack
                spacing={2.5}
                sx={{ p: 2.25 }}
              >
                <Labeled
                  label="Marca"
                  description="Asocia esta tienda a una marca del catálogo. Vacía el campo para quitarla."
                >
                  <BrandSelect
                    brands={brands}
                    loading={brandsLoading}
                    failed={brandsFailed}
                  />
                </Labeled>
                <Divider />
                <Labeled
                  label="Logo para mensajes"
                  description="Aparece en el encabezado del formulario del cliente y en los MMS."
                >
                  <LogoInput />
                </Labeled>
              </Stack>
            </PanelCard>

            <PanelCard>
              <SectionHeader
                icon={<PaletteOutlined sx={{ fontSize: 18, color: 'primary.main' }} />}
                title="Colores"
              />
              <Box
                sx={{
                  p: 2.25,
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                  gap: 2.5,
                }}
              >
                {COLOR_FIELDS.map((color) => (
                  <ColorField
                    key={color.name}
                    {...color}
                  />
                ))}
              </Box>
            </PanelCard>

            <PanelCard>
              <SectionHeader
                icon={<TextFieldsOutlined sx={{ fontSize: 18, color: 'primary.main' }} />}
                title="Textos y estilo"
              />
              <Stack
                spacing={2.5}
                sx={{ p: 2.25 }}
              >
                <Labeled
                  label="Texto CTA"
                  description="Instrucción que aparece sobre el código del cupón."
                >
                  <TextInput
                    name="ctaText"
                    label="Texto CTA"
                  />
                </Labeled>
                <Labeled
                  label="Texto del pie"
                  description="Se muestra al pie del formulario y de los mensajes."
                >
                  <TextInput
                    name="footerText"
                    label="Texto del pie"
                  />
                </Labeled>
                <Labeled
                  label="Estilo del encabezado"
                  description="Se guarda con la tienda, pero las plantillas actuales todavía no lo usan: hoy no cambia lo que ve el cliente."
                >
                  <Controller
                    name="headerStyle"
                    control={form.control}
                    render={({ field: { ref, ...field } }) => (
                      <TextField
                        select
                        size="small"
                        inputRef={ref}
                        inputProps={{ 'aria-label': 'Estilo del encabezado' }}
                        sx={{ minWidth: 180 }}
                        {...field}
                      >
                        {Object.entries(HEADER_STYLE_LABEL).map(([value, label]) => (
                          <MenuItem
                            key={value}
                            value={value}
                          >
                            {label}
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                  />
                </Labeled>
              </Stack>
            </PanelCard>
          </Stack>

          <Box sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
            <PanelCard>
              <SectionHeader
                icon={<SmartphoneOutlined sx={{ fontSize: 18, color: 'text.secondary' }} />}
                title="Vista previa"
              />
              <Box sx={{ p: 2.25, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <LivePreview />
                <Typography
                  variant="caption"
                  color="text.disabled"
                  sx={{ mt: 2, lineHeight: 1.5, textAlign: 'center' }}
                >
                  Maqueta de referencia: muestra logo, colores y textos mientras los cambias.
                </Typography>
              </Box>
            </PanelCard>
          </Box>
        </Box>
      </Box>
    </FormProvider>
  );
}
