'use client';

import CloseRounded from '@mui/icons-material/CloseRounded';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Link as MuiLink,
  Typography,
} from '@mui/material';
import { Field, FieldGrid, kitButton } from '../../panel-kit';
import {
  CopyLinkButton,
  displayLink,
  downloadRemoteFile,
  formatFileSize,
  formatQrDate,
  QR_CARDS,
  qrFileName,
  qrImageUrl,
  type QrCardKind,
  type QrDoc,
} from './qr-parts';

/** Cuánto daño aguanta el QR impreso y se sigue leyendo. */
const QUALITY_LABEL: Record<string, string> = { L: 'Baja', M: 'Normal', Q: 'Alta', H: 'Muy alta' };

interface Props {
  kind: QrCardKind;
  doc: QrDoc;
  generating: boolean;
  /** Vuelve a crear el archivo del QR con el link actual de la tienda. */
  onGenerate: () => void;
  onClose: () => void;
}

/** Un QR en grande, con sus datos. Se monta sólo mientras hay un QR elegido. */
export function QrPreviewDialog({ kind, doc, generating, onGenerate, onClose }: Props) {
  const { title } = QR_CARDS[kind];
  const image = qrImageUrl(doc);

  return (
    <Dialog
      open
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: '18px' } }}
    >
      <DialogTitle
        sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: 15, fontWeight: 700 }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>{title}</Box>
        <IconButton
          size="small"
          onClick={onClose}
          aria-label="Cerrar"
        >
          <CloseRounded fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent
        dividers
        sx={{ p: 0 }}
      >
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2.5, p: 2.5 }}>
          {image && (
            <Box
              sx={{
                width: 200,
                height: 200,
                p: 1.5,
                borderRadius: '14px',
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'common.white',
                flexShrink: 0,
                mx: { xs: 'auto', sm: 0 },
              }}
            >
              <Box
                component="img"
                src={image}
                alt={`QR de ${title}`}
                sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </Box>
          )}
          <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
              {QR_CARDS[kind].use}
            </Typography>
            <MuiLink
              href={doc.link}
              target="_blank"
              rel="noopener noreferrer"
              underline="hover"
              color="text.primary"
              sx={{
                display: 'block',
                fontSize: 13,
                fontWeight: 600,
                mt: 1,
                mb: 1.5,
                overflowWrap: 'anywhere',
              }}
            >
              {displayLink(doc.link)}
            </MuiLink>
            <CopyLinkButton value={doc.link} />
          </Box>
        </Box>

        <FieldGrid min={140}>
          <Field
            label="Identificador"
            value={doc.slug}
            mono
          />
          <Field
            label="Formato"
            value={doc.qr.format?.toUpperCase()}
          />
          <Field
            label="Peso"
            value={formatFileSize(doc.qr.size)}
          />
          <Field
            label="Generado"
            value={doc.qr.generatedAt ? formatQrDate(doc.qr.generatedAt) : undefined}
          />
          <Field
            label="Actualizado"
            value={formatQrDate(doc.updatedAt)}
          />
          <Field
            label="Calidad"
            value={doc.qr.level ? QUALITY_LABEL[doc.qr.level] : undefined}
          />
          {doc.baseLink && (
            <Field
              label="Link del sorteo"
              value={displayLink(doc.baseLink)}
              span={2}
            />
          )}
          <Field
            label="Nombre del archivo"
            value={doc.qr.publicId}
            mono
            span={2}
          />
        </FieldGrid>
      </DialogContent>

      <DialogActions sx={{ px: 2.5, py: 2, gap: 1, flexWrap: 'wrap' }}>
        <Button
          onClick={onGenerate}
          disabled={generating}
          sx={{ ...kitButton.outline, mr: 'auto' }}
          startIcon={
            generating ? (
              <CircularProgress
                size={14}
                color="inherit"
              />
            ) : undefined
          }
        >
          {generating ? 'Generando…' : 'Volver a generar'}
        </Button>
        {image && (
          <>
            <Button
              href={image}
              target="_blank"
              rel="noopener noreferrer"
              sx={kitButton.outline}
            >
              Abrir imagen
            </Button>
            <Button
              onClick={() => downloadRemoteFile(image, qrFileName(kind, doc))}
              sx={kitButton.primary}
            >
              Descargar QR
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}
