'use client';

import { referralRewardClient } from '@/services/sweepstakes.service';
import { uploadCampaignImage } from '@/services/upload.service';
import CardGiftcardRounded from '@mui/icons-material/CardGiftcardRounded';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Switch,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';
import ReferralResults from './ReferralResults';
import ReferralRewardForm from './ReferralRewardForm';
import type { ImageValue, ReferralRewardFormValues } from './constants';

interface Props {
  storeId: string;
}

/** Sube la imagen si se eligió una nueva; si no, deja la guardada (o vacío si se quitó). */
const resolveImage = async ({ file, url }: ImageValue) => (file ? (await uploadCampaignImage(file)).url : url);

/**
 * Recompensa por referidos, por tienda. El que comparte gana UN cupón la
 * primera vez que alguien se registra con su código; le llega por MMS.
 */
const ReferralRewardsPanel = ({ storeId }: Props) => {
  const qc = useQueryClient();
  const configKey = ['referral-reward-config', storeId];

  const [tab, setTab] = useState(0);
  /** El formulario avisa si tiene cambios sin guardar (para no activar algo distinto a lo que se ve). */
  const [formDirty, setFormDirty] = useState(false);

  const configQuery = useQuery({
    queryKey: configKey,
    queryFn: () => referralRewardClient.getConfig(storeId),
  });
  const statsQuery = useQuery({
    queryKey: ['referral-program-stats', storeId],
    queryFn: () => referralRewardClient.programStats(storeId),
  });
  const rewardsQuery = useQuery({
    queryKey: ['referral-reward-list', storeId],
    queryFn: () => referralRewardClient.listRewards(storeId),
  });

  const config = configQuery.data?.config;
  const active = config?.active ?? false;
  // Fallo de carga: guardar con los valores por defecto pisaría la recompensa que ya existe.
  const loadFailed = configQuery.isError && !configQuery.data;

  const save = useMutation({
    mutationFn: async (values: ReferralRewardFormValues) => {
      const imageUrl = await resolveImage(values.image);
      const bannerDesktopUrl = await resolveImage(values.bannerDesktop);
      const bannerMobileUrl = await resolveImage(values.bannerMobile);
      const res = await referralRewardClient.upsertConfig({
        storeId,
        active,
        title: values.title,
        amount: values.amount,
        minPurchase: values.minPurchase,
        imageUrl,
        bannerDesktopUrl,
        bannerMobileUrl,
        message: values.message,
        shareMessage: values.shareMessage,
        terms: values.terms,
        referredBonusCoupon: values.referredBonusCoupon,
        invitesRequired: values.invitesRequired,
        validDays: values.validDays,
        allowRepeatPhones: values.allowRepeatPhones,
      });
      return res.config;
    },
    onSuccess: () => {
      toast.success('Recompensa guardada.');
      return qc.invalidateQueries({ queryKey: configKey });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error || 'No se pudo guardar.'),
  });

  const toggle = useMutation({
    mutationFn: () => referralRewardClient.toggleActive(storeId),
    onSuccess: (r) => {
      toast.success(r.active ? 'Recompensa activada' : 'Recompensa pausada');
      return qc.invalidateQueries({ queryKey: configKey });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error || 'No se pudo cambiar el estado.'),
  });

  const handleToggle = () => {
    if (!active) {
      // Sin configuración guardada el backend crea una con valores por defecto y la
      // deja en vivo: se exige guardar primero lo que se ve en pantalla.
      if (!config) {
        toast.error('Primero guarda la recompensa; después la puedes activar.');
        return;
      }
      if (formDirty) {
        toast.error('Guarda los cambios antes de activar la recompensa.');
        return;
      }
    }
    toggle.mutate();
  };

  if (configQuery.isLoading) {
    return (
      <Box display="flex"
justifyContent="center"
alignItems="center"
height="40vh">
        <CircularProgress size={32}
thickness={5} />
      </Box>
    );
  }

  const invites = statsQuery.data?.totals.invites;

  return (
    <Box p={{ xs: 2, md: 3 }}>
      <Paper elevation={0}
sx={{ border: '1px solid', borderColor: 'divider', p: 2, mb: 3, borderRadius: 2.5 }}>
        <Stack direction="row"
justifyContent="space-between"
alignItems="center"
gap={2}>
          <Box>
            <Stack direction="row"
alignItems="center"
spacing={1}>
              <CardGiftcardRounded color="primary" />
              <Typography variant="h6"
fontWeight={800}>
                Recompensa por referidos
              </Typography>
              {active && (
                <Chip
                  label="ACTIVA"
                  size="small"
                  variant="outlined"
                  color="success"
                  sx={{ height: 18, fontSize: 10, fontWeight: 900 }}
                />
              )}
            </Stack>
            <Typography variant="caption"
color="text.secondary">
              Desde su Mi cuenta el cliente registra los teléfonos de sus amigos y gana el cupón al instante (QR para
              la caja + MMS con la imagen). El bot de WhatsApp escribe a cada amigo con su link y le pregunta si compra
              aquí.
            </Typography>
          </Box>
          <Stack direction="row"
alignItems="center"
spacing={1}>
            <Typography variant="caption"
fontWeight={700}
color={active ? 'success.main' : 'text.secondary'}>
              {active ? 'Activa' : 'Pausada'}
            </Typography>
            <Switch
              size="small"
              checked={active}
              onChange={handleToggle}
              disabled={toggle.isPending || loadFailed}
              inputProps={{ 'aria-label': 'Activar o pausar la recompensa por referidos' }}
            />
          </Stack>
        </Stack>
      </Paper>

      {loadFailed && (
        <Alert severity="error"
sx={{ mb: 2 }}
action={<Button onClick={() => configQuery.refetch()}>Reintentar</Button>}>
          No se pudo cargar la recompensa de esta tienda. No se puede guardar hasta que cargue.
        </Alert>
      )}

      <Tabs value={tab}
onChange={(_, v) => setTab(v)}
sx={{ mb: 2, '& .MuiTab-root': { textTransform: 'none', fontWeight: 700 } }}>
        <Tab label="Configuración" />
        <Tab label={`Resultados${invites ? ` (${invites})` : ''}`} />
      </Tabs>

      {/* El formulario queda montado al cambiar de pestaña: si no, se perdería lo escrito sin guardar. */}
      <Box sx={{ maxWidth: 920, display: tab === 0 ? 'block' : 'none' }}>
        <ReferralRewardForm
          config={config}
          onSubmit={save.mutateAsync}
          saving={save.isPending}
          disabled={loadFailed}
          onDirtyChange={setFormDirty}
        />
      </Box>

      {tab === 1 && (
        <ReferralResults
          stats={statsQuery.data}
          statsLoading={statsQuery.isLoading}
          statsError={statsQuery.isError}
          onRetryStats={() => statsQuery.refetch()}
          rewards={rewardsQuery.data?.data}
          rewardsLoading={rewardsQuery.isLoading}
          rewardsError={rewardsQuery.isError}
          onRetryRewards={() => rewardsQuery.refetch()}
          fallback={configQuery.data?.metrics}
        />
      )}
    </Box>
  );
};

export default ReferralRewardsPanel;
