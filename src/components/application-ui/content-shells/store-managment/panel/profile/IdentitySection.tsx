'use client';

import BadgeRounded from '@mui/icons-material/BadgeRounded';
import Facebook from '@mui/icons-material/Facebook';
import Instagram from '@mui/icons-material/Instagram';
import LanguageRounded from '@mui/icons-material/LanguageRounded';
import LinkRounded from '@mui/icons-material/LinkRounded';
import StorefrontRounded from '@mui/icons-material/StorefrontRounded';
import { alpha, Box, Button, CircularProgress, Stack, TextField, useTheme } from '@mui/material';
import React from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { linktreeUrl } from 'src/utils/sweepstouch-urls';
import { Field, FieldGrid, PanelCard, SectionHeader, StatusPill } from '../../panel-kit';
import {
  BUSINESS_TYPE_LABEL,
  STATUS_META,
  STATUS_REASON_KEY,
  statusMeta,
  type StoreStatus,
} from './constants';
import { calendarDateLabel } from './dates';
import {
  ControlledTextCell,
  DataField,
  SelectCell,
  TextCell,
  type SectionProps,
} from './form-fields';
import type { ProfileFormValues } from './profile-form';
import { useUploadStoreImage } from './use-profile-uploads';

const STATUS_OPTIONS: Record<string, string> = Object.fromEntries(
  Object.entries(STATUS_META).map(([value, meta]) => [value, meta.label])
);

const SOCIAL_LINKS = [
  { key: 'facebook', label: 'Facebook', placeholder: 'facebook.com/tu-tienda' },
  { key: 'instagram', label: 'Instagram', placeholder: 'instagram.com/tu-tienda' },
  { key: 'website', label: 'Sitio web', placeholder: 'tu-tienda.com' },
] as const;

/** Foto de la fachada: se sube al elegirla y viaja con el siguiente "Guardar". */
function StorePhotoInput() {
  const { control, setValue } = useFormContext<ProfileFormValues>();
  const photo = useWatch({ control, name: 'storePhoto' });
  const upload = useUploadStoreImage('store-photos');

  const handlePick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    upload.mutate(file, {
      onSuccess: (url) => setValue('storePhoto', url, { shouldDirty: true }),
    });
  };

  return (
    <Stack
      direction="row"
      spacing={1.5}
      alignItems="center"
    >
      {photo && (
        <Box
          component="img"
          src={photo}
          alt="Foto de la tienda"
          sx={{ width: 96, height: 64, objectFit: 'cover', borderRadius: 1 }}
        />
      )}
      <Button
        component="label"
        size="small"
        variant="outlined"
        disabled={upload.isPending}
        startIcon={upload.isPending ? <CircularProgress size={14} /> : <StorefrontRounded />}
      >
        {photo ? 'Cambiar foto' : 'Subir foto'}
        <input
          hidden
          type="file"
          accept="image/*"
          onChange={handlePick}
        />
      </Button>
      {photo && (
        <Button
          size="small"
          color="error"
          onClick={() => setValue('storePhoto', '', { shouldDirty: true })}
        >
          Quitar
        </Button>
      )}
    </Stack>
  );
}

/** El motivo vive pegado al estado que lo explica, y escribe en la clave de ese estado. */
function StatusReasonInput() {
  const { control } = useFormContext<ProfileFormValues>();
  const status = useWatch({ control, name: 'status' });
  const reasonKey = STATUS_REASON_KEY[status];
  if (!reasonKey) return null;

  return (
    <DataField
      editing
      label={`Motivo · ${statusMeta(status).label}`}
      span={2}
      input={
        <TextCell
          // Cada estado tiene su propio campo: al cambiar de estado se monta el suyo.
          key={reasonKey}
          name={reasonKey}
          placeholder="Remodelación, deuda pendiente, cierre…"
        />
      }
    />
  );
}

function SocialLinksInputs() {
  const { register } = useFormContext<ProfileFormValues>();
  return (
    <Stack
      spacing={1}
      sx={{ mt: 0.5 }}
    >
      {SOCIAL_LINKS.map(({ key, label, placeholder }) => {
        const { ref, ...field } = register(`socialLinks.${key}`);
        return (
          <TextField
            key={key}
            size="small"
            fullWidth
            label={label}
            placeholder={placeholder}
            inputRef={ref}
            {...field}
            // No controlado: la etiqueta no se entera del valor, así que va siempre arriba.
            InputLabelProps={{ shrink: true }}
          />
        );
      })}
    </Stack>
  );
}

/** Los enlaces que la tienda enseña al cliente. Los que faltan se ven, en
    punteado: un hueco visible se llena; uno invisible no existe. */
