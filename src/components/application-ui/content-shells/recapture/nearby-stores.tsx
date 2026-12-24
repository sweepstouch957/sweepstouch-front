'use client';

import {
  EmptyBlock,
  kitButton,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import {
  noteSx,
  rowActionSx,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import type { RecaptureNeighbor, RecaptureRow } from '@/services/recapture.service';
import { alpha, Box, Button, Typography, type Theme } from '@mui/material';
import { nearness, num, numbersOf } from './recapture-model';
import { StepTitle } from './recapture-ui';

type Props = {
  source: RecaptureRow['store'];
  nearby: RecaptureNeighbor[];
  /** La tienda activa elegida para recibir a los números. */
  target: RecaptureNeighbor | null;
  radiusMi: number;
  /** Hay un «quitar» en camino: no se lanza otro encima. */
  undoing: boolean;
  onPick: (neighborId: string) => void;
  onInvite: (neighbor: RecaptureNeighbor) => void;
  onAddDirect: (neighbor: RecaptureNeighbor) => void;
  onUndo: (neighbor: RecaptureNeighbor) => void;
};

const dividerTop = { borderTop: (t: Theme) => `1px solid ${panelDivider(t)}` } as const;

// Con `span`: van dentro de un botón, que no admite listas ni párrafos.
function Figure({ label, value }: { label: string; value: string }) {
  return (
    <Box
      component="span"
      sx={{ minWidth: 0 }}
    >
      <Typography
        component="span"
        sx={{ display: 'block', fontSize: 11.5, color: 'text.secondary' }}
      >
        {label}
      </Typography>
      <Typography
        component="span"
        sx={{
          display: 'block',
          fontSize: 13.5,
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}

/** Una tienda activa cercana: se toca para elegirla como destino de la invitación. */
function NeighborCard({
  neighbor,
  chosen,
  undoing,
  onPick,
  onUndo,
}: {
  neighbor: RecaptureNeighbor;
  chosen: boolean;
} & Pick<Props, 'undoing' | 'onPick' | 'onUndo'>) {
  return (
    <Box
      sx={{
        minWidth: 0,
        borderRadius: '14px',
        border: '1px solid',
        borderColor: chosen ? 'primary.main' : 'divider',
        bgcolor: (t: Theme) => (chosen ? alpha(t.palette.primary.main, 0.05) : 'background.paper'),
      }}
    >
      <Box
        component="button"
        type="button"
        aria-pressed={chosen}
        onClick={() => onPick(neighbor.id)}
        sx={{
          width: '100%',
          p: 1.5,
          display: 'flex',
          flexDirection: 'column',
          gap: 0.75,
          border: 0,
          borderRadius: 'inherit',
          bgcolor: 'transparent',
          color: 'text.primary',
          fontFamily: 'inherit',
          textAlign: 'left',
          cursor: 'pointer',
          '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
          <Typography
            component="span"
            sx={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}
          >
            {neighbor.name}
          </Typography>
          {chosen && (
            <Typography
              component="span"
              sx={{ fontSize: 12, fontWeight: 700, color: 'primary.main', whiteSpace: 'nowrap' }}
            >
              Elegida
            </Typography>
          )}
        </Box>
        <Typography
          component="span"
          sx={{ fontSize: 12.5, color: 'text.secondary' }}
        >
          {nearness(neighbor)}
        </Typography>
        <Box
          component="span"
          sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1 }}
        >
          <Figure
            label="Sus clientes"
            value={num(neighbor.audience)}
          />
          <Figure
            label="Ya están ahí"
            value={num(neighbor.alreadyThere)}
          />
          <Figure
            label="Por invitar"
            value={num(neighbor.recoverable)}
          />
        </Box>
      </Box>

      {neighbor.added > 0 && (
        <Box sx={{ px: 0.5, pb: 0.75 }}>
          <Button
            color="inherit"
            disabled={undoing}
            onClick={() => onUndo(neighbor)}
            sx={{ ...rowActionSx, color: 'text.secondary', '&:hover': { color: 'error.main' } }}
          >
            Quitar los {num(neighbor.added)} que se le pasaron
          </Button>
        </Box>
      )}
    </Box>
  );
}

/** Pasos 2 y 3: elegir la tienda activa y la única acción principal de la pantalla. */
export default function NearbyStores({
  source,
  nearby,
  target,
  radiusMi,
  undoing,
  onPick,
  onInvite,
  onAddDirect,
  onUndo,
}: Props) {
  if (!target) {
    return (
      <EmptyBlock
        title="No tiene ninguna tienda activa cerca"
        hint={`No hay tiendas activas en su código postal ni a ${radiusMi} millas. Prueba una distancia mayor.`}
      />
    );
  }

  const nobodyLeft = target.recoverable === 0;

  return (
    <>
      <Box sx={{ px: 2.25, pt: 2, pb: 2.25, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
        <StepTitle step={2}>¿A qué tienda activa los invitas?</StepTitle>
        <Box
          role="group"
          aria-label="Tiendas activas cercanas"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 250px), 1fr))',
            gap: 1.25,
          }}
        >
          {nearby.map((neighbor) => (
            <NeighborCard
              key={neighbor.id}
              neighbor={neighbor}
              chosen={neighbor.id === target.id}
              undoing={undoing}
              onPick={onPick}
              onUndo={onUndo}
            />
          ))}
        </Box>
        <Typography sx={noteSx}>
          Los números que ya son clientes de la tienda activa no reciben la invitación. Las cifras
          se actualizan cada 30 minutos.
        </Typography>
      </Box>

      <Box
        sx={{
          px: 2.25,
          py: 1.75,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.25,
          ...dividerTop,
        }}
      >
        <Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
          <StepTitle step={3}>Invítalos</StepTitle>
          <Typography sx={{ mt: 0.25, ...noteSx }}>
            {nobodyLeft
              ? `Todos los números de ${source.name} ya son clientes de ${target.name}: no queda nadie por invitar.`
              : `Les llega un mensaje a ${numbersOf(target.recoverable)} de ${
                  source.name
                } para que se suscriban a ${
                  target.name
                }. Antes de agendarlo puedes revisar el mensaje.`}
          </Typography>
        </Box>
        <Button
          disabled={nobodyLeft}
          onClick={() => onAddDirect(target)}
          sx={kitButton.outline}
        >
          Pasarlos sin mensaje
        </Button>
        <Button
          disabled={nobodyLeft}
          onClick={() => onInvite(target)}
          sx={kitButton.primary}
        >
          Preparar la invitación
        </Button>
      </Box>
    </>
  );
}
