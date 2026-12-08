'use client';

/**
 * Tablero del CEO: ingresos por supermercado, costo oficial de Infobip y margen, audiencia,
 * RCS y alertas. Sólo lectura (lo único que se carga es la factura mensual de Infobip).
 *
 * Shell: único que conoce React Query. Pide de una vez todas las pantallas que el rol puede
 * ver (el backend las responde desde memoria), así cambiar de pestaña no espera nada. Las
 * pantallas con gráficas se cargan aparte para que la página abra rápido.
 */
import {
  useCeoAccess,
  useCeoAlerts,
  useCeoAudience,
  useCeoCollections,
  useCeoCosts,
  useCeoDecisions,
  useCeoPace,
  useCeoRcs,
  useCeoStores,
  useCeoSummary,
} from '@/hooks/fetching/ceo/useCeo';
import type { CeoPacePeriod, CeoScreen } from '@/services/ceo.service';
import InsightsRoundedIcon from '@mui/icons-material/InsightsRounded';
import PhoneIphoneRoundedIcon from '@mui/icons-material/PhoneIphoneRounded';
import {
  Alert,
  Box,
  Button,
  LinearProgress,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import dynamic from 'next/dynamic';
import { useCallback, useMemo, useState } from 'react';
import AlertsScreen from './alerts-screen';
import { ScreenSkeleton } from './ceo-ui';
import CollectionsPanel from './collections-panel';
import { currentMonth, FIRST_MONTH, monthLong, monthOptions, SCREEN_LABEL } from './constants';
import SummaryScreen from './summary-screen';

// Next exige las opciones de dynamic() escritas en línea (no en una variable).
const StoresScreen = dynamic(() => import('./stores-screen'), {
  ssr: false,
  loading: ScreenSkeleton,
});
const CostsScreen = dynamic(() => import('./costs-screen'), {
  ssr: false,
  loading: ScreenSkeleton,
});
const AudienceScreen = dynamic(() => import('./audience-screen'), {
  ssr: false,
  loading: ScreenSkeleton,
});
const RcsScreen = dynamic(() => import('./rcs-screen'), { ssr: false, loading: ScreenSkeleton });
const DecisionsScreen = dynamic(() => import('./decisions-screen'), {
  ssr: false,
  loading: ScreenSkeleton,
});
const InvoiceDialog = dynamic(() => import('./invoice-dialog'), { ssr: false });
const SettingsDialog = dynamic(() => import('./settings-dialog'), { ssr: false });
const CeoAppDialog = dynamic(() => import('./ceo-app-dialog'), { ssr: false });

const NO_SCREENS: CeoScreen[] = []; // referencia estable

export default function CeoDashboard() {
  const access = useCeoAccess();
  const screens = access.data?.screens ?? NO_SCREENS;
  const [pickedMonth, setPickedMonth] = useState('');
  const [pickedTab, setPickedTab] = useState<CeoScreen | null>(null);
  const [loadingInvoice, setLoadingInvoice] = useState(false);
  const [editingSettings, setEditingSettings] = useState(false);
  const [pairingApp, setPairingApp] = useState(false);

  const month = pickedMonth || access.data?.defaultMonth || '';
  const year = Number(month.slice(0, 4)) || new Date().getFullYear();
  const tab = pickedTab && screens.includes(pickedTab) ? pickedTab : screens[0];
  const can = useCallback((screen: CeoScreen) => screens.includes(screen), [screens]);

  const summary = useCeoSummary(month, can('summary'));
  const decisions = useCeoDecisions(month, can('decisions'));
  const stores = useCeoStores(month, can('stores'));
  const costs = useCeoCosts(year, can('costs'));
  const audience = useCeoAudience(year, can('audience'));
  const rcs = useCeoRcs(month, can('rcs'));
  const alerts = useCeoAlerts(month, can('alerts'));
  const [pacePeriod, setPacePeriod] = useState<CeoPacePeriod>('month');
  const pace = useCeoPace(pacePeriod, can('summary') && tab === 'summary');
  const collections = useCeoCollections(
    can('decisions') && (tab === 'summary' || tab === 'decisions')
  );

  const months = useMemo(() => monthOptions(FIRST_MONTH, currentMonth()), []);
  const openInvoice = useCallback(() => setLoadingInvoice(true), []);
  const closeInvoice = useCallback(() => setLoadingInvoice(false), []);
  const openSettings = useCallback(() => setEditingSettings(true), []);
  const closeSettings = useCallback(() => setEditingSettings(false), []);
  const closeApp = useCallback(() => setPairingApp(false), []);
  const active = { summary, decisions, stores, costs, audience, rcs, alerts }[tab ?? 'summary'];

  if (access.isLoading) return <Box sx={{ p: 3 }}>{ScreenSkeleton()}</Box>;
  if (!screens.length) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="warning">No tienes acceso al Tablero del CEO.</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: '100%', overflowX: 'hidden' }}>
      <Stack
        direction="row"
        alignItems="center"
        flexWrap="wrap"
        gap={2}
        sx={{ mb: 1 }}
      >
        <InsightsRoundedIcon color="primary" />
        <Box sx={{ flex: 1, minWidth: 200 }}>
          <Typography
            variant="h5"
            fontWeight={800}
          >
            Tablero del CEO
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
          >
            Sólo lectura · cada cifra con su fuente y fecha · lo estimado va rotulado
          </Typography>
        </Box>
        {access.data?.canEditSettings && (
          <Button
            variant="outlined"
            size="small"
            startIcon={<PhoneIphoneRoundedIcon />}
            onClick={() => setPairingApp(true)}
          >
            App del CEO
          </Button>
        )}
        <TextField
          select
          size="small"
          label="Mes"
          value={month}
          onChange={(e) => setPickedMonth(e.target.value)}
          sx={{ minWidth: 200 }}
        >
          {months.map((m) => (
            <MenuItem
              key={m}
              value={m}
              sx={{ textTransform: 'capitalize' }}
            >
              {monthLong(m)}
              {m === currentMonth() ? ' (en curso)' : ''}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <Tabs
        value={tab}
        onChange={(_, v: CeoScreen) => setPickedTab(v)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}
      >
        {screens.map((s) => (
          <Tab
            key={s}
            value={s}
            label={SCREEN_LABEL[s]}
          />
        ))}
      </Tabs>

      <Box sx={{ height: 4, mb: 1 }}>{active?.isFetching && <LinearProgress />}</Box>
      {active?.isError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
        >
          No se pudo cargar esta pantalla.
        </Alert>
      )}
      {!active?.data && !active?.isError && ScreenSkeleton()}

      {tab === 'summary' && summary.data && (
        <SummaryScreen
          envelope={summary.data}
          screens={screens}
          onOpen={setPickedTab}
          onEditSettings={access.data?.canEditSettings ? openSettings : undefined}
          pace={pace.data}
          pacePeriod={pacePeriod}
          onPacePeriod={setPacePeriod}
          collections={collections.data}
        />
      )}
      {tab === 'decisions' && collections.data && (
        <Box sx={{ mb: 2 }}>
          <CollectionsPanel envelope={collections.data} />
        </Box>
      )}
      {tab === 'decisions' && decisions.data && <DecisionsScreen envelope={decisions.data} />}
      {tab === 'stores' && stores.data && <StoresScreen envelope={stores.data} />}
      {tab === 'costs' && costs.data && (
        <CostsScreen
          envelope={costs.data}
          month={month}
          canLoadInvoices={!!access.data?.canLoadInvoices}
          onLoadInvoice={openInvoice}
        />
      )}
      {tab === 'audience' && audience.data && <AudienceScreen envelope={audience.data} />}
      {tab === 'rcs' && rcs.data && <RcsScreen envelope={rcs.data} />}
      {tab === 'alerts' && alerts.data && (
        <AlertsScreen
          envelope={alerts.data}
          screens={screens}
          onOpen={setPickedTab}
        />
      )}

      {editingSettings && <SettingsDialog onClose={closeSettings} />}
      {pairingApp && <CeoAppDialog onClose={closeApp} />}
      {loadingInvoice && costs.data && (
        <InvoiceDialog
          defaultMonth={costs.data.data.nextInvoiceMissing}
          onClose={closeInvoice}
        />
      )}
    </Box>
  );
}
