'use client';

/**
 * Qué le llega al cliente cuando se registra en el sorteo de esta tienda: un
 * mensaje con imagen, sólo texto o nada. Hay tiendas que no pagan la
 * confirmación y otras que sólo quieren texto. Se guarda al elegir.
 */
import { updateStorePatch, type Store } from '@/services/store.service';
import { alpha, Box, Typography } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { PanelCard, SectionHeader } from '../../panel-kit';
import { OPTIN_PRICES, type OptinMode } from './use-store-optin';

const OPTIONS: { value: OptinMode; label: string; hint: string }[] = [
  {
    value: 'mms',
    label: 'Mensaje con imagen',
    hint: 'El arte de bienvenida del sorteo. Lo que usan casi todas las tiendas.',
  },
  { value: 'sms', label: 'Sólo texto', hint: 'Un mensaje corto de confirmación, sin imagen.' },
  {
    value: 'none',
    label: 'Nada',
    hint: 'El cliente queda registrado y no se le manda confirmación.',
  },
];

const priceLabel = (mode: OptinMode) =>
  OPTIN_PRICES[mode] ? `$${OPTIN_PRICES[mode]} por registro` : 'Sin costo';

export default function OptinConfirmationCard({ store }: { store: Store }) {
  const qc = useQueryClient();
  const storeId = store._id || store.id;
  const current: OptinMode = store.optinConfirmation || 'mms';
  const save = useMutation({
    mutationFn: (mode: OptinMode) => updateStorePatch(storeId, { optinConfirmation: mode }),
    // Se espera el refetch de la tienda: sin esto la opción volvía un instante al valor viejo.
    onSuccess: (_result, mode) => {
      toast.success(`Guardado: ${OPTIONS.find((o) => o.value === mode)?.label}`);
      return qc.invalidateQueries({ queryKey: ['store', storeId] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error || 'No se pudo guardar'),
  });
  const shown = save.isPending ? save.variables : current;

  return (
    <PanelCard>
      <SectionHeader title="Al registrarse, el cliente recibe" />
      <Box sx={{ px: 2.25, py: 2 }}>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
          Se guarda al elegir. De aquí sale el costo de abajo.
        </Typography>
        <Box
          role="group"
          aria-label="Al registrarse, el cliente recibe"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))',
            gap: 1.5,
            mt: 1.5,
          }}
        >
          {OPTIONS.map((option) => {
            const on = option.value === shown;
            return (
              <Box
                key={option.value}
                component="button"
                type="button"
                aria-pressed={on}
                disabled={save.isPending}
                onClick={() => option.value !== current && save.mutate(option.value)}
                sx={{
                  textAlign: 'left',
                  px: 1.75,
                  py: 1.5,
                  borderRadius: '14px',
                  border: '2px solid',
                  borderColor: on ? 'primary.main' : 'divider',
                  bgcolor: (t) => (on ? alpha(t.palette.primary.main, 0.06) : 'background.paper'),
                  color: 'text.primary',
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                  transition: 'border-color .15s, background-color .15s',
                  '&:hover': { borderColor: on ? 'primary.main' : 'text.disabled' },
                  '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
                  '&:disabled': { cursor: 'progress', opacity: 0.7 },
                  '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
                }}
              >
                <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{option.label}</Typography>
                <Typography
                  sx={{ fontSize: 12.5, color: 'text.secondary', mt: 0.5, lineHeight: 1.45 }}
                >
                  {option.hint}
                </Typography>
                <Typography sx={{ fontSize: 12.5, fontWeight: 700, mt: 0.75 }}>
                  {priceLabel(option.value)}
                </Typography>
              </Box>
            );
          })}
        </Box>
        {store.active === false && (
          <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: 'warning.dark', mt: 1.5 }}>
            Esta tienda está inactiva: no se manda nada, elijas lo que elijas.
          </Typography>
        )}
      </Box>
    </PanelCard>
  );
}
