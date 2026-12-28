'use client';

import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { Box, Button, LinearProgress, Stack } from '@mui/material';
import Link from 'next/link';
import type { ReactNode } from 'react';
import ExportButton from '../../buttons/export-button';
import { kitButton, PageHeader } from '../../content-shells/store-managment/panel-kit';
import { CampaignKpis } from './CampaignKpis';
import { CampaignsError, CampaignsLoading } from './CampaignsListStates';
import NetworkCampaignsList from './NetworkCampaignsList';
import Results from './results';
import { EMPTY_STATS, useCampaignsList } from './use-campaigns-list';
import { useStoreMonthNumbers } from './use-store-campaign-numbers';

interface CampaignsGridProps {
  /** Con tienda: el listado del panel de esa tienda. Sin tienda: el listado general. */
  storeId?: string;
  forceCards?: boolean;
  /** Panel de una tienda: la campaña que se puede repetir (la última) y cómo repetirla. */
  duplicableId?: string;
  onDuplicate?: () => void;
}

/** Cabecera del listado general: para qué es la página y sus tres acciones. */
function NetworkHeader() {
  return (
    <PageHeader
      eyebrow="Campañas"
      title="Todas las campañas"
      description={
        // En el teléfono sobra: empuja la lista hacia abajo.
        <Box
          component="span"
          sx={{ display: { xs: 'none', sm: 'inline' } }}
        >
          Los mensajes que se mandan a los clientes de todas las tiendas: qué está por salir, qué ya
          se envió, a cuántos llegó y cuánto costó.
        </Box>
      }
      actions={
        <Box
          sx={{
            display: { xs: 'grid', sm: 'flex' },
            gridTemplateColumns: '1fr 1fr',
            flexWrap: 'wrap',
            gap: 1,
            width: { xs: '100%', sm: 'auto' },
          }}
        >
          <ExportButton
            eventName="campaigns:export"
            emitOnly
            variant="outlined"
            sx={kitButton.outline}
          >
            Descargar en Excel
          </ExportButton>
          {/* Enviar prueba es una acción sobre campañas, no una sección del menú: va donde se usa. */}
          <Button
            component={Link}
            href="/admin/management/campaings/send-test"
            sx={kitButton.outline}
          >
            Enviar prueba
          </Button>
          <Button
            component={Link}
            href="/admin/management/campaings/create"
            startIcon={<AddRoundedIcon />}
            // Teléfono: arriba y a todo el ancho, es lo que más se usa.
            sx={{
              ...kitButton.primary,
              order: { xs: -1, sm: 0 },
              gridColumn: '1 / -1',
              minHeight: { xs: 46, sm: 40 },
            }}
          >
            Nueva campaña
          </Button>
        </Box>
      }
    />
  );
}

/** Listado de campañas (de todas las tiendas o de una): resumen de mensajes y resultados. */
function CampaignsGrid({
  storeId,
  forceCards = false,
  duplicableId,
  onDuplicate,
}: CampaignsGridProps) {
  const list = useCampaignsList(storeId);
  // Sólo en una tienda: los cuatro números del mes.
  const month = useStoreMonthNumbers(storeId);

  let content: ReactNode;
  if (list.isPending) {
    content = <CampaignsLoading />;
  } else if (list.error) {
    content = <CampaignsError onRetry={() => void list.refetch()} />;
  } else {
    content = (
      <>
        <Box sx={{ position: 'relative' }}>
          {/* Flota sobre el resumen: al aparecer no empuja la página hacia abajo. */}
          {list.refreshing && (
            <LinearProgress
              aria-label="Actualizando las campañas"
              sx={{ position: 'absolute', top: -8, left: 0, right: 0, borderRadius: 1, height: 2, opacity: 0.5 }}
            />
          )}
          <CampaignKpis
            stats={list.stats}
            loading={list.statsLoading}
            scope={storeId ? 'store' : 'network'}
            month={
              storeId
                ? { sent: month.sent ?? EMPTY_STATS, scheduled: month.scheduled, loading: month.loading }
                : undefined
            }
          />
        </Box>

        {storeId ? (
          <Results
            campaigns={list.campaigns}
            filters={list.filters}
            setFilters={list.setFilters}
            total={list.total}
            storeId={storeId}
            isLoading={list.isFetching}
            forceCards={forceCards}
            counts={list.counts}
            duplicableId={duplicableId}
            onDuplicate={onDuplicate}
          />
        ) : (
          <NetworkCampaignsList
            campaigns={list.campaigns}
            filters={list.filters}
            setFilters={list.setFilters}
            total={list.total}
            isLoading={list.isStale}
            forceCards={forceCards}
          />
        )}
      </>
    );
  }

  // En el panel de una tienda la cabecera (título, Exportar, Nueva campaña) la pone el
  // marco de la sección: acá sólo va en el listado general.
  if (storeId) return <>{content}</>;

  return (
    <Stack gap={2}>
      <NetworkHeader />
      {content}
    </Stack>
  );
}

export default CampaignsGrid;
