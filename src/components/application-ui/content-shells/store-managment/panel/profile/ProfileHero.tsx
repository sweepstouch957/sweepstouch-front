'use client';

import CameraAltRounded from '@mui/icons-material/CameraAltRounded';
import PlaceRounded from '@mui/icons-material/PlaceRounded';
import RocketLaunch from '@mui/icons-material/RocketLaunch';
import StoreMallDirectoryRounded from '@mui/icons-material/StoreMallDirectoryRounded';
import {
  alpha,
  Avatar,
  Badge,
  Box,
  Button,
  CircularProgress,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import Link from 'next/link';
import React, { useState } from 'react';
import { useController, useFormContext, useWatch } from 'react-hook-form';
import { kioskUrl, linktreeUrl, optinUrl } from 'src/utils/sweepstouch-urls';
import { StatusPill } from '../../panel-kit';
import { providerMeta, statusMeta, TYPE_LABEL } from './constants';
import type { StoreSectionProps } from './form-fields';
import HeroLinks from './HeroLinks';
import type { ProfileFormValues } from './profile-form';
import StoreQrDialog from './StoreQrDialog';
import { useUploadStoreImage } from './use-profile-uploads';

const avatarSx = {
  width: { xs: 64, md: 88 },
  height: { xs: 64, md: 88 },
  borderRadius: '20px',
  flexShrink: 0,
  color: 'primary.main',
};

function HeroAvatar({ src, name }: { src?: string; name: string }) {
  return (
    <Avatar
      src={src}
      alt={name}
      variant="rounded"
      sx={{
        ...avatarSx,
        bgcolor: (t) => alpha(t.palette.primary.main, t.palette.mode === 'dark' ? 0.16 : 0.08),
      }}
    >
      <StoreMallDirectoryRounded sx={{ fontSize: { xs: 26, md: 34 } }} />
    </Avatar>
  );
}

/**
 * Imagen DE ESTA TIENDA (`store.image`) en edición. No toca el logo de la marca
 * (`mmsTheme.logoUrl`, sección Marca): dos tiendas de la misma marca pueden
 * tener foto propia. La chapita de la cámara sola se pasa por alto, por eso el
 * botón debajo.
 */
function HeroImageInput({ name }: { name: string }) {
  const theme = useTheme();
  const { control, setValue } = useFormContext<ProfileFormValues>();
  const image = useWatch({ control, name: 'image' });
  const upload = useUploadStoreImage('store-images');

  const handlePick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    upload.mutate(file, { onSuccess: (url) => setValue('image', url, { shouldDirty: true }) });
  };
  const fileInput = (
    <input
      hidden
      type="file"
      accept="image/*"
      onChange={handlePick}
    />
  );

  return (
    <>
      <Badge
        overlap="circular"
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        badgeContent={
          <Tooltip
            title="Cambiar imagen de la tienda"
            arrow
          >
            <IconButton
              component="label"
              size="small"
              disabled={upload.isPending}
              sx={{
                width: 24,
                height: 24,
                bgcolor: 'background.paper',
                border: `1px solid ${theme.palette.divider}`,
                '&:hover': { bgcolor: 'primary.main', color: 'common.white' },
              }}
            >
              {upload.isPending ? (
                <CircularProgress size={12} />
              ) : (
                <CameraAltRounded sx={{ fontSize: 13 }} />
              )}
              {fileInput}
            </IconButton>
          </Tooltip>
        }
      >
        <HeroAvatar
          src={image}
          name={name}
        />
      </Badge>
      <Button
        component="label"
        size="small"
        disabled={upload.isPending}
        sx={{
          height: 27,
          px: 1.4,
          borderRadius: '8px',
          border: `1px solid ${theme.palette.divider}`,
          textTransform: 'none',
          fontWeight: 700,
          fontSize: 11.5,
          color: 'text.secondary',
          whiteSpace: 'nowrap',
        }}
      >
        {upload.isPending ? 'Subiendo…' : 'Cambiar foto'}
        {fileInput}
      </Button>
    </>
  );
}

/** El nombre también se escribe en Identidad: las dos copias se siguen. */
function HeroNameInput() {
  const { field, fieldState } = useController<ProfileFormValues, 'name'>({ name: 'name' });
  return (
    <TextField
      size="small"
      fullWidth
      placeholder="Nombre de la tienda"
      name={field.name}
      inputRef={field.ref}
      value={field.value ?? ''}
      onChange={field.onChange}
      onBlur={field.onBlur}
      error={Boolean(fieldState.error)}
      helperText={fieldState.error?.message}
      sx={{ mb: 0.75, maxWidth: 460 }}
      inputProps={{ style: { fontWeight: 700, fontSize: 16 } }}
    />
  );
}

/** Acción de la portada en icono: neutra, sin color de categoría. */
function HeroIconAction({
  title,
  onClick,
  href,
  children,
}: {
  title: string;
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
}) {
  const button = (
    <Tooltip
      title={title}
      arrow
      placement="bottom"
    >
      <IconButton
        size="small"
        aria-label={title}
        onClick={onClick}
        sx={{
          width: 34,
          height: 34,
          borderRadius: 1.5,
          color: 'text.secondary',
          transition: 'color 0.15s ease, background-color 0.15s ease',
          '&:hover': { color: 'primary.main', bgcolor: 'action.hover' },
        }}
      >
        {children}
      </IconButton>
    </Tooltip>
  );
  if (!href) return button;
  return (
    <Link
      href={href}
      style={{ textDecoration: 'none', display: 'inline-flex' }}
    >
      {button}
    </Link>
  );
}

