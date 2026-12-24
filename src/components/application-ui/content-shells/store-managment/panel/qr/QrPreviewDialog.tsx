'use client';

import { CloseRounded, DownloadRounded, OpenInNewRounded } from '@mui/icons-material';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { tint, tintBorder } from '@/theme/semantic';
import {
  CardBanner,
  CopyButton,
  downloadRemoteFile,
  formatFileSize,
  formatQrDate,
  MetaRow,
  QR_CARDS,
  qrFileName,
  qrImageUrl,
  type QrCardKind,
  type QrDoc,
} from './qr-parts';

interface Props {
  kind: QrCardKind;
  doc: QrDoc;
  onClose: () => void;
}

function CopyableField({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Typography
        variant="caption"
        color="text.secondary"
        textTransform="uppercase"
        letterSpacing={0.6}
        fontWeight={600}
      >
        {label}
      </Typography>
      <Stack direction="row"
alignItems="center"
flexWrap="wrap">
        <Typography variant="body2"
sx={{ wordBreak: 'break-all', fontFamily: 'monospace', fontSize: 12 }}>
          {value}
        </Typography>
        <CopyButton value={value} />
      </Stack>
    </Box>
  );
}

/** Vista previa de un QR generado. Se monta sólo mientras hay un QR elegido. */
export function QrPreviewDialog({ kind, doc, onClose }: Props) {
  const { title, role } = QR_CARDS[kind];
  const image = qrImageUrl(doc);
  const buttonSx = { borderRadius: 2, textTransform: 'none' } as const;

  return (
    <Dialog open
onClose={onClose}
maxWidth="md"
fullWidth
PaperProps={{ sx: { borderRadius: 3, overflow: 'hidden' } }}>
      <DialogTitle sx={{ p: 0 }}>
        <CardBanner
          label={title}
          role={role}
          badge={
            <IconButton size="small"
onClick={onClose}
aria-label="Cerrar"
sx={{ color: 'common.white' }}>
              <CloseRounded fontSize="small" />
            </IconButton>
          }
        />
      </DialogTitle>

      <DialogContent sx={{ p: 3 }}>
        <Grid container
spacing={3}
alignItems="flex-start">
          <Grid item
xs={12}
md={5}
sx={{ display: 'flex', justifyContent: 'center' }}>
            <Box
              sx={(theme) => ({
                width: '100%',
                maxWidth: 280,
                aspectRatio: '1/1',
                borderRadius: 3,
                overflow: 'hidden',
                border: `3px solid ${tintBorder(theme, role, 0.2)}`,
                bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'common.white',
                p: 2,
              })}
            >
              <Box component="img"
src={image}
alt="Código QR"
sx={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </Box>
          </Grid>

          <Grid item
xs={12}
md={7}>
            <Stack spacing={1.5}>
              <CopyableField label="Slug"
value={doc.slug} />
              <CopyableField label="Link destino"
value={doc.link} />
              <Divider />
              <Paper variant="outlined"
sx={(theme) => ({ p: 1.5, borderRadius: 2, bgcolor: tint(theme, role, 0.03) })}>
                <Stack spacing={0.6}>
                  <MetaRow label="Formato"
value={doc.qr.format?.toUpperCase()} />
                  <MetaRow label="Peso"
value={formatFileSize(doc.qr.size)} />
                  <MetaRow label="Corrección"
value={doc.qr.level} />
                  <MetaRow label="Archivo"
value={doc.qr.publicId} />
                  <MetaRow label="Generado"
value={formatQrDate(doc.qr.generatedAt)} />
                  <MetaRow label="Actualizado"
value={formatQrDate(doc.updatedAt)} />
                </Stack>
              </Paper>
            </Stack>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        {image && (
          <>
            <Button
              variant="contained"
              startIcon={<DownloadRounded />}
              onClick={() => downloadRemoteFile(image, qrFileName(kind, doc))}
              sx={buttonSx}
            >
              Descargar
            </Button>
            <Button
              variant="outlined"
              startIcon={<OpenInNewRounded />}
              href={image}
              target="_blank"
              rel="noopener noreferrer"
              sx={buttonSx}
            >
              Abrir
            </Button>
          </>
        )}
        <Button onClick={onClose}
sx={{ ...buttonSx, ml: 'auto' }}>
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
