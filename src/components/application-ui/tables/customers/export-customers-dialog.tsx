'use client';

import PictureAsPdf from '@mui/icons-material/PictureAsPdf';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Radio,
  RadioGroup,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import type { ExportKind } from './customers-export';

type Props = {
  /** La base completa (números reales) sólo se ofrece a quien tiene permiso. */
  canExportFull: boolean;
  exporting: boolean;
  onExport: (kind: ExportKind) => void;
  onClose: () => void;
};

const OPTIONS: { value: ExportKind; label: string; hint: string }[] = [
  { value: 'completa', label: 'Base completa', hint: 'Todos los números reales, una columna.' },
  {
    value: 'parcial',
    label: 'Base parcial',
    hint: '80% con los últimos 3 dígitos cambiados; 20% real, incluidas cajeras, dueño y contactos de la tienda.',
  },
];

/** Se monta sólo mientras está abierto: la opción elegida vuelve a "parcial" cada vez. */
export default function ExportCustomersDialog({ canExportFull, exporting, onExport, onClose }: Props) {
  const [kind, setKind] = useState<ExportKind>('parcial');
  const options = canExportFull ? OPTIONS : OPTIONS.filter((o) => o.value !== 'completa');

  return (
    <Dialog
      open
      onClose={exporting ? undefined : onClose}
      maxWidth="xs"
      fullWidth
    >
      <DialogTitle sx={{ fontWeight: 700 }}>Exportar PDF</DialogTitle>
      <DialogContent>
        <RadioGroup
          value={kind}
          onChange={(e) => setKind(e.target.value as ExportKind)}
        >
          {options.map((o) => (
            <FormControlLabel
              key={o.value}
              value={o.value}
              control={<Radio />}
              sx={{ alignItems: 'flex-start', mb: 1.5, '& .MuiRadio-root': { pt: 0.25 } }}
              label={
                <Box>
                  <Typography fontWeight={600}>{o.label}</Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    {o.hint}
                  </Typography>
                </Box>
              }
            />
          ))}
        </RadioGroup>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button
          onClick={onClose}
          disabled={exporting}
        >
          Cancelar
        </Button>
        <Button
          variant="contained"
          startIcon={
            exporting ? (
              <CircularProgress
                size={16}
                color="inherit"
              />
            ) : (
              <PictureAsPdf />
            )
          }
          disabled={exporting}
          onClick={() => onExport(kind)}
        >
          {exporting ? 'Generando…' : 'Exportar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
