'use client';

import { money } from '@/components/application-ui/content-shells/qbo-receivables/constants';
import { useConfirm } from '@/components/base/confirm';
import type { QboCandidate, QboCustomerRow } from '@/services/qbo.service';
import {
  useQboCustomers,
  useQboLinkStore,
  useQboProposals,
  useQboUnlinkStore,
} from '@hooks/fetching/qbo/useQbo';
import LinkOffRoundedIcon from '@mui/icons-material/LinkOffRounded';
import LinkRoundedIcon from '@mui/icons-material/LinkRounded';
import PlaceRoundedIcon from '@mui/icons-material/PlaceRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  Divider,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';

type Props = {
  storeId: string;
  storeName?: string;
  /** `undefined` = todavía no se sabe (cargando o QuickBooks no respondió). */
  linked?: boolean;
};

/** Las señales que sostienen un candidato, para que el admin decida con datos y no a ciegas. */
function EvidenceChips({ c }: { c: QboCandidate }) {
  return (
    <Stack direction="row"
spacing={0.75}
flexWrap="wrap"
useFlexGap>
      <Chip
        size="small"
        label={c.streetHit ? 'Nº de calle igual' : 'Calle distinta'}
        color={c.streetHit ? 'success' : 'default'}
        variant="outlined"
      />
      <Chip
        size="small"
        label={c.zipHit ? 'Mismo ZIP' : 'ZIP no confirma'}
        color={c.zipHit ? 'success' : 'default'}
        variant="outlined"
      />
      <Chip
        size="small"
        label={`Nombre parecido ${Math.round(c.brandSim * 100)}%`}
        color={c.brandSim >= 0.55 ? 'success' : c.brandSim >= 0.3 ? 'warning' : 'default'}
        variant="outlined"
      />
    </Stack>
  );
}

export function LinkCustomerCard({ storeId, storeName, linked }: Props) {
  const confirm = useConfirm();
  const proposals = useQboProposals(storeId);
  const link = useQboLinkStore(storeId);
  const unlink = useQboUnlinkStore(storeId);
  // Vincular y quitar el vínculo no pueden correr a la vez.
  const busy = link.isPending || unlink.isPending;

  const [search, setSearch] = useState('');
  const [manual, setManual] = useState<QboCustomerRow | null>(null);
  // El catálogo son 270 filas: no se pide hasta que el admin abre el selector
  const [pickerOpen, setPickerOpen] = useState(false);
  const customers = useQboCustomers('', { enabled: pickerOpen });

  const proposal = proposals.data?.proposals?.[0];
  const store = storeName || 'esta tienda';

  /** Vincular encima de un vínculo que ya existe, o de un cliente tomado, se confirma. */
  const linkTo = async (qboCustomerId: string, qboName: string, takenByOther: boolean) => {
    if (linked || takenByOther) {
      const ok = await confirm({
        title: linked ? '¿Cambiar el cliente de QuickBooks?' : '¿Vincular con un cliente ya tomado?',
        description: [
          linked &&
            `${store} ya está vinculada a un cliente de QuickBooks. Si sigues, ese vínculo se reemplaza por «${qboName}».`,
          takenByOther &&
            `«${qboName}» ya está vinculado a otra tienda. Un cliente de QuickBooks debería pertenecer a una sola.`,
        ]
          .filter(Boolean)
          .join(' '),
        confirmLabel: 'Vincular de todos modos',
        severity: 'warning',
      });
      if (!ok) return;
    }
    link.mutate(qboCustomerId, { onSuccess: () => setManual(null) });
  };

  const removeLink = async () => {
    const ok = await confirm({
      title: '¿Quitar el vínculo con QuickBooks?',
      description: `${store} dejará de mostrar su saldo, facturas y pagos de QuickBooks hasta que la vincules otra vez. En QuickBooks no se borra nada.`,
      confirmLabel: 'Quitar vínculo',
      severity: 'warning',
    });
    if (ok) unlink.mutate();
  };

  return (
    <Card>
      <CardHeader
        avatar={<LinkRoundedIcon color="primary" />}
        title="Vínculo con QuickBooks"
        subheader={storeName || storeId}
        titleTypographyProps={{ variant: 'h6', fontWeight: 600 }}
      />
      <CardContent sx={{ pt: 0 }}>
        {proposal?.conflict && (
          <Alert severity="warning"
sx={{ mb: 2 }}>
            El mejor candidato ya está vinculado a otra tienda. Revisa antes de vincular.
          </Alert>
        )}

        {/* Candidatos sugeridos por dirección */}
        <Typography variant="subtitle2"
fontWeight={600}
sx={{ mb: 1 }}>
          Candidatos sugeridos
        </Typography>

        {proposals.isLoading ? (
          <Skeleton variant="rounded"
height={96}
sx={{ borderRadius: 2 }} />
        ) : proposals.isError ? (
          // Sin sugerencias igual se puede buscar a mano o quitar el vínculo, más abajo.
          <Alert
            severity="warning"
            action={
              <Button color="inherit"
size="small"
onClick={() => void proposals.refetch()}>
                Reintentar
              </Button>
            }
          >
            No se pudieron cargar los candidatos de QuickBooks. Puedes buscar el cliente a mano
            abajo.
          </Alert>
        ) : (
          !proposal?.candidates?.length && (
            <Typography variant="body2"
color="text.secondary">
              Ninguno. La dirección de esta tienda no coincide con ningún cliente. Búscalo a mano
              abajo.
            </Typography>
          )
        )}

        <Stack spacing={1.25}>
          {proposal?.candidates?.slice(0, 3).map((c, i) => {
            const recommended = i === 0 && proposal.confidence === 'auto';
            return (
              <Box
                key={c.qboCustomerId}
                sx={{
                  p: 1.5,
                  borderRadius: 1.5,
                  border: 1,
                  borderColor: recommended ? 'success.main' : 'divider',
                }}
              >
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ xs: 'stretch', sm: 'center' }}
                  spacing={1.5}
                >
                  <Box minWidth={0}>
                    <Stack direction="row"
alignItems="center"
spacing={1}>
                      <StorefrontRoundedIcon fontSize="small"
color="action" />
                      <Typography variant="body2"
fontWeight={600}>
                        {c.qboName}
                      </Typography>
                      {recommended && <Chip size="small"
label="Recomendado"
color="success" />}
                    </Stack>
                    {c.address && (
                      <Stack direction="row"
alignItems="center"
spacing={0.5}
sx={{ mt: 0.25 }}>
                        <PlaceRoundedIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
                        <Typography variant="body2"
color="text.secondary">
                          {c.address}
                        </Typography>
                      </Stack>
                    )}
                    <Box mt={0.75}>
                      <EvidenceChips c={c} />
                    </Box>
                  </Box>

                  <Stack alignItems={{ xs: 'flex-start', sm: 'flex-end' }}
spacing={0.75}>
                    <Typography variant="body2"
fontWeight={700}>
                      {money(c.balance)}
                    </Typography>
                    <Button
                      size="small"
                      variant={recommended ? 'contained' : 'outlined'}
                      disabled={busy}
                      onClick={() => linkTo(c.qboCustomerId, c.qboName, i === 0 && proposal.conflict)}
                    >
                      Vincular
                    </Button>
                  </Stack>
                </Stack>
              </Box>
            );
          })}
        </Stack>

        <Divider sx={{ my: 2.5 }} />

        {/* Selector manual sobre el catálogo completo */}
        <Typography variant="subtitle2"
