'use client';

import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { shopperWhatsappService } from '@/services/shopper-whatsapp.service';
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Typography,
} from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { previewGreeting, type SendBatch } from './whatsapp-bot';

const people = (n: number) => `${n} ${n === 1 ? 'persona' : 'personas'}`;

/**
 * Confirmación antes de enviar el WhatsApp automático (el saludo con 3 opciones).
 * Dice a cuántas personas les llega y muestra el mensaje tal como sale.
 * Se monta sólo mientras está abierto: cada envío arranca sin estado viejo.
 */
export function SendWaDialog({
  batch,
  onClose,
}: {
  batch: SendBatch;
  onClose: () => void;
}): React.JSX.Element {
  const qc = useQueryClient();
  const [resend, setResend] = useState(false);
  const { targets, alreadySent } = batch;
  const toSend = resend ? targets.length : targets.length - alreadySent;
  const first = targets[0];

  const send = useMutation({
    mutationFn: () => shopperWhatsappService.send(targets, resend),
    onSuccess: (r) => {
      if (!r.ok) {
        toast.error(r.message || 'No se pudo enviar. Inténtalo de nuevo.');
        return;
      }
      toast.success(
        r.total
          ? `Se está enviando a ${people(r.total)}${r.skipped ? ` · ${r.skipped} ya lo tenían` : ''}`
          : 'Todas ya habían recibido el mensaje'
      );
      // Sale un mensaje cada 1.5 s: se refresca ahora y el intervalo hace el resto.
      qc.invalidateQueries({ queryKey: ['shopper-status'] });
      onClose();
    },
    onError: () => toast.error('No se pudo enviar. Inténtalo de nuevo.'),
  });

  return (
    <Dialog
      open
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: '18px', m: { xs: 1.5, sm: 4 } } }}
    >
      <DialogTitle sx={{ fontSize: 16, fontWeight: 700 }}>Enviar el WhatsApp automático</DialogTitle>
      <DialogContent>
        <Stack gap={1.5}>
          <Typography sx={{ fontSize: 13.5 }}>
            {toSend
              ? `Le llegará a ${people(toSend)}. Sale un mensaje cada segundo y medio, más o menos.`
              : 'Todas estas personas ya recibieron el mensaje.'}
            {alreadySent && !resend
              ? ` ${alreadySent === 1 ? '1 ya lo recibió y no se le repite.' : `${alreadySent} ya lo recibieron y no se les repite.`}`
              : ''}
          </Typography>

          {alreadySent > 0 && (
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={resend}
                  onChange={(e) => setResend(e.target.checked)}
                />
              }
              label={`Enviarlo otra vez también a ${
                alreadySent === 1 ? 'la persona que ya lo recibió' : `las ${alreadySent} que ya lo recibieron`
              }`}
              componentsProps={{ typography: { sx: { fontSize: 13.5 } } }}
            />
          )}

          <Box>
            <Typography sx={{ mb: 0.75, fontSize: 12, fontWeight: 600, color: 'text.secondary' }}>
              Así les llega el mensaje (se envía en inglés)
            </Typography>
            <Box
              sx={{
                p: 1.5,
                borderRadius: '12px',
                bgcolor: 'action.hover',
                whiteSpace: 'pre-line',
                fontSize: 13.5,
                lineHeight: 1.5,
              }}
            >
              {previewGreeting(first?.name || '', first?.storeName || '')}
            </Box>
            <Typography sx={{ mt: 0.75, fontSize: 12, color: 'text.secondary' }}>
              Es un ejemplo con la primera persona. Cada quien recibe su nombre, su tienda y los datos
              reales de su lista: productos, ahorro, puntos y fecha de vencimiento.
            </Typography>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 0.5 }}>
        <Button
          onClick={onClose}
          sx={kitButton.outline}
        >
          Cancelar
        </Button>
        <Button
          onClick={() => send.mutate()}
          disabled={send.isPending || !toSend}
          sx={kitButton.primary}
        >
          {send.isPending ? 'Enviando…' : `Enviar a ${people(toSend)}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
