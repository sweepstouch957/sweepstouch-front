'use client';

import { ArrowBackRounded, ArrowForwardRounded } from '@mui/icons-material';
import { Alert, alpha, Box, Button, Stack, Tab, Tabs, Typography } from '@mui/material';
import { useState } from 'react';
import { PanelCard, SectionHeader, StatusPill } from '../store-managment/panel-kit';
import AudienceEditor from './audience-editor';
import CampaignEditor from './campaign-editor';
import ContractEditor from './contract-editor';
import { QuoteEditor } from './deal-editor';
import DocumentPreview from './document-preview';
import HistoryEditor from './history-editor';
import InstallationEditor from './installation-editor';
import InvoiceDraftEditor from './invoice-draft-editor';
import LinkedStore from './linked-store';
import { Deal, missing, status, STEPS, TABS } from './model';
import ReturnDialog from './return-dialog';
import TechnicalEditor from './technical-editor';

const ACTIONS = [
  'Registrar propuesta entregada',
  'Enviar a firma',
  'Validar contrato firmado',
  'Pasar a audiencia',
  'Pasar a audiencia',
  'Pasar a campaña',
  'Cerrar nueva cuenta',
];
export default function DealDetail({
  deal: d,
  update,
  advance,
  error,
  setError,
  tab,
  setTab,
  view,
  setView,
  onReturn,
}: {
  deal: Deal;
  update: (patch: Partial<Deal>) => void;
  advance: () => void;
  error: string;
  setError: (value: string) => void;
  tab: string;
  setTab: (value: string) => void;
  view: string;
  setView: (value: string) => void;
  onReturn?: (reason: string) => void;
}) {
  const [returnOpen, setReturnOpen] = useState(false);
  const stepLabels = [
    d.step > 0 ? 'Aceptado' : d.sent ? 'Propuesta enviada' : 'En proceso',
    d.step > 1 ? 'Aceptado' : d.step === 1 ? 'En revisión' : 'Pendiente',
    d.signedFile ? 'Firmado' : d.step === 2 ? 'En firma' : 'Pendiente',
    d.installed ? 'Confirmada' : d.step >= 3 ? d.installation.status : 'Pendiente',
    'Pendiente de configuración',
    d.step >= 6
      ? d.earlyStart
        ? 'Inicio anticipado'
        : 'Meta alcanzada'
      : d.audience.length
        ? `${d.audience.at(-1)?.count || 0} de ${d.target} contactos`
        : 'Pendiente',
    d.started ? 'En marcha' : d.step >= 6 ? 'Por iniciar' : 'Pendiente',
  ];
  return (
    <Stack
      spacing={1.5}
      sx={{ minWidth: 0 }}
    >
      <PanelCard>
        <SectionHeader
          title={d.name || 'Nueva cotización'}
          hint={d.number}
          action={
            <StatusPill
              label={d.step === 7 ? 'Gestión continua' : status(d)}
              tone={d.step >= 3 ? 'success' : 'info'}
            />
          }
        />
        <Box
          sx={{
            p: 2,
            display: 'grid',
            gridTemplateColumns: {
              xs: 'repeat(2, minmax(0, 1fr))',
              sm: 'repeat(4, minmax(0, 1fr))',
              lg: 'repeat(7, minmax(0, 1fr))',
            },
            gap: 0.8,
          }}
        >
          {STEPS.map((step, index) => (
            <Box
              key={step}
              sx={{
                px: 1.2,
                py: 1,
                border: index === d.step ? 2 : 1,
                borderColor: index === d.step ? 'primary.main' : 'divider',
                borderRadius: 1.5,
                bgcolor: (theme) =>
                  index < d.step ? alpha(theme.palette.primary.main, 0.06) : 'transparent',
              }}
            >
              <Typography
                variant="subtitle2"
                fontWeight={600}
              >
                {index + 1}. {step}
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
              >
                {stepLabels[index]}
              </Typography>
            </Box>
          ))}
        </Box>
        <Stack
          spacing={1.5}
          sx={{ mx: 2, mb: 1.2, p: 1.2, bgcolor: 'background.default', borderRadius: 1.5 }}
        >
          {error && (
            <Alert
              severity="warning"
              onClose={() => setError('')}
            >
              {error}
            </Alert>
          )}
          <Stack
            direction="row"
            gap={1}
            flexWrap="wrap"
            justifyContent="space-between"
            alignItems="center"
          >
            <Stack
              spacing={0.5}
              sx={{ flex: '1 1 220px' }}
            >
              <Typography
                variant="subtitle2"
                fontWeight={700}
              >
                {d.step === 0 && !d.sent
                  ? 'Cotización en borrador'
                  : d.step === 0
                    ? 'Propuesta enviada al cliente'
                    : STEPS[d.step] || 'Gestión continua'}
              </Typography>
              <Typography variant="body2">
                {d.step === 7
                  ? 'Cuenta lista para gestión continua.'
                  : d.sent && d.step === 0
                    ? 'Propuesta entregada. Registra la aceptación del cliente para continuar.'
                    : d.step === 0
                      ? 'Cotización en borrador. Cuando esté lista, márcala como propuesta enviada al cliente.'
                      : `Área actual: ${STEPS[d.step]}.`}
              </Typography>
              {d.step === 0 && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  <Box
                    component="span"
                    sx={{ color: 'primary.main', fontWeight: 700 }}
                  >
                    {missing(d).length ? 'Para avanzar falta: ' : 'Requisitos mínimos completos. '}
                  </Box>
                  {missing(d).join(' ')}
                </Typography>
              )}
            </Stack>
            <Stack
              direction="row"
              gap={1}
            >
              {d.step > 0 && d.step < 7 && (
                <Button
                  size="small"
                  startIcon={<ArrowBackRounded />}
                  onClick={() => setReturnOpen(true)}
                >
                  Devolver
                </Button>
              )}
              {d.step < 7 && (
                <Button
                  variant="contained"
                  size="small"
                  endIcon={<ArrowForwardRounded />}
                  onClick={advance}
                >
                  {d.step === 0 && d.sent ? 'Cliente aceptó → Contrato' : ACTIONS[d.step]}
                </Button>
              )}
            </Stack>
          </Stack>
        </Stack>
        <Tabs
          value={tab}
          variant="scrollable"
          scrollButtons="auto"
          aria-label="Detalle del expediente"
          sx={{
            px: 2,
            pb: 1.2,
            '& .MuiTabs-indicator': { display: 'none' },
            '& .MuiTabs-flexContainer': { gap: 0.6, justifyContent: 'flex-start' },
            '& .MuiTab-root': {
              minHeight: 40,
              border: 1,
              borderColor: 'divider',
              borderRadius: 5,
              px: 1.5,
            },
            '& .MuiTab-root.Mui-selected': {
              bgcolor: (theme) => alpha(theme.palette.text.primary, 0.14),
              color: 'text.primary',
            },
          }}
          onChange={(_, value) => {
            setTab(value);
          }}
        >
          {/* Navegación libre temporal para pruebas; las etapas se validan en el backend. */}
          {TABS.map((t) => (
            <Tab
              key={t}
              label={t}
              value={t}
            />
          ))}
        </Tabs>
      </PanelCard>
      <ReturnDialog
        open={returnOpen}
        onClose={() => setReturnOpen(false)}
        onSubmit={(reason) => onReturn?.(reason)}
      />
      {tab === 'Ficha técnica' && <LinkedStore />}
      {tab === 'Historial' ? (
        <HistoryEditor
          key={d.id}
          deal={d}
          update={update}
        />
      ) : (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
            '& > *': { width: '100%', minWidth: 0 },
          }}
        >
          {tab === 'Propuesta' ? (
            <QuoteEditor
              deal={d}
              update={update}
              locked={d.step > 1}
            />
          ) : tab === 'Contrato' ? (
            <ContractEditor
              deal={d}
              update={update}
            />
          ) : tab === 'Instalación' ? (
            <InstallationEditor
              deal={d}
              update={update}
            />
          ) : tab === 'Factura' ? (
            <InvoiceDraftEditor
              key={d.id}
              deal={d}
            />
          ) : tab === 'Audiencia' ? (
            <AudienceEditor
              key={d.id}
              deal={d}
              update={update}
            />
          ) : tab === 'Campaña' ? (
            <CampaignEditor
              deal={d}
              update={update}
            />
          ) : (
            <TechnicalEditor
              deal={d}
              update={update}
            />
          )}
          {['Propuesta', 'Contrato', 'Ficha técnica'].includes(tab) && (
            <>
              <DocumentPreview
                deal={d}
                kind={tab}
              />
            </>
          )}
        </Box>
      )}
    </Stack>
  );
}
