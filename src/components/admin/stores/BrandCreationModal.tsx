'use client';

import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { Brand } from '@/services/brand.service';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import {
  Controller,
  useForm,
  useWatch,
  type Control,
  type UseFormRegisterReturn,
} from 'react-hook-form';
import { z } from 'zod';
import { BrandLogo } from './BrandLogo';
import { useSaveBrand } from './use-save-brand';

const schema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre de la marca'),
  active: z.boolean(),
  logo: z
    .custom<FileList>()
    .optional()
    .refine((files) => !files?.[0] || files[0].type.startsWith('image/'), 'El archivo debe ser una imagen'),
});

type FormValues = z.infer<typeof schema>;

interface BrandCreationModalProps {
  open: boolean;
  onClose: () => void;
  /** Sólo al crear: recibe el id de la marca nueva. */
  onSuccess?: (newBrandId: string) => void;
  /** Con una marca, la ventana la edita; sin ella, crea una nueva. */
  initialData?: Brand | null;
}

/**
 * Ventana para crear o editar una marca. El formulario se monta al abrir, así cada vez
 * arranca con los datos de esa marca (o vacío) sin tener que limpiarlo al cerrar.
 */
export const BrandCreationModal: React.FC<BrandCreationModalProps> = ({ open, ...rest }) =>
  open ? <BrandDialog {...rest} /> : null;

function BrandDialog({ onClose, onSuccess, initialData: brand }: Omit<BrandCreationModalProps, 'open'>) {
  const isEdit = Boolean(brand);
  const saveBrand = useSaveBrand(brand);
  const saving = saveBrand.isPending;

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: brand?.name || '', active: brand?.active !== false },
  });

  const submit = ({ name, active, logo }: FormValues) => {
    if (saving) return;
    saveBrand.mutate(
      { name, active, logoFile: logo?.[0] },
      {
        onSuccess: (newBrandId) => {
          if (newBrandId) onSuccess?.(newBrandId);
          onClose();
        },
      }
    );
  };

  const { ref: nameRef, ...nameField } = register('name');

  return (
    <Dialog
      open
      onClose={saving ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{ component: 'form', noValidate: true, onSubmit: handleSubmit(submit) }}
    >
      <DialogTitle>{isEdit ? 'Editar marca' : 'Nueva marca'}</DialogTitle>

      <DialogContent>
        <Stack
          spacing={2.25}
          mt={0.5}
        >
          <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
            {isEdit
              ? 'Cambia el nombre, el logotipo o el estado de la marca.'
              : 'Escribe el nombre de la marca. El logotipo es opcional.'}
          </Typography>

          <TextField
            label="Nombre de la marca"
            autoFocus
            fullWidth
            inputRef={nameRef}
            {...nameField}
            error={Boolean(errors.name)}
            helperText={errors.name?.message}
          />

          <LogoField
            control={control}
            input={register('logo')}
            brand={brand}
            error={errors.logo?.message}
            onClear={() => setValue('logo', undefined, { shouldValidate: true })}
          />

          {isEdit && (
            <Controller
              name="active"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  sx={{ m: 0, gap: 1 }}
                  control={
                    <Switch
                      color="success"
                      checked={field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                    />
                  }
                  label={
                    <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>
                      {field.value ? 'Marca activa' : 'Marca inactiva'}
                    </Typography>
                  }
                />
              )}
            />
          )}
        </Stack>
      </DialogContent>

      <DialogActions>
        <Button
          onClick={onClose}
          disabled={saving}
          sx={kitButton.outline}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={saving}
          sx={kitButton.primary}
        >
          {saving ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Crear marca'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

type LogoFieldProps = {
  control: Control<FormValues>;
  /** El `register('logo')` del formulario, para el selector de archivo. */
  input: UseFormRegisterReturn<'logo'>;
  brand?: Brand | null;
  error?: string;
  onClear: () => void;
};

/**
 * Logotipo: muestra el que se va a guardar (el recién elegido o, si no, el que la marca
 * ya tiene) y deja elegir otro. Observa el archivo acá para no repintar todo el formulario.
 */
function LogoField({ control, input, brand, error, onClear }: LogoFieldProps) {
  const file = useWatch({ control, name: 'logo' })?.[0];
  const [preview, setPreview] = useState<string>();

  useEffect(() => {
    if (!file) {
      setPreview(undefined);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <Box>
      <Typography sx={{ mb: 1, fontSize: 13.5, fontWeight: 600 }}>Logotipo (opcional)</Typography>
      <Stack
        direction="row"
        alignItems="center"
        gap={1.5}
      >
        <BrandLogo
          name={brand?.name}
          src={preview || brand?.image}
          size={56}
        />
        <Stack
          direction="row"
          flexWrap="wrap"
          gap={1}
        >
          <Button
            component="label"
            sx={kitButton.outline}
          >
            {file ? 'Elegir otra imagen' : 'Elegir imagen'}
            <input
              type="file"
              hidden
              accept="image/*"
              {...input}
            />
          </Button>
          {file && (
            <Button
              color="inherit"
              onClick={onClear}
              sx={{ minHeight: 40, fontSize: 13.5, fontWeight: 600, textTransform: 'none' }}
            >
              Quitar
            </Button>
          )}
        </Stack>
      </Stack>
      <Typography
        role={error ? 'alert' : undefined}
        sx={{
          mt: 1,
          fontSize: 12.5,
          color: error ? 'error.main' : 'text.secondary',
          wordBreak: 'break-word',
        }}
      >
        {error || (file ? file.name : 'Una imagen JPG o PNG.')}
      </Typography>
    </Box>
  );
}
