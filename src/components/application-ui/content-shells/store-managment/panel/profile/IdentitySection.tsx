'use client';

import { Box, Button, CircularProgress, Stack } from '@mui/material';
import React from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { BUSINESS_TYPE_LABEL, SECTION_TITLE } from './constants';
import { calendarDateLabel } from './dates';
import { CardActions, DataRow, SelectCell, TextCell, type SectionProps } from './form-fields';
import { cardButton, ProfileCard, Rows } from './profile-card';
import type { ProfileFormValues } from './profile-form';
import { useUploadStoreImage } from './use-profile-uploads';

type ImageField = 'image' | 'storePhoto';

const thumbSx = (contain?: boolean) => ({
  display: 'block',
  width: contain ? 44 : 76,
  height: 44,
  objectFit: contain ? 'contain' : 'cover',
  borderRadius: '8px',
  border: '1px solid',
  borderColor: 'divider',
  bgcolor: 'background.paper',
});

/** La imagen guardada, en miniatura: un clic la abre a tamaño real. */
function ImageThumb({ src, alt, contain }: { src: string; alt: string; contain?: boolean }) {
  return (
    <Box
      component="a"
      href={src}
      target="_blank"
      rel="noopener noreferrer"
      title="Abrir la imagen"
      sx={{ display: 'inline-block' }}
    >
      <Box
        component="img"
        src={src}
        alt={alt}
        sx={thumbSx(contain)}
      />
    </Box>
  );
}

/** Una imagen de la tienda: se sube al elegirla y viaja con el siguiente "Guardar". */
function ImageInput({
  name,
  folder,
  alt,
  contain,
}: {
  name: ImageField;
  folder: 'store-images' | 'store-photos';
  alt: string;
  /** Logo: se ve entero, sin recortar, y no se puede dejar vacío. */
  contain?: boolean;
}) {
  const { control, setValue } = useFormContext<ProfileFormValues>();
  const current = useWatch({ control, name });
  const upload = useUploadStoreImage(folder);

  const handlePick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    upload.mutate(file, {
      onSuccess: (url) => setValue(name, url, { shouldDirty: true }),
    });
  };

  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      useFlexGap
      gap={1}
      alignItems="center"
      justifyContent="flex-end"
    >
      {current && (
        <Box
          component="img"
          src={current}
          alt={alt}
          sx={thumbSx(contain)}
        />
      )}
      <Button
        component="label"
        disabled={upload.isPending}
        startIcon={
          upload.isPending ? (
            <CircularProgress
              size={13}
              color="inherit"
            />
          ) : undefined
        }
        sx={cardButton.outline}
      >
        {upload.isPending ? 'Subiendo…' : current ? 'Cambiar imagen' : 'Subir imagen'}
        <input
          hidden
          type="file"
          accept="image/*"
          aria-label={alt}
          onChange={handlePick}
        />
      </Button>
      {current && !contain && (
        <Button
          color="error"
          onClick={() => setValue(name, '', { shouldDirty: true })}
          sx={{ minHeight: 34, textTransform: 'none', fontSize: 13, fontWeight: 600 }}
        >
          Quitar
        </Button>
      )}
    </Stack>
  );
}

/** Identidad: cómo se llama la tienda y cómo se la contacta. */
export default function IdentitySection({ saved, editing, actions }: SectionProps) {
  return (
    <ProfileCard
      title={SECTION_TITLE.identidad}
      hint="Nombre y contacto de la tienda."
      action={<CardActions {...actions} />}
    >
      <Rows>
        <DataRow
          editing={editing}
          label="Nombre comercial"
          value={saved.name}
          input={
            <TextCell
              name="name"
              placeholder="Nombre de la tienda"
            />
          }
        />
        <DataRow
          editing={editing}
          label="Teléfono"
          value={saved.phoneNumber}
          input={
            <TextCell
              name="phoneNumber"
              placeholder="+1 (555) 000-0000"
            />
          }
        />
        <DataRow
          editing={editing}
          label="Email"
          value={saved.email}
          input={
            <TextCell
              name="email"
              type="email"
              placeholder="tienda@correo.com"
            />
          }
        />
        <DataRow
          editing={editing}
          label="Rubro"
          value={BUSINESS_TYPE_LABEL[saved.businessType] ?? 'Sin clasificar'}
          input={
            <SelectCell
              name="businessType"
              options={BUSINESS_TYPE_LABEL}
            />
          }
        />
        <DataRow
          editing={editing}
          label="Aniversario"
          value={saved.aniversaryStore ? calendarDateLabel(saved.aniversaryStore) : ''}
          empty="Sin definir"
          input={
            <TextCell
              name="aniversaryStore"
              type="date"
              ariaLabel="Aniversario de la tienda"
              showCalendarIcon
            />
          }
        />
        {/* Imagen DE ESTA TIENDA (`store.image`): no toca el logo de la marca (sección Marca). */}
        <DataRow
          editing={editing}
          label="Logo de la tienda"
          empty="Sin logo"
          input={
            <ImageInput
              name="image"
              folder="store-images"
              alt="Logo de la tienda"
              contain
            />
          }
        >
          {saved.image ? (
            <ImageThumb
              src={saved.image}
              alt="Logo de la tienda"
              contain
            />
          ) : undefined}
        </DataRow>
        <DataRow
          editing={editing}
          label="Foto de la tienda"
          empty="Sin foto"
          input={
            <ImageInput
              name="storePhoto"
              folder="store-photos"
              alt="Foto de la tienda"
            />
          }
        >
          {saved.storePhoto ? (
            <ImageThumb
              src={saved.storePhoto}
              alt="Foto de la tienda"
            />
          ) : undefined}
        </DataRow>
      </Rows>
    </ProfileCard>
  );
}
