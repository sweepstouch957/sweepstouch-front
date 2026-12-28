'use client';

import { useQboStoreDetail } from '@hooks/fetching/qbo/useQbo';
import { alpha, Alert, Box, Button, Skeleton, Stack, Typography, type Theme } from '@mui/material';
import { useState, type ReactNode } from 'react';
import { kitButton, PanelCard, panelDivider, StatusPill } from '../../panel-kit';
import { alertSx, CardHead, noteSx } from '../billing/billing-ui';
import { qboLinkOf, type QboLink } from '../billing/use-debt-today';
import { formatMoment } from '../billing/utils/billingFormatters';
import LinkCustomerCard from './LinkCustomerCard';
import { QboLedgerFold } from './QboLedgerFold';
import SyncFromQboDialog from './SyncFromQboDialog';
import { useQboLinking } from './use-qbo-linking';

type Props = { storeId: string; storeName?: string };

const LINK_PILL: Record<QboLink, { label: string; tone: 'success' | 'warning' | 'neutral' }> = {
  loading: { label: 'Consultando…', tone: 'neutral' },
  error: { label: 'No se pudo consultar', tone: 'warning' },
  linked: { label: 'Conectada', tone: 'success' },
  unlinked: { label: 'Sin conectar', tone: 'neutral' },
};

/** Botón de la zona de cuidado: rojo, para que no se confunda con una acción normal. */
const dangerButtonSx = (filled: boolean) => ({
  ...kitButton.outline,
  color: 'error.dark',
  borderColor: (t: Theme) => alpha(t.palette.error.main, 0.45),
  bgcolor: filled ? (t: Theme) => alpha(t.palette.error.main, 0.08) : 'background.paper',
  '&:hover': {
    borderColor: 'error.main',
    bgcolor: (t: Theme) => alpha(t.palette.error.main, 0.12),
  },
});

function DangerRow({
  title,
  hint,
  action,
}: {
  title: string;
  hint: ReactNode;
  action: ReactNode;
}) {
  return (
    <Box
      sx={{
        px: 2.25,
        py: 1.5,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.5,
        borderTop: (t) => `1px solid ${panelDivider(t)}`,
      }}
    >
      <Box sx={{ flex: '999 1 300px', minWidth: 0 }}>
        <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>{title}</Typography>
        <Typography sx={{ mt: 0.25, ...noteSx }}>{hint}</Typography>
      </Box>
      {action}
    </Box>
  );
}

/**
 * QuickBooks de la tienda (pestaña de Facturación).
 *
 * Orden deliberado: primero la conexión, después lo que QuickBooks dice que debe, y
 * sólo al final lo que cambia la facturación. Reemplazar sin haber mirado las facturas
 * es cómo se borra el historial equivocado.
 */
export function StoreQuickbooksPanel({ storeId, storeName }: Props) {
  const detail = useQboStoreDetail(storeId);
  const link = qboLinkOf(detail);
  // "Sin conectar" sólo cuando QuickBooks respondió que no lo está: cargando o con error
  // no se sabe, y decirlo sería mentir.
  const linked = link === 'linked' ? true : link === 'unlinked' ? false : undefined;
  const linking = useQboLinking(storeId, storeName, linked);

  const [choosing, setChoosing] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);

  const pill = LINK_PILL[link];
  const data = detail.data?.linked && link === 'linked' ? detail.data : null;
  // Sin conexión no hay nada más que hacer acá que elegir el cliente: va abierto.
  const showChooser = link === 'unlinked' || choosing;

  return (
    <Stack gap={2}>
      <PanelCard>
        <CardHead
          divider={false}
          title="Conexión con QuickBooks"
          badge={
            <StatusPill
              label={pill.label}
              tone={pill.tone}
            />
          }
          hint={
            link === 'linked'
              ? `Esta tienda está conectada a su cliente de QuickBooks. Última actualización: ${formatMoment(detail.dataUpdatedAt)}.`
              : link === 'unlinked'
                ? 'Esta tienda todavía no está conectada. Elige abajo cuál es su cliente de QuickBooks para ver su saldo real.'
                : link === 'error'
                  ? 'QuickBooks no respondió.'
                  : 'Preguntando a QuickBooks…'
          }
          action={
            <>
              {link !== 'loading' && link !== 'unlinked' && (
                <Button
                  aria-expanded={choosing}
                  onClick={() => setChoosing((on) => !on)}
                  sx={kitButton.outline}
                >
                  {link === 'linked' ? 'Cambiar de cliente' : 'Elegir cliente'}
                </Button>
              )}
              <Button
                disabled={detail.isFetching}
                onClick={() => void detail.refetch()}
                sx={kitButton.primary}
              >
                {detail.isFetching ? 'Actualizando…' : 'Actualizar ahora'}
              </Button>
            </>
          }
        />
      </PanelCard>

      {link === 'error' && (
        <Alert
          severity="warning"
          sx={alertSx}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => void detail.refetch()}
            >
              Reintentar
            </Button>
          }
        >
          No se pudo consultar QuickBooks, así que no sabemos si esta tienda está conectada ni
          cuánto debe. Puede ser que la conexión con QuickBooks haya vencido.
        </Alert>
      )}

      {link === 'loading' && (
        <Skeleton
          variant="rounded"
          height={120}
          sx={{ borderRadius: '18px' }}
        />
      )}

      {showChooser && (
        <LinkCustomerCard
          storeId={storeId}
          busy={linking.busy}
          onLink={(customer, takenByOther, onLinked) =>
            linking.linkTo(customer, takenByOther, () => {
              onLinked?.();
              setChoosing(false);
            })
          }
        />
      )}

      {data && (
        <QboLedgerFold
          invoices={data.invoices}
          payments={data.payments}
        />
      )}

      {/* Lo que cambia la facturación, al final. Sin conexión no hay nada que cuidar. */}
      {linked !== false && link !== 'loading' && (
        <PanelCard sx={{ borderColor: (t: Theme) => alpha(t.palette.error.main, 0.45) }}>
          <CardHead
            divider={false}
            tone="error"
            title="Zona de cuidado"
            hint="Estas acciones cambian la facturación de la tienda. Piden escribir el nombre de la tienda antes de aplicar; reemplazar muestra además una vista previa recién calculada."
          />

          {link === 'linked' && (
            <DangerRow
              title="Reemplazar las facturas de aquí con las de QuickBooks"
              hint={
                <>
                  Borra las facturas y pagos de esta tienda en Sweepstouch y trae los de QuickBooks.
                  No se puede deshacer. Revisa antes: si el cliente está duplicado en QuickBooks, parte
                  de su deuda vive en el otro registro y aquí se perdería.
                </>
              }
              action={
                <Button
                  onClick={() => setSyncOpen(true)}
                  sx={dangerButtonSx(true)}
                >
                  Ver vista previa
                </Button>
              }
            />
          )}

          <DangerRow
            title="Desconectar de QuickBooks"
            hint="La deuda deja de actualizarse sola hasta volver a conectar. En QuickBooks no se borra nada."
            action={
              <Button
                disabled={linking.busy}
                onClick={linking.removeLink}
                sx={dangerButtonSx(false)}
              >
                Desconectar
              </Button>
            }
          />
        </PanelCard>
      )}

      {/* Se monta al abrir: cada vez pide una revisión nueva, nunca una guardada. */}
      {syncOpen && (
        <SyncFromQboDialog
          storeId={storeId}
          onClose={() => setSyncOpen(false)}
        />
      )}
    </Stack>
  );
}

export default StoreQuickbooksPanel;
