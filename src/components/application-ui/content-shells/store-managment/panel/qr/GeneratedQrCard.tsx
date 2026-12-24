'use client';

import { AutorenewRounded, DownloadRounded, QrCode2Rounded, VisibilityRounded } from '@mui/icons-material';
import { Alert, Box, Button, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import { tint, tintBorder } from '@/theme/semantic';
import {
  BannerBadge,
  CardBanner,
  downloadRemoteFile,
  formatQrDate,
  LinkChip,
  LinkField,
  MetaRow,
  QR_CARDS,
  qrCardSx,
  qrFileName,
  QrFrame,
  qrImageUrl,
  SkeletonQrCard,
  type QrCardKind,
  type QrDoc,
} from './qr-parts';

interface Props {
  kind: QrCardKind;
  /** Reemplaza el título de la tarjeta (p. ej. el nombre del sorteo). */
  title?: string;
  doc: QrDoc | null;
  loading: boolean;
  /** No se pudo consultar si el QR existe. */
  loadError?: boolean;
  /** Link que llevará el QR cuando se genere. */
  expectedLink?: string;
  /** El QR guardado apunta a un slug que ya no es el de la tienda. */
  outdated?: boolean;
  /** Motivo por el que todavía no se puede generar. */
  blockedReason?: string;
  generating: boolean;
  onGenerate: () => void;
  onPreview: () => void;
}

const buttonSx = { borderRadius: 2, textTransform: 'none' } as const;

/** Tarjeta de un QR que se genera y se guarda: genérico, postcards o sorteo. */
export function GeneratedQrCard({
  kind, title, doc, loading, loadError, expectedLink, outdated, blockedReason,
  generating, onGenerate, onPreview,
}: Props) {
  const { role } = QR_CARDS[kind];
  const image = qrImageUrl(doc);

  if (loading) return <SkeletonQrCard />;

  return (
    <Paper variant="outlined"
sx={qrCardSx}>
      <CardBanner
        label={title ?? QR_CARDS[kind].title}
        role={role}
        badge={<BannerBadge label={doc ? 'Generado' : 'Sin generar'} />}
      />

      <Box p={2.5}
flex={1}
display="flex"
flexDirection="column">
        {doc ? (
          <>
            <Box display="flex"
justifyContent="center"
mb={2.5}>
              <QrFrame src={image}
role={role} />
            </Box>
            <LinkField href={doc.link} />
            <Paper
              variant="outlined"
              sx={(theme) => ({ p: 1.5, borderRadius: 2, bgcolor: tint(theme, role, 0.03), mb: 2 })}
            >
              <Stack spacing={0.5}>
                <MetaRow label="Slug"
value={doc.slug} />
                {doc.baseLink && <MetaRow label="Link base"
value={doc.baseLink} />}
                <MetaRow label="Formato"
value={doc.qr.format?.toUpperCase()} />
                <MetaRow label="Actualizado"
value={formatQrDate(doc.updatedAt)} />
              </Stack>
            </Paper>
          </>
        ) : (
          <Stack flex={1}
alignItems="center"
justifyContent="center"
py={3}>
            <Box
              sx={(theme) => ({
                width: 80,
                height: 80,
                borderRadius: 3,
                border: `2px dashed ${tintBorder(theme, role, 0.35)}`,
                bgcolor: tint(theme, role, 0.04),
                color: tintBorder(theme, role, 0.45),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mb: 2,
              })}
            >
              <QrCode2Rounded sx={{ fontSize: 40 }} />
            </Box>
            <Typography variant="subtitle2"
color="text.secondary"
gutterBottom>
              QR aún no generado
            </Typography>
            {expectedLink && (
              <>
                <Typography variant="caption"
color="text.disabled"
textAlign="center"
mb={1}>
                  Link que llevará este QR:
                </Typography>
                <LinkChip href={expectedLink} />
              </>
            )}
          </Stack>
        )}

        <Box flex={1} />

        {loadError && (
          <Alert severity="error"
sx={{ mb: 1.5, borderRadius: 2 }}>
            No se pudo consultar este QR. Usa «Refrescar todo» para reintentar.
          </Alert>
        )}
        {outdated && (
          <Alert severity="warning"
sx={{ mb: 1.5, borderRadius: 2 }}>
            El slug de la tienda cambió y este QR todavía apunta al anterior. Regenéralo antes de imprimir.
          </Alert>
        )}
        {blockedReason && (
          <Alert severity="info"
sx={{ mb: 1.5, borderRadius: 2 }}>
            {blockedReason}
          </Alert>
        )}

        <Stack direction="row"
spacing={1}
flexWrap="wrap"
useFlexGap
justifyContent="flex-end">
          <Button
            size="small"
            variant="outlined"
            color={role}
            startIcon={generating ? <CircularProgress size={14}
color="inherit" /> : <AutorenewRounded />}
            onClick={onGenerate}
            disabled={generating || Boolean(blockedReason)}
            sx={buttonSx}
          >
            {doc ? 'Regenerar' : 'Generar QR'}
          </Button>
          {doc && image && (
            <>
              <Button
                size="small"
                variant="outlined"
                color={role}
                startIcon={<DownloadRounded />}
                onClick={() => downloadRemoteFile(image, qrFileName(kind, doc))}
                sx={buttonSx}
              >
                Descargar
              </Button>
              <Button
                size="small"
                variant="contained"
                color={role}
                startIcon={<VisibilityRounded />}
                onClick={onPreview}
                sx={buttonSx}
              >
                Vista previa
              </Button>
            </>
          )}
        </Stack>
      </Box>
    </Paper>
  );
}
