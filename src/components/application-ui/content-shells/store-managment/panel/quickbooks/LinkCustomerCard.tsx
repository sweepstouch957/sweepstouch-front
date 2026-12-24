'use client';

import { money } from '@/components/application-ui/content-shells/qbo-receivables/constants';
import type { QboCandidate, QboCustomerRow } from '@/services/qbo.service';
import { useQboCustomers, useQboProposals } from '@hooks/fetching/qbo/useQbo';
import { Alert, Autocomplete, Box, Button, Skeleton, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { kitButton, PanelCard, StatusPill } from '../../panel-kit';
import { alertSx, CardHead, noteSx } from '../billing/billing-ui';
import type { QboCustomerPick } from './use-qbo-linking';

type Props = {
  storeId: string;
  /** Hay una acción de conexión corriendo: no se lanza otra. */
  busy: boolean;
  onLink: (customer: QboCustomerPick, takenByOther: boolean, onLinked?: () => void) => void;
};

const groupTitleSx = { fontSize: 13.5, fontWeight: 700 } as const;

/** Las señales que sostienen un candidato, para decidir con datos y no a ciegas. */
function Evidence({ c }: { c: QboCandidate }) {
  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      gap={0.75}
    >
      <StatusPill
        label={c.streetHit ? 'Nº de calle igual' : 'Calle distinta'}
        tone={c.streetHit ? 'success' : 'neutral'}
      />
      <StatusPill
        label={c.zipHit ? 'Mismo código postal' : 'Código postal no confirma'}
        tone={c.zipHit ? 'success' : 'neutral'}
      />
      <StatusPill
        label={`Nombre parecido ${Math.round(c.brandSim * 100)}%`}
        tone={c.brandSim >= 0.55 ? 'success' : c.brandSim >= 0.3 ? 'warning' : 'neutral'}
      />
    </Stack>
  );
}

/** Elegir cuál cliente de QuickBooks es esta tienda: los sugeridos o buscándolo a mano. */
export function LinkCustomerCard({ storeId, busy, onLink }: Props) {
  const proposals = useQboProposals(storeId);

  const [search, setSearch] = useState('');
  const [manual, setManual] = useState<QboCustomerRow | null>(null);
  // El catálogo son 270 filas: no se pide hasta que se abre el selector
  const [pickerOpen, setPickerOpen] = useState(false);
  const customers = useQboCustomers('', { enabled: pickerOpen });

  const proposal = proposals.data?.proposals?.[0];

  return (
    <PanelCard>
      <CardHead
        title="Elegir el cliente de QuickBooks"
        hint="Sugerimos los que tienen la misma dirección que la tienda. Si no está, búscalo por nombre."
      />

      <Stack
        gap={1.5}
        sx={{ p: 2.25 }}
      >
        {proposal?.conflict && (
          <Alert
            severity="warning"
            sx={alertSx}
          >
            El mejor candidato ya está conectado a otra tienda. Revisa antes de conectar.
          </Alert>
        )}

        <Typography sx={groupTitleSx}>Candidatos sugeridos</Typography>

        {proposals.isLoading ? (
          <Skeleton
            variant="rounded"
            height={84}
          />
        ) : proposals.isError ? (
          // Sin sugerencias igual se puede buscar a mano, más abajo.
          <Alert
            severity="warning"
            sx={alertSx}
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => void proposals.refetch()}
              >
                Reintentar
              </Button>
            }
          >
            No se pudieron cargar los candidatos de QuickBooks. Puedes buscar el cliente a mano
            abajo.
          </Alert>
        ) : (
          !proposal?.candidates?.length && (
            <Typography sx={noteSx}>
              Ninguno. La dirección de esta tienda no coincide con ningún cliente. Búscalo a mano
              abajo.
            </Typography>
          )
        )}

        {proposal?.candidates?.slice(0, 3).map((c, i) => {
          const recommended = i === 0 && proposal.confidence === 'auto';
          return (
            <Box
              key={c.qboCustomerId}
              sx={{
                p: 1.5,
                borderRadius: '12px',
                border: '1px solid',
                borderColor: recommended ? 'success.main' : 'divider',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 1.5,
              }}
            >
              <Stack
                gap={0.75}
                sx={{ flex: '999 1 280px', minWidth: 0 }}
              >
                <Stack
                  direction="row"
                  flexWrap="wrap"
                  alignItems="center"
                  gap={1}
                >
                  <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>{c.qboName}</Typography>
                  {recommended && (
                    <StatusPill
                      label="Recomendado"
                      tone="success"
                      dot={false}
                    />
                  )}
                </Stack>
                {c.address && <Typography sx={noteSx}>{c.address}</Typography>}
                <Evidence c={c} />
              </Stack>

              <Typography sx={{ fontSize: 13, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                Debe {money(c.balance)}
              </Typography>
              <Button
                disabled={busy}
                onClick={() => onLink(c, i === 0 && proposal.conflict, () => setManual(null))}
                sx={recommended ? kitButton.primary : kitButton.outline}
              >
                Conectar
              </Button>
            </Box>
          );
        })}

        <Typography sx={{ mt: 1, ...groupTitleSx }}>Buscar a mano</Typography>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          gap={1.5}
        >
          <Autocomplete
            fullWidth
            size="small"
            open={pickerOpen}
            onOpen={() => setPickerOpen(true)}
            onClose={() => setPickerOpen(false)}
            options={customers.data?.customers ?? []}
            loading={customers.isLoading}
            value={manual}
            onChange={(_, v) => setManual(v)}
            inputValue={search}
            onInputChange={(_, v) => setSearch(v)}
            getOptionLabel={(o) => o.qboName}
            isOptionEqualToValue={(a, b) => a.qboCustomerId === b.qboCustomerId}
            noOptionsText={
              customers.isError ? 'No se pudo cargar la lista de QuickBooks' : 'Sin resultados'
            }
            loadingText="Cargando clientes de QuickBooks…"
            renderOption={(props, o) => (
              <li
                {...props}
                key={o.qboCustomerId}
              >
                <Box width="100%">
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    gap={1}
                  >
                    <Typography sx={{ fontSize: 13, fontWeight: 700 }}>{o.qboName}</Typography>
                    <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                      {money(o.balance)}
                    </Typography>
                  </Stack>
                  <Typography sx={noteSx}>
                    {o.address || 'Sin dirección'}
                    {o.linkedStoreName ? ` · ya conectado a ${o.linkedStoreName}` : ''}
                  </Typography>
                </Box>
              </li>
            )}
            // Un cliente por tienda: los ya tomados por otra no se ofrecen
            getOptionDisabled={(o) => Boolean(o.linkedStoreId) && o.linkedStoreId !== storeId}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Cliente de QuickBooks"
                placeholder="Nombre del cliente…"
              />
            )}
          />

          <Button
            disabled={!manual || busy}
            onClick={() => manual && onLink(manual, false, () => setManual(null))}
            sx={kitButton.outline}
          >
            Conectar
          </Button>
        </Stack>
      </Stack>
    </PanelCard>
  );
}

export default LinkCustomerCard;