/** Miniatura del QR del opt-in: abre el QR en grande. */
function QrThumb({ href }: { href: string }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const imageSrc = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(
    href
  )}&size=512x512`;

  return (
    <>
      <Tooltip
        title="Ver QR del sorteo"
        arrow
      >
        <Box
          role="button"
          aria-label="Ver código QR del sorteo"
          tabIndex={0}
          onClick={() => setOpen(true)}
          onKeyDown={(event: React.KeyboardEvent) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              setOpen(true);
            }
          }}
          sx={{
            ml: 0.75,
            width: 34,
            height: 34,
            borderRadius: 1.5,
            border: `1px solid ${theme.palette.divider}`,
            bgcolor: 'background.paper',
            overflow: 'hidden',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            outline: 'none',
            transition: 'border-color 0.15s ease',
            '&:focus-visible, &:hover': { borderColor: 'primary.main' },
          }}
        >
          <Box
            component="img"
            src={imageSrc}
            alt="QR"
            sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </Box>
      </Tooltip>
      {open && (
        <StoreQrDialog
          open
          onClose={() => setOpen(false)}
          href={href}
          imageSrc={imageSrc}
        />
      )}
    </>
  );
}

/**
 * Portada del perfil. Es la cara de "Identidad": editarla desde acá abre esa
 * misma sección, así el nombre y la foto se tocan donde se ven.
 */
export default function ProfileHero({
  store,
  saved,
  editing,
  action,
  merchantUrl,
}: StoreSectionProps & {
  /** Portal del comerciante (con el código de la tienda si lo tiene; si no, el login). */
  merchantUrl: string;
}) {
  const status = statusMeta(saved.status);
  const provider = providerMeta(store.provider);
  const { name, address } = saved;
  const qrHref = optinUrl(saved.slug);
  /* No repetir la dirección si el nombre ya la trae */
  const showAddress = address && !name.toLowerCase().includes(address.toLowerCase().slice(0, 20));

  return (
    <Box sx={{ px: { xs: 2, md: 3 }, pt: { xs: 2, md: 2.5 }, pb: { xs: 2, md: 2.25 } }}>
      <Stack
        direction="row"
        alignItems="flex-start"
        spacing={{ xs: 1.5, md: 2 }}
        flexWrap={{ xs: 'wrap', md: 'nowrap' }}
      >
        <Stack
          alignItems="center"
          spacing={1}
          flexShrink={0}
        >
          {editing ? (
            <HeroImageInput name={name} />
          ) : (
            <HeroAvatar
              src={saved.image}
              name={name}
            />
          )}
        </Stack>

        <Box
          flex={1}
          minWidth={0}
        >
          {/* Estado, tipo y proveedor ARRIBA del título: son lo que decide si
              la tienda está funcionando o no. */}
          <Stack
            direction="row"
            gap={0.85}
            useFlexGap
            flexWrap="wrap"
            sx={{ mb: 1 }}
          >
            <StatusPill
              label={status.label.toUpperCase()}
              tone={status.tone}
            />
            <StatusPill
              label={`TIPO ${(TYPE_LABEL[saved.type] ?? 'Free').toUpperCase()}`}
              dot={false}
            />
            <StatusPill
              label={`${provider.label}${provider.retired ? ' · retirado' : ''}`.toUpperCase()}
              tone={provider.retired ? 'warning' : 'neutral'}
              dot={false}
            />
          </Stack>

          {editing ? (
            <HeroNameInput />
          ) : (
            <Typography
              variant="h6"
              fontWeight={700}
              lineHeight={1.25}
              sx={{
                fontSize: { xs: 20, md: 26 },
                letterSpacing: -0.7,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
              title={name}
            >
              {name}
            </Typography>
          )}

          {showAddress && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ display: 'block', fontSize: 12.5, mt: 0.15 }}
              noWrap
              title={address}
            >
              {address}
            </Typography>
          )}

          <HeroLinks
            merchantUrl={merchantUrl}
            kioskUrl={kioskUrl(saved.slug)}
            linktreeUrl={linktreeUrl(saved.slug)}
          />
        </Box>

        <Stack
          direction="row"
          alignItems="center"
          spacing={0.25}
          flexShrink={0}
          sx={{
            width: { xs: '100%', md: 'auto' },
            justifyContent: 'flex-end',
            mt: { xs: 0.5, md: 0 },
          }}
        >
          <Box sx={{ mr: 0.75 }}>{action}</Box>

          <HeroIconAction
            title="Ver en Google Maps"
            onClick={() =>
              window.open(
                `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
                '_blank',
                'noopener'
              )
            }
          >
            <PlaceRounded sx={{ fontSize: 18 }} />
          </HeroIconAction>

          <HeroIconAction
            title="Impulsar tienda"
            href={`/admin/management/work-stores?q=${encodeURIComponent(name)}`}
          >
            <RocketLaunch sx={{ fontSize: 18 }} />
          </HeroIconAction>

          {qrHref && <QrThumb href={qrHref} />}
        </Stack>
      </Stack>
    </Box>
  );
}