fontWeight={600}
sx={{ mb: 1 }}>
          Buscar a mano
        </Typography>

        <Stack direction={{ xs: 'column', sm: 'row' }}
spacing={1.5}>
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
              <li {...props}
key={o.qboCustomerId}>
                <Box width="100%">
                  <Stack direction="row"
justifyContent="space-between"
spacing={1}>
                    <Typography variant="body2"
fontWeight={600}>
                      {o.qboName}
                    </Typography>
                    <Typography variant="body2"
color="text.secondary">
                      {money(o.balance)}
                    </Typography>
                  </Stack>
                  <Typography variant="body2"
color="text.secondary">
                    {o.address || 'Sin dirección'}
                    {o.linkedStoreName ? ` · ya vinculado a ${o.linkedStoreName}` : ''}
                  </Typography>
                </Box>
              </li>
            )}
            // Un cliente por tienda: los ya tomados por otra no se ofrecen
            getOptionDisabled={(o) => Boolean(o.linkedStoreId) && o.linkedStoreId !== storeId}
            renderInput={(params) => (
              <TextField {...params}
label="Cliente de QuickBooks"
placeholder="Nombre del cliente…" />
            )}
          />

          <Button
            variant="contained"
            disabled={!manual || busy}
            onClick={() => manual && linkTo(manual.qboCustomerId, manual.qboName, false)}
            sx={{ whiteSpace: 'nowrap' }}
          >
            Vincular
          </Button>
        </Stack>

        {/* Sólo hay vínculo que quitar si la tienda está vinculada (o no se pudo saber). */}
        {linked !== false && (
          <Box mt={2}>
            <Button
              size="small"
              color="inherit"
              startIcon={<LinkOffRoundedIcon />}
              disabled={busy}
              onClick={removeLink}
            >
              Quitar vínculo actual
            </Button>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

export default LinkCustomerCard;
