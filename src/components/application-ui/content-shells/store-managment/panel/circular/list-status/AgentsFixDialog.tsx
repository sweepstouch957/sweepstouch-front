'use client';

import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';
import { kitButton } from '../../../panel-kit';
import type { Ruling } from './utils';

/** «Arreglar con IA»: qué va a hacer la IA con la lista de hoy, antes de mandarla. */
export default function AgentsFixDialog({
  ruling: r,
  pending,
  onClose,
  onOpenAgents,
  onConfirm,
}: {
  ruling: Ruling | null;
  pending: boolean;
  onClose: () => void;
  onOpenAgents: () => void;
  onConfirm: () => void;
}) {
  const piece = r?.kind === 'circular' ? 'circular' : 'flyer';
  return (
    <Dialog
      open
      onClose={pending ? undefined : onClose}
      maxWidth="xs"
      fullWidth
    >
      <DialogTitle sx={{ fontSize: 15, fontWeight: 700 }}>Arreglar con IA</DialogTitle>
      <DialogContent>
        <Typography sx={{ mb: 1, fontSize: 13.5 }}>
          Sobre <b>{r?.title}</b>
          {r ? ` (${r.products} productos leídos, ${r.uniqueProducts} distintos)` : ''}, la IA:
        </Typography>
        <Typography
          component="ul"
          sx={{ pl: 2.5, m: 0, fontSize: 13.5, '& li': { mb: 0.5 } }}
        >
          <li>
            Corrige precios mal escritos (&quot;9$95&quot; → &quot;$9.95&quot;) y quita precios
            regulares que no tienen sentido.
          </li>
          <li>
            Deja visibles sólo los productos de este {piece}, oculta el resto y quita los
            repetidos.
          </li>
          <li>
            Vuelve a leer el arte página por página y compara precios, nombres y letra chica. Lo
            dudoso queda en «Hoy» para decidir.
          </li>
          <li>Rehace las fotos que falten o no se parezcan al producto.</li>
        </Typography>
        <Typography sx={{ mt: 1.5, fontSize: 12.5, color: 'text.secondary' }}>
          No cambia lo que ya corregiste a mano. Tarda unos minutos.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Button
          onClick={() => {
            onClose();
            onOpenAgents();
          }}
          sx={{ ...kitButton.outline, mr: 'auto' }}
        >
          Ver cómo va
        </Button>
        <Button
          onClick={onClose}
          disabled={pending}
          sx={kitButton.outline}
        >
          Cancelar
        </Button>
        <Button
          disabled={pending}
          onClick={onConfirm}
          sx={kitButton.primary}
        >
          {pending ? 'Empezando…' : 'Arreglar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