function PublicLinks({ saved, onEdit }: { saved: ProfileFormValues; onEdit: () => void }) {
  const theme = useTheme();
  const links = [
    {
      key: 'linktree',
      label: 'Linktree',
      href: linktreeUrl(saved.slug),
      icon: <LinkRounded sx={{ fontSize: 15, color: 'success.main' }} />,
    },
    {
      key: 'facebook',
      label: 'Facebook',
      href: saved.socialLinks.facebook,
      icon: <Facebook sx={{ fontSize: 15, color: 'info.main' }} />,
    },
    {
      key: 'instagram',
      label: 'Instagram',
      href: saved.socialLinks.instagram,
      icon: <Instagram sx={{ fontSize: 15, color: 'secondary.main' }} />,
    },
    {
      key: 'website',
      label: 'Sitio web',
      href: saved.socialLinks.website,
      icon: <LanguageRounded sx={{ fontSize: 15, color: 'text.disabled' }} />,
    },
  ];
  const chipSx = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 0.75,
    height: 28,
    px: 1.4,
    borderRadius: '9px',
    fontSize: 12,
    fontWeight: 650,
  };

  return (
    <Stack
      direction="row"
      gap={0.9}
      useFlexGap
      flexWrap="wrap"
      sx={{ mt: 0.25 }}
    >
      {links.map((link) =>
        link.href ? (
          <Box
            key={link.key}
            component="a"
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            sx={{
              ...chipSx,
              bgcolor: alpha(theme.palette.text.primary, 0.05),
              color: 'text.secondary',
              textDecoration: 'none',
              '&:hover': { bgcolor: alpha(theme.palette.text.primary, 0.09) },
            }}
          >
            {link.icon}
            {link.label}
          </Box>
        ) : (
          <Box
            key={link.key}
            role="button"
            tabIndex={0}
            onClick={onEdit}
            onKeyDown={(event: React.KeyboardEvent) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onEdit();
              }
            }}
            sx={{
              ...chipSx,
              border: `1px dashed ${theme.palette.divider}`,
              color: 'text.disabled',
              cursor: 'pointer',
              '&:hover': { color: 'text.secondary' },
            }}
          >
            + {link.label}
          </Box>
        )
      )}
    </Stack>
  );
}

/** Identidad, imagen y enlaces: lo que ve el cliente. */
export default function IdentitySection({
  saved,
  editing,
  action,
  onEdit,
}: SectionProps & { onEdit: () => void }) {
  const status = statusMeta(saved.status);
  const reasonKey = STATUS_REASON_KEY[saved.status as StoreStatus];
  const savedReason = reasonKey ? saved[reasonKey] : '';

  return (
    <PanelCard>
      <SectionHeader
        icon={<BadgeRounded sx={{ fontSize: 18, color: 'primary.main' }} />}
        title="Identidad, imagen y enlaces"
        hint="Lo que ve el cliente"
        action={action}
      />
      <FieldGrid min={190}>
        <DataField
          editing={editing}
          label="Nombre comercial"
          value={saved.name}
          span={2}
          input={
            <ControlledTextCell
              name="name"
              placeholder="Nombre de la tienda"
            />
          }
        />
        <DataField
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
        <DataField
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
        <DataField
          editing={editing}
          label="Foto de la tienda física"
          span={2}
          empty="Sin foto"
          value={
            saved.storePhoto ? (
              <Box
                component="img"
                src={saved.storePhoto}
                alt="Foto de la tienda"
                sx={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 1.5 }}
              />
            ) : undefined
          }
          input={<StorePhotoInput />}
        />
        <DataField
          editing={editing}
          label="Slug"
          value={saved.slug}
          mono
          input={
            <TextCell
              name="slug"
              mono
              placeholder="mi-tienda"
            />
          }
        />
        <DataField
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
        <Field label="Estado">
          {editing ? (
            <SelectCell
              name="status"
              options={STATUS_OPTIONS}
            />
          ) : (
            <Box sx={{ mt: 0.25 }}>
              <StatusPill
                label={status.label.toUpperCase()}
                tone={status.tone}
              />
            </Box>
          )}
        </Field>
        <DataField
          editing={editing}
          label="Aniversario de la tienda"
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
        {editing ? (
          <StatusReasonInput />
        ) : (
          savedReason && (
            <Field
              label={`Motivo · ${status.label}`}
              value={savedReason}
              span={2}
            />
          )
        )}
        <Field
          label="Enlaces públicos"
          span={2}
        >
          {editing ? (
            <SocialLinksInputs />
          ) : (
            <PublicLinks
              saved={saved}
              onEdit={onEdit}
            />
          )}
        </Field>
      </FieldGrid>
    </PanelCard>
  );
}
