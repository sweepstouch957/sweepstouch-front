'use client';

import * as React from 'react';
import { QrCodeRounded, RefreshRounded } from '@mui/icons-material';
import { Box, Button, CircularProgress, Grid, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { tint } from '@/theme/semantic';
import { GeneratedQrCard } from './GeneratedQrCard';
import { LinktreeShortCard } from './LinktreeShortCard';
import { QrPreviewDialog } from './QrPreviewDialog';
import { QR_CARDS, QrMessageCard, roleGradient, SkeletonQrCard, type QrCardKind } from './qr-parts';
import { RaspaQrCard } from './RaspaQrCard';
import { useStoreQrs } from './use-store-qrs';

export interface QrDuetMUIProps {
  storeId: string;
}

const NEEDS_SLUG = 'Esta tienda necesita un slug para generar este QR.';

/** Sección «Códigos QR»: link corto + los QR de la tienda (genérico, postcards, raspa y sorteo). */
export default function QrDuetMUI({ storeId }: QrDuetMUIProps) {
  const [previewKind, setPreviewKind] = React.useState<QrCardKind | null>(null);
  const {
    slug, generic, welcome, sweepstake, sweepstakeQr, raspa, generate, refreshAll, isRefreshing,
  } = useStoreQrs(storeId);

  const docs = { store: generic.doc, welcome: welcome.doc, sweepstake: sweepstakeQr.doc };
  const previewDoc = previewKind ? docs[previewKind] : null;
  const sweepstakeCard = QR_CARDS.sweepstake;

  return (
    <Box sx={{ width: '100%' }}>
      <Stack direction="row"
alignItems="center"
justifyContent="space-between"
mb={3}
gap={1.5}>
        <Stack direction="row"
spacing={1.5}
alignItems="center">
          <Box
            sx={(theme) => ({
              width: 44,
              height: 44,
              borderRadius: 2.5,
              background: roleGradient(theme, 'primary'),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'common.white',
              flexShrink: 0,
            })}
          >
            <QrCodeRounded sx={{ fontSize: 22 }} />
          </Box>
          <Box>
            <Typography variant="h6"
fontWeight={700}
lineHeight={1.2}>
              Códigos QR
            </Typography>
            <Typography variant="caption"
color="text.secondary">
              Link corto y códigos QR de la tienda, listos para descargar
            </Typography>
          </Box>
        </Stack>

        <Tooltip title={isRefreshing ? 'Actualizando…' : 'Refrescar todo'}>
          <span>
            <IconButton
              onClick={refreshAll}
              disabled={isRefreshing}
              aria-label="Refrescar todo"
              sx={(theme) => ({ bgcolor: tint(theme, 'primary', 0.06) })}
            >
              {isRefreshing ? <CircularProgress size={20} /> : <RefreshRounded />}
            </IconButton>
          </span>
        </Tooltip>
      </Stack>

      {/* El link corto va arriba: es lo que más se copia de esta pantalla. */}
      <LinktreeShortCard storeId={storeId} />

      <Grid container
spacing={3}>
        <Grid item
xs={12}
md={6}>
          <GeneratedQrCard
            kind="store"
            doc={generic.doc}
            loading={generic.loading}
            loadError={generic.error}
            expectedLink={generic.expectedLink}
            outdated={generic.outdated}
            generating={generate.store.isPending}
            onGenerate={() => generate.store.mutate()}
            onPreview={() => setPreviewKind('store')}
          />
        </Grid>

        <Grid item
xs={12}
md={6}>
          <GeneratedQrCard
            kind="welcome"
            doc={welcome.doc}
            loading={welcome.loading}
            loadError={welcome.error}
            expectedLink={welcome.expectedLink}
            outdated={welcome.outdated}
            blockedReason={!slug && !welcome.error ? NEEDS_SLUG : undefined}
            generating={generate.welcome.isPending}
            onGenerate={() => generate.welcome.mutate()}
            onPreview={() => setPreviewKind('welcome')}
          />
        </Grid>

        <Grid item
xs={12}
md={6}>
          <RaspaQrCard
            slug={slug}
            image={raspa.image}
            link={raspa.link}
            loading={raspa.loading}
            notActive={raspa.notActive}
            error={raspa.error}
          />
        </Grid>

        <Grid item
xs={12}
md={6}>
          {sweepstake.loading ? (
            <SkeletonQrCard />
          ) : sweepstake.error ? (
            <QrMessageCard
              title={sweepstakeCard.title}
              role="error"
              badge="Error"
              heading="No se pudo consultar el sorteo"
              text="No sabemos si esta tienda tiene un sorteo activo. Vuelve a intentarlo."
              action={
                <Button size="small"
variant="outlined"
onClick={sweepstake.retry}
sx={{ mt: 1, textTransform: 'none' }}>
                  Reintentar
                </Button>
              }
            />
          ) : !sweepstake.id ? (
            <QrMessageCard
              title={sweepstakeCard.title}
              role={sweepstakeCard.role}
              badge="Sin sorteo"
              heading="No hay un sorteo activo"
              text="Asigna un sorteo a esta tienda para poder generar el QR de registro."
            />
          ) : (
            <GeneratedQrCard
              kind="sweepstake"
              title={sweepstake.name ? `QR: ${sweepstake.name}` : undefined}
              doc={sweepstakeQr.doc}
              loading={sweepstakeQr.loading}
              loadError={sweepstakeQr.error}
              expectedLink={sweepstakeQr.expectedLink}
              generating={generate.sweepstake.isPending}
              onGenerate={() => generate.sweepstake.mutate()}
              onPreview={() => setPreviewKind('sweepstake')}
            />
          )}
        </Grid>
      </Grid>

      {previewKind && previewDoc && (
        <QrPreviewDialog kind={previewKind}
doc={previewDoc}
onClose={() => setPreviewKind(null)} />
      )}
    </Box>
  );
}
