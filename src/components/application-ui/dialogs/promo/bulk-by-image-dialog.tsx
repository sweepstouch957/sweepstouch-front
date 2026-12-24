'use client';

import {
  kitButton,
  PANEL,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { adCountLabel } from '@/components/application-ui/tables/promos/constants';
import { promoService, type ImageField, type ImageMatchPreview } from '@/services/promo.service';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';

interface Props {
  open: boolean;
  imageUrl: string;
  onClose: () => void;
  /** Se llama cuando algo cambió, para refrescar el listado */
  onDone: () => void;
}

type Action = 'replace' | 'deactivate' | 'delete';

/** Lo que dice cada opción, el aviso de qué va a pasar y el botón, según la acción. */
const ACTION_COPY: Record<Action, { option: string; summary: (n: number) => string; button: string }> = {
  replace: {
    option: 'Cambiarla por otra imagen',
    summary: (n) => `Se cambia la imagen en ${adCountLabel(n)}`,
    button: 'Cambiar en',
  },
  deactivate: {
    option: 'Quitarla de las tiendas (el anuncio queda guardado)',
    summary: (n) => `${adCountLabel(n)} ${n === 1 ? 'sale' : 'salen'} de las tiendas`,
    button: 'Quitar',
  },
  delete: {
    option: 'Borrar los anuncios para siempre',
    summary: (n) => `${adCountLabel(n)} se ${n === 1 ? 'borra' : 'borran'} para siempre`,
    button: 'Borrar',
  },
};

const fieldSx = { '& .MuiOutlinedInput-root': { borderRadius: '12px', fontSize: 13.5 } } as const;
const noteSx = { fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 } as const;

/**
 * Acciones masivas sobre una imagen.
 *
 * El caso que la motivó: se subió mal la foto de un ganador de sorteo. Como las
 * promos genéricas se copian a cada tienda, esa imagen quedó en más de cien
 * documentos y no había forma de reemplazarla ni de bajarla — el listado sólo
 * dejaba borrar de a una, y por id.
 *
 * El diálogo primero MUESTRA qué va a tocar y recién después deja actuar:
 * una acción masiva a ciegas sobre cien registros no es una herramienta.
 */
export const BulkByImageDialog = ({ open, imageUrl, onClose, onDone }: Props) => {
  const [field, setField] = useState<ImageField>('any');
  const [action, setAction] = useState<Action>('replace');
  const [newMobile, setNewMobile] = useState('');
  const [newDesktop, setNewDesktop] = useState('');
  const [typed, setTyped] = useState('');

  // Sólo genéricas: una promo custom es de UNA tienda y se edita desde su fila.
  const match = { imageUrl, field, mode: 'exact' as const, category: 'generic' as const };

  const { data: preview, isFetching } = useQuery<ImageMatchPreview>({
    queryKey: ['promos-by-image', imageUrl, field],
    queryFn: () => promoService.findByImage(match),
    enabled: open && Boolean(imageUrl),
  });

  const total = preview?.total ?? 0;

  const run = useMutation({
    mutationFn: async () => {
      if (action === 'replace') {
        const patch: Record<string, string> = {};
        if (newMobile.trim()) patch.imageMobile = newMobile.trim();
        if (newDesktop.trim()) patch.imageDesktop = newDesktop.trim();
        return promoService.updateByImage({ ...match, ...patch });
      }
      return promoService.removeByImage({
        ...match,
        confirm: true,
        deactivate: action === 'deactivate',
      });
    },
    onSuccess: (res: any) => {
      const d = res?.data || {};
      const n =
        (d.promosModificadas ?? d.promosDesactivadas ?? d.promosEliminadas ?? 0) +
        (d.genericasModificadas ?? d.genericasDesactivadas ?? d.genericasEliminadas ?? 0);
      toast.success(n === 1 ? '1 anuncio corregido' : `${n.toLocaleString('es-US')} anuncios corregidos`);
      onDone();
      onClose();
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.error || 'No se pudo completar. Inténtalo de nuevo.'),
  });

  const nothingToReplace = action === 'replace' && !newMobile.trim() && !newDesktop.trim();
  // Borrar es lo único sin vuelta atrás: se escribe BORRAR para habilitarlo.
  const deleteUnconfirmed = action === 'delete' && typed.trim().toUpperCase() !== 'BORRAR';
  const blocked = total === 0 || nothingToReplace || deleteUnconfirmed || run.isPending;
  const copy = ACTION_COPY[action];
  const sweepstakes = preview?.sweepstakes ?? [];
  const stores = preview?.stores ?? [];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: `${PANEL.radiusCard}px`, backgroundImage: 'none' } }}
    >
      <DialogTitle sx={{ fontSize: 16, fontWeight: 700 }}>
        Corregir una imagen en todas las tiendas
      </DialogTitle>

      <DialogContent
        dividers
        sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
      >
        <Box>
          <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>Imagen que salió mal</Typography>
          <Typography sx={{ ...noteSx, wordBreak: 'break-all' }}>{imageUrl}</Typography>
        </Box>

        <TextField
          size="small"
          select
          label="Dónde buscarla"
          value={field}
          onChange={(e) => setField(e.target.value as ImageField)}
          sx={fieldSx}
        >
          <MenuItem value="any">En la imagen de teléfono y en la de computadora</MenuItem>
          <MenuItem value="mobile">Sólo en la de teléfono</MenuItem>
          <MenuItem value="desktop">Sólo en la de computadora</MenuItem>
        </TextField>

        {/* Qué se va a tocar, antes de tocarlo */}
        {isFetching ? (
          <Stack
            direction="row"
            gap={1}
            alignItems="center"
          >
            <CircularProgress size={16} />
            <Typography sx={{ fontSize: 13 }}>Buscando qué anuncios usan esta imagen…</Typography>
          </Stack>
        ) : total === 0 ? (
          <Alert
            severity="info"
            sx={{ borderRadius: '12px', fontSize: 13 }}
          >
            Ningún anuncio de sorteo usa esta imagen. Los anuncios de una sola tienda se corrigen uno
            por uno, con «Editar» en la lista.
          </Alert>
        ) : (
          <Alert
            severity={action === 'delete' ? 'error' : 'warning'}
            sx={{ borderRadius: '12px', fontSize: 13 }}
          >
            <AlertTitle sx={{ fontSize: 13.5, fontWeight: 700 }}>
              {copy.summary(total)}
            </AlertTitle>

            {/* A qué sorteo pertenece: es lo que decide si el cambio va o no */}
            {sweepstakes.length > 0 && (
              <Typography sx={{ fontSize: 13, fontWeight: 600, mb: 0.75 }}>
                {sweepstakes.length === 1 ? 'Sorteo: ' : 'Sorteos: '}
                {sweepstakes.map((x) => x.name).join(', ')}
              </Typography>
            )}

            <Stack
              direction="row"
              gap={0.75}
              flexWrap="wrap"
            >
              <StatusPill
                label={`${preview?.promoTotal ?? 0} en tiendas`}
                dot={false}
              />
              <StatusPill
                label={`${preview?.genericTotal ?? 0} del sorteo`}
                dot={false}
              />
            </Stack>

            {stores.length > 0 && (
              <Typography sx={{ ...noteSx, mt: 1 }}>
                {stores.slice(0, 6).join(' · ')}
                {stores.length > 6 && ` y ${stores.length - 6} más`}
              </Typography>
            )}
          </Alert>
        )}

        <Box>
          <Typography
            id="bulk-action-label"
            sx={{ fontSize: 12.5, fontWeight: 700, mb: 0.25 }}
          >
            Qué quieres hacer
          </Typography>
          <RadioGroup
            aria-labelledby="bulk-action-label"
            value={action}
            onChange={(e) => setAction(e.target.value as Action)}
          >
            {(Object.keys(ACTION_COPY) as Action[]).map((key) => (
              <FormControlLabel
                key={key}
                value={key}
                control={<Radio size="small" />}
                label={ACTION_COPY[key].option}
                componentsProps={{ typography: { sx: { fontSize: 13.5 } } }}
              />
            ))}
          </RadioGroup>
        </Box>

        {action === 'replace' && (
          <Stack gap={1.5}>
            <TextField
              size="small"
              label="Enlace de la imagen nueva para teléfono"
              value={newMobile}
              onChange={(e) => setNewMobile(e.target.value)}
              placeholder="https://…"
              sx={fieldSx}
            />
            <TextField
              size="small"
              label="Enlace de la imagen nueva para computadora"
              value={newDesktop}
              onChange={(e) => setNewDesktop(e.target.value)}
              placeholder="https://…"
              helperText="Deja un campo vacío para no tocar esa imagen."
              sx={fieldSx}
            />
          </Stack>
        )}

        {action === 'delete' && (
          <Alert
            severity="error"
            sx={{ borderRadius: '12px', fontSize: 13 }}
          >
            <AlertTitle sx={{ fontSize: 13.5, fontWeight: 700 }}>Esto no se puede deshacer</AlertTitle>
            <Typography sx={{ fontSize: 13, mb: 1.5 }}>
              Quitarla de las tiendas hace lo mismo para el cliente y conserva el historial. Borra
              sólo si el anuncio nunca debió existir.
            </Typography>
            <TextField
              size="small"
              fullWidth
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              label="Escribe BORRAR para confirmar"
              sx={fieldSx}
            />
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button
          onClick={onClose}
          sx={kitButton.outline}
        >
          Cancelar
        </Button>
        <Button
          variant="contained"
          disableElevation
          color={action === 'delete' ? 'error' : 'primary'}
          disabled={blocked}
          onClick={() => run.mutate()}
          startIcon={run.isPending ? <CircularProgress size={14} /> : undefined}
          sx={{ minHeight: 40, px: 2, borderRadius: '12px', fontSize: 13.5, fontWeight: 700, textTransform: 'none' }}
        >
          {copy.button} {adCountLabel(total)}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
