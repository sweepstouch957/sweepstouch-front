'use client';

import {
  alertSx,
  rowActionSx,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  kitButton,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { Customer } from '@/services/customerService';
import { Alert, Box, Button, Chip, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import { useRef, useState } from 'react';
import ListLinks from './list-links';
import { numbersLabel, recipientLabel, softBoxSx, type MmsSend } from './shared';

type Props = {
  mmsSend: MmsSend;
  selected: Customer[];
  /** El circular es un PDF: el mensaje necesita una imagen aparte. */
  circularIsPdf: boolean;
  /** Falta esa imagen: sin ella no se puede enviar. */
  needsImage: boolean;
  /** Hay imagen (la del circular o una subida): el mensaje la lleva adjunta. */
  hasImage: boolean;
  imageFile: File | null;
  onImageFileChange: (file: File | null) => void;
};

/** Un mensaje de más de 160 caracteres cuenta doble, y de más de 320, triple. */
const lengthTone = (count: number) => (count > 320 ? 'error' : count > 160 ? 'warning' : 'success');

/** Segundo paso de la prueba: revisar el mensaje (se puede editar) y a quién le llega. */
export default function ComposeStep({
  mmsSend,
  selected,
  circularIsPdf,
  needsImage,
  hasImage,
  imageFile,
  onImageFileChange,
}: Props) {
  const [editing, setEditing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const length = mmsSend.smsText.length;

  if (!mmsSend.listResult) return null;

  return (
    <Stack gap={2}>
      <ListLinks list={mmsSend.listResult} />

      <Box>
        <Box sx={{ mb: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          <Typography sx={{ flex: 1, fontSize: 13.5, fontWeight: 700 }}>
            {mmsSend.generatingText ? 'Preparando el mensaje…' : 'Mensaje que se envía'}
          </Typography>
          <StatusPill
            label={`${length} caracteres`}
            tone={lengthTone(length)}
          />
          <Button
            onClick={() => setEditing((on) => !on)}
            sx={rowActionSx}
          >
            {editing ? 'Dejar de editar' : 'Editar el mensaje'}
          </Button>
        </Box>

        {mmsSend.generatingText ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress
              size={28}
              aria-label="Preparando el mensaje"
            />
          </Box>
        ) : editing ? (
          <TextField
            multiline
            rows={6}
            fullWidth
            value={mmsSend.smsText}
            onChange={(e) => mmsSend.setSmsText(e.target.value)}
            inputProps={{ 'aria-label': 'Mensaje que se envía' }}
            sx={{ '& .MuiInputBase-root': { fontSize: 13 } }}
          />
        ) : (
          <Box sx={{ ...softBoxSx, fontSize: 13, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
            {mmsSend.smsText}
          </Box>
        )}
      </Box>

      {circularIsPdf && (
        <Box>
          <input
            type="file"
            ref={fileRef}
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImageFileChange(file);
            }}
          />
          <Alert
            severity={needsImage ? 'warning' : 'success'}
            sx={{ ...alertSx, mb: 1 }}
          >
            {needsImage
              ? 'El circular es un PDF: sube su imagen. La prueba sale con imagen y sin ella no se envía.'
              : 'Imagen lista: el mensaje sale con el circular adjunto.'}
          </Alert>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
            {imageFile && (
              <Chip
                label={imageFile.name}
                size="small"
                onDelete={() => onImageFileChange(null)}
              />
            )}
            <Button
              onClick={() => fileRef.current?.click()}
              sx={kitButton.outline}
            >
              {imageFile ? 'Cambiar la imagen' : 'Subir la imagen del circular'}
            </Button>
          </Box>
        </Box>
      )}

      <Box sx={softBoxSx}>
        <Typography sx={{ fontSize: 13 }}>
          Se envía a <strong>{numbersLabel(selected.length)}</strong>
          {hasImage && ', con la imagen del circular adjunta'}.
        </Typography>
        <Box sx={{ mt: 0.75, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          {selected.map((customer) => (
            <Chip
              key={customer.phoneNumber}
              size="small"
              label={recipientLabel(customer)}
            />
          ))}
        </Box>
        {selected.length > 1 && (
          <Typography sx={{ mt: 0.75, fontSize: 12.5, color: 'text.secondary' }}>
            El texto es el mismo, pero el link y la lista se generan por cliente.
          </Typography>
        )}
      </Box>

      {mmsSend.error && (
        <Alert
          severity="error"
          sx={alertSx}
        >
          {mmsSend.error}
        </Alert>
      )}
    </Stack>
  );
}
