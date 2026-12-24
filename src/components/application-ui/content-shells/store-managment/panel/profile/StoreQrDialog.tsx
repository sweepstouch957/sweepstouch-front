'use client';

import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Link as MuiLink,
  Typography,
  useTheme,
} from '@mui/material';
import { QRCodeSVG } from 'qrcode.react';

/** QR del opt-in de la tienda, en grande, con su enlace. */
export default function StoreQrDialog({
  open,
  onClose,
  href,
}: {
  open: boolean;
  onClose: () => void;
  /** Enlace que codifica el QR. */
  href: string;
}) {
  const theme = useTheme();

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <DialogTitle sx={{ fontSize: 16, fontWeight: 700, pb: 1 }}>QR del sorteo</DialogTitle>
      <DialogContent
        dividers
        sx={{ display: 'grid', placeItems: 'center', p: 3 }}
      >
        {/* Se dibuja acá mismo: el QR no sale a ningún servicio de terceros. */}
        <Box
          sx={{
            p: 1.5,
            bgcolor: 'common.white',
            borderRadius: 2,
            border: `1px solid ${theme.palette.divider}`,
            lineHeight: 0,
          }}
        >
          <QRCodeSVG
            value={href}
            size={260}
            title="QR del sorteo"
          />
        </Box>
        <Typography
          variant="caption"
          sx={{ mt: 2, textAlign: 'center', wordBreak: 'break-all' }}
        >
          <MuiLink
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            color="primary"
          >
            {href}
          </MuiLink>
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2 }}>
        <Button
          onClick={() => window.open(href, '_blank', 'noopener')}
          variant="contained"
          size="small"
          disableElevation
          sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
        >
          Abrir enlace
        </Button>
        <Button
          onClick={onClose}
          size="small"
          sx={{ borderRadius: 2, textTransform: 'none' }}
        >
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
