'use client';

/**
 * «Traer del link»: baja el PDF de la semana desde el link del circular de la tienda. Va
 * dentro de la zona de subida, como la otra forma de traer el circular.
 */
import { Button, LinearProgress, Link as MuiLink, Stack, Typography } from '@mui/material';
import { kitButton } from '../../../panel-kit';
import { externalUrl } from './utils';

export default function ImportFromLink({
  circularssUrl,
  hasCurrent,
  pending,
  onImport,
}: {
  circularssUrl?: string;
  hasCurrent: boolean;
  pending: boolean;
  onImport: () => void;
}) {
  const hint = !circularssUrl
    ? 'La tienda no tiene link de circular: ponlo en Ajustes o sube el PDF.'
    : hasCurrent
      ? 'Ya hay un circular de esta semana: no hace falta traerlo.'
      : 'o tráelo del link de la tienda';

  return (
    <Stack
      alignItems="center"
      gap={0.75}
      sx={{ maxWidth: '100%' }}
    >
      <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>{hint}</Typography>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="center"
        flexWrap="wrap"
        gap={1.5}
      >
        <Button
          disabled={!circularssUrl || hasCurrent || pending}
          onClick={onImport}
          sx={kitButton.outline}
        >
          {pending ? 'Trayendo…' : 'Traer del link'}
        </Button>
        {circularssUrl && (
          <MuiLink
            href={externalUrl(circularssUrl)}
            target="_blank"
            rel="noopener"
            underline="hover"
            sx={{ fontSize: 12.5, fontWeight: 600 }}
          >
            Abrir el link
          </MuiLink>
        )}
      </Stack>
      {pending && <LinearProgress sx={{ width: 160, borderRadius: 1 }} />}
    </Stack>
  );
}
