'use client';

import { ArrowBackRounded, RefreshRounded, SaveOutlined } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  LinearProgress,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import DealDetail from './deal-detail';
import { OnboardingContext } from './onboarding-context';
import { SalesNavigation } from './sales-header';
import SalesList, { type SalesUi } from './sales-list';
import { useOnboarding } from './use-onboarding';

const tabForStep = (step: number) =>
  step < 1
    ? 'Propuesta'
    : step < 3
      ? 'Contrato'
      : step === 3
        ? 'Instalación'
        : step === 5
          ? 'Audiencia'
          : step === 6
            ? 'Campaña'
            : 'Ficha técnica';
export default function ClientFlowLive() {
  const [ui, setUi] = useState<SalesUi>({
    page: 0,
    query: '',
    area: 'Todos',
    filter: 'Todos',
    view: 'Cotizaciones',
    tab: 'Propuesta',
    from: '',
    to: '',
  });
  const [discard, setDiscard] = useState(false);
  const h = useOnboarding(ui);
  const d = h.record;
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('caseId');
    if (id && /^[a-f\d]{24}$/i.test(id)) void h.open(id);
  }, []);
  async function changeView(view: string) {
    if (await h.open(null))
      setUi({
        ...ui,
        view,
        page: 0,
        query: '',
        area: 'Todos',
        filter: 'Todos',
        tab: 'Propuesta',
        from: '',
        to: '',
      });
  }
  async function open(id: string, tab = 'Propuesta') {
    if (await h.open(id)) setUi({ ...ui, tab });
  }
  async function advance() {
    const next = await h.action('advance');
    if (next) setUi((current) => ({ ...current, tab: tabForStep(next.step) }));
  }
  const context = {
    record: d,
    config: h.config,
    busy: h.busy,
    upload: h.upload,
    downloadDocument: h.downloadDocument,
    downloadFile: h.downloadFile,
    email: h.email,
    syncAudience: h.syncAudience,
    syncCampaign: h.syncCampaign,
    sendSignature: h.sendSignature,
    syncSignature: h.syncSignature,
    linkStore: h.linkStore,
    createStore: h.createStore,
    publishPrices: h.publishPrices,
    generateInvoice: h.generateInvoice,
  };
  return (
    <OnboardingContext.Provider value={context}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <SalesNavigation
          view={ui.view}
          onView={(value) => void changeView(value)}
          notices={h.notices.filter((n) => !n.read).map((n) => `${n.title}: ${n.message}`)}
          onNoticeClick={(index) => {
            const n = h.notices.filter((x) => !x.read)[index];
            if (n) void open(n.caseId);
          }}
        />
        <Container
          maxWidth="xl"
          sx={{ pt: { xs: 2, md: 3 }, pb: 7, px: { xs: 2, md: 4 } }}
        >
          <Stack spacing={1.5}>
            {h.error && (
              <Alert
                severity="error"
                onClose={() => h.setError('')}
                action={
                  h.conflict ? (
                    <Button
                      color="inherit"
                      onClick={() => setDiscard(true)}
                    >
                      Recargar
                    </Button>
                  ) : h.dirty ? (
                    <Button
                      color="inherit"
                      onClick={() => void h.flush()}
                    >
                      Reintentar
                    </Button>
                  ) : undefined
                }
              >
                {h.error}
              </Alert>
            )}
            {h.detailLoading && <LinearProgress />}
            {h.selected ? (
              <>
                <Stack
                  direction="row"
                  alignItems="center"
                  gap={1}
                  flexWrap="wrap"
                >
                  <Button
                    startIcon={<ArrowBackRounded />}
                    disabled={h.busy}
                    onClick={() => void h.open(null)}
                  >
                    Volver a{' '}
                    {ui.view === 'Cotizaciones'
                      ? 'ventas'
                      : ui.view === 'Directorio'
                        ? 'clientes'
                        : ui.view === 'Historial'
                          ? 'actividad'
                          : ui.view === 'Facturas'
                            ? 'facturas'
                            : 'reportes'}
                  </Button>
                  <Chip
                    size="small"
                    label={h.saving ? 'Guardando…' : h.dirty ? 'Cambios pendientes' : 'Guardado'}
                    color={h.dirty ? 'warning' : 'default'}
                  />
                  <Button
                    size="small"
                    startIcon={<SaveOutlined />}
                    disabled={!h.dirty || h.saving || h.busy}
                    onClick={() => void h.flush()}
                  >
                    Guardar
                  </Button>
                  <Button
                    size="small"
                    startIcon={<RefreshRounded />}
                    disabled={h.dirty || h.busy}
                    onClick={() => void h.refresh()}
                  >
                    Actualizar
                  </Button>
                  {h.busy && <CircularProgress size={18} />}
                </Stack>
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  Facturas disponibles como borrador temporal. La integración con QuickBooks y las
                  notificaciones por WhatsApp están pendientes de configuración.
                </Typography>
                {d && (
                  <Box
                    component="fieldset"
                    disabled={h.busy}
                    sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}
                  >
                    <DealDetail
                      deal={d}
                      update={h.update}
                      advance={() => void advance()}
                      error=""
                      setError={h.setError}
                      tab={ui.tab}
                      setTab={(tab) => setUi({ ...ui, tab })}
                      view={ui.view}
                      setView={(view) => setUi({ ...ui, view })}
                      onReturn={(reason) =>
                        void h.action('return', reason).then((next) => {
                          if (next)
                            setUi((current) => ({ ...current, tab: tabForStep(next.step) }));
                        })
                      }
                    />
                  </Box>
                )}
                {!!h.deliveries.length && (
                  <Alert
                    severity={h.deliveries.some((x) => x.state === 'failed') ? 'warning' : 'info'}
                  >
                    Últimos envíos:{' '}
                    {h.deliveries
                      .slice(0, 3)
                      .map(
                        (x) =>
                          `${x.kind === 'email' ? 'Correo' : 'Aviso interno'}: ${
                            {
                              pending: 'pendiente',
                              processing: 'en proceso',
                              sent: 'aceptado por el servicio',
                              failed: 'falló el envío',
                            }[x.state] || x.state
                          }`
                      )
                      .join(' · ')}
                  </Alert>
                )}
              </>
            ) : (
              <SalesList
                ui={ui}
                h={h}
                setUi={setUi}
                open={open}
              />
            )}
          </Stack>
        </Container>
        <Snackbar
          open={Boolean(h.notice)}
          autoHideDuration={6000}
          message={h.notice}
          onClose={() => h.setNotice('')}
        />
        <Dialog
          open={discard}
          onClose={() => setDiscard(false)}
        >
          <DialogTitle>Recargar expediente</DialogTitle>
          <DialogContent>
            Existe una versión más reciente. Al recargar se descartarán tus cambios pendientes de
            guardar.
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDiscard(false)}>Conservar mis cambios</Button>
            <Button
              color="error"
              onClick={() => {
                setDiscard(false);
                void h.discardAndReload();
              }}
            >
              Descartar y recargar
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </OnboardingContext.Provider>
  );
}
