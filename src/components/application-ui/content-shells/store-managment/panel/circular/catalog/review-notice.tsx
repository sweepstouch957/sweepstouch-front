'use client';

/**
 * Aviso de arriba de «Hoy»: la IA cotejó la lista contra el flyer y encontró datos distintos
 * (casi siempre precios). «Revisar los N» abre la misma tabla de decisiones que tiene
 * «Avanzado · agentes de IA», sin salir de la pestaña. Sin nada por decidir no se pinta.
 */
import type { ProductReviewItem } from '@/services/circular';
import {
  alpha,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';
import { memo, useState } from 'react';
import { kitButton } from '../../../panel-kit';
import ReviewDecisions from '../agents/ReviewDecisions';
import { reviewSummary } from './utils';

export const ReviewNotice = memo(function ReviewNotice({
  items,
  onApply,
  onIgnore,
  onOpenAgents,
}: {
  /** Lo que quedó por decidir (ProductReviewState.open). */
  items: ProductReviewItem[];
  onApply: (id: string) => void;
  onIgnore: (id: string) => void;
  /** Ir a «Avanzado · agentes de IA», donde está todo lo que hizo la IA. */
  onOpenAgents?: () => void;
}) {
  const [open, setOpen] = useState(false);
  if (!items.length) return null;
  const n = items.length;

  return (
    <>
      <Box
        role="status"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.5,
          px: 2.25,
          py: 1.5,
          borderRadius: '16px',
          border: '1px solid',
          borderColor: (t) => alpha(t.palette.primary.main, 0.3),
          bgcolor: (t) => alpha(t.palette.primary.main, 0.06),
        }}
      >
        <Typography sx={{ flex: '1 1 260px', minWidth: 0, fontSize: 13.5 }}>
          <Box
            component="span"
            sx={{ fontWeight: 700 }}
          >
            La IA encontró {reviewSummary(items)}.
          </Box>{' '}
          Decide cuál vale antes de que el cliente los vea.
        </Typography>
        <Button
          onClick={() => setOpen(true)}
          sx={kitButton.outline}
        >
          {n === 1 ? 'Revisarlo' : `Revisar los ${n}`}
        </Button>
      </Box>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ fontSize: 15, fontWeight: 700 }}>
          Lo que la IA encontró distinto al flyer
          <Typography sx={{ mt: 0.5, fontSize: 12.5, color: 'text.secondary' }}>
            «Aplicar» guarda lo que dice el flyer. «Ignorar» deja lo que está guardado.
          </Typography>
        </DialogTitle>
        <DialogContent
          dividers
          sx={{ px: { xs: 2, md: 2.25 }, py: 0 }}
        >
          <ReviewDecisions
            items={items}
            onApply={onApply}
            onIgnore={onIgnore}
          />
        </DialogContent>
        <DialogActions sx={{ px: 2.25, py: 1.5 }}>
          {onOpenAgents && (
            <Button
              onClick={onOpenAgents}
              sx={{ ...kitButton.outline, mr: 'auto' }}
            >
              Ver todo lo que hizo la IA
            </Button>
          )}
          <Button
            onClick={() => setOpen(false)}
            sx={kitButton.primary}
          >
            Listo
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
});
