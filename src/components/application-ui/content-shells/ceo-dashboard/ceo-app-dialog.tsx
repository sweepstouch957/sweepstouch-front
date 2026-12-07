'use client';

/**
 * App del CEO: vincular un teléfono escaneando un QR (la app no tiene pantalla de login) y
 * revocar los vinculados. El QR lleva una llave que sólo sirve para LEER el tablero, dura un año
 * y se muestra una sola vez: al cerrar este diálogo ya no se puede volver a ver.
 */
import {
  useCeoAppDevices,
  usePairCeoAppDevice,
  useRevokeCeoAppDevice,
} from '@/hooks/fetching/ceo/useCeo';
import type { CeoAppDevice, CeoAppPairing } from '@/services/ceo.service';
import PhoneIphoneRoundedIcon from '@mui/icons-material/PhoneIphoneRounded';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { dayOf } from './constants';

/** Base de la API para la app: la misma del panel, absoluta y sin la barra final. */
const PANEL_API = process.env.NEXT_PUBLIC_API_URL || '';
const API_BASE = (
  PANEL_API.startsWith('https://') ? PANEL_API : 'https://api.sweepstouch.com/api'
).replace(/\/+$/, '');
const errorOf = (e: any, fallback: string) => e?.response?.data?.error || fallback;

function stateOf(d: CeoAppDevice) {
  if (d.revokedAt) return { label: 'Revocado', color: 'default' } as const;
  if (new Date(d.expiresAt) < new Date()) return { label: 'Vencido', color: 'default' } as const;
  return { label: 'Activo', color: 'success' } as const;
}

function DeviceRow({ device }: { device: CeoAppDevice }) {
  const revoke = useRevokeCeoAppDevice();
  const state = stateOf(device);
  const onRevoke = () => {
    if (!window.confirm(`¿Revocar "${device.name}"? Ese teléfono deja de ver el tablero en menos de un minuto.`)) return;
    revoke.mutate(device.id, {
      onSuccess: () => toast.success('Teléfono revocado'),
      onError: (e) => toast.error(errorOf(e, 'No se pudo revocar')),
    });
  };
  return (
    <Stack
      direction="row"
      alignItems="center"
      gap={1.5}
      sx={{ py: 1 }}
    >
      <PhoneIphoneRoundedIcon color={state.color === 'success' ? 'primary' : 'disabled'} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{device.name}</Typography>
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
          Vinculado el {dayOf(device.createdAt)} por {device.createdBy || '—'}
          {device.revokedAt
            ? ` · revocado el ${dayOf(device.revokedAt)}`
            : ` · vence el ${dayOf(device.expiresAt)}`}
        </Typography>
      </Box>
      <Chip
        size="small"
        variant="outlined"
        color={state.color}
        label={state.label}
        sx={{ height: 22, fontSize: 11, fontWeight: 700 }}
      />
      {state.label === 'Activo' && (
        <Button
          size="small"
          color="error"
          disabled={revoke.isPending}
          onClick={onRevoke}
        >
          Revocar
        </Button>
      )}
    </Stack>
  );
}

export default function CeoAppDialog({ onClose }: { onClose: () => void }) {
  const devices = useCeoAppDevices();
  const pair = usePairCeoAppDevice();
  const [name, setName] = useState('Teléfono del CEO');
  const [pairing, setPairing] = useState<CeoAppPairing | null>(null);

  const onPair = () =>
    pair.mutate(name, {
      onSuccess: ({ token, device }) =>
        setPairing({ v: 1, api: API_BASE, token, name: device.name }),
      onError: (e) => toast.error(errorOf(e, 'No se pudo vincular')),
    });

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle sx={{ pb: 0.5 }}>App del CEO</DialogTitle>
      <DialogContent>
        <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 2 }}>
          La app abre directo, sin usuario ni contraseña, y sólo con la huella del teléfono. Se
          vincula una vez escaneando este QR. La llave sólo sirve para leer el tablero, dura un año
          y se puede revocar aquí.
        </Typography>

        {pairing ? (
          <Stack
            alignItems="center"
            gap={1.5}
          >
            <Box sx={{ p: 2, bgcolor: '#ffffff', borderRadius: 3, lineHeight: 0 }}>
              <QRCodeSVG
                value={JSON.stringify(pairing)}
                size={260}
                level="M"
                marginSize={0}
                title={`Código de vinculación de ${pairing.name}`}
              />
            </Box>
            <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{pairing.name}</Typography>
            <Alert
              severity="warning"
              sx={{ fontSize: 13 }}
            >
              Este código da acceso al tablero. Escanéalo ahora desde la app y cierra: no se
              vuelve a mostrar. Si alguien más lo vio, revoca el teléfono y vincula otro.
            </Alert>
          </Stack>
        ) : (
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            gap={1.5}
            alignItems={{ sm: 'flex-start' }}
          >
            <TextField
              size="small"
              label="Nombre del teléfono"
              value={name}
              onChange={(e) => setName(e.target.value)}
              inputProps={{ maxLength: 60 }}
              sx={{ flex: 1 }}
            />
            <Button
              variant="contained"
              disabled={pair.isPending || !name.trim()}
              onClick={onPair}
            >
              {pair.isPending ? 'Generando…' : 'Generar código QR'}
            </Button>
          </Stack>
        )}

        <Divider sx={{ my: 2.5 }} />
        <Typography
          variant="subtitle2"
          fontWeight={700}
        >
          Teléfonos vinculados
        </Typography>
        {devices.isLoading && (
          <Skeleton
            variant="rounded"
            height={56}
            sx={{ mt: 1 }}
          />
        )}
        {devices.isError && (
          <Alert
            severity="error"
            sx={{ mt: 1 }}
          >
            No se pudo cargar la lista de teléfonos.
          </Alert>
        )}
        {devices.data?.length === 0 && (
          <Typography sx={{ fontSize: 13, color: 'text.secondary', py: 1 }}>
            Todavía no hay teléfonos vinculados.
          </Typography>
        )}
        {devices.data?.map((d) => (
          <DeviceRow
            key={d.id}
            device={d}
          />
        ))}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Cerrar</Button>
      </DialogActions>
    </Dialog>
  );
}
