'use client';

import AddRounded from '@mui/icons-material/AddRounded';
import { Box, Button, Stack } from '@mui/material';
import { useState } from 'react';
import { CreateCashierDialog } from '@/components/application-ui/tables/cashiers/CreateCashierDialog';
import { kitButton, Segmented } from '../../panel-kit';
import { SectionActions } from '../../SectionFrame';
import { CajerasKpis } from './CajerasKpis';
import { GrowthCard } from './GrowthCard';
import { usePeriod } from './period';
import { PeriodBar } from './PeriodBar';
import { RankingCard } from './RankingCard';
import SmsAuditPanel from './SmsAuditPanel';

interface CajerasPanelProps {
  storeId: string;
  storeName?: string;
  customerCount?: number;
}

type CajerasTab = 'equipo' | 'crece' | 'calidad';

const TABS = [
  { value: 'equipo', label: 'Equipo' },
  { value: 'crece', label: 'Crecimiento' },
  { value: 'calidad', label: 'Calidad de los números' },
] as const;

/** Sección «Cajeras»: un solo período para los números de arriba y las tres pestañas. */
export default function CajerasPanel({ storeId, storeName, customerCount }: CajerasPanelProps) {
  const period = usePeriod();
  const [tab, setTab] = useState<CajerasTab>('equipo');
  const [createOpen, setCreateOpen] = useState(false);
  const { start, end } = period.range;

  return (
    <Stack gap={2}>
      <SectionActions>
        <Button
          sx={kitButton.primary}
          startIcon={<AddRounded sx={{ fontSize: 18 }} />}
          onClick={() => setCreateOpen(true)}
          disabled={!storeId}
        >
          Nueva cajera
        </Button>
      </SectionActions>

      <PeriodBar {...period} />

      <CajerasKpis
        storeId={storeId}
        startDate={start}
        endDate={end}
      />

      <Box>
        <Segmented<CajerasTab>
          value={tab}
          onChange={setTab}
          options={TABS}
          ariaLabel="Vista de cajeras"
        />
      </Box>

      {/* La key reinicia página y búsqueda al cambiar de período. */}
      {tab === 'equipo' && (
        <RankingCard
          key={`${start}_${end}`}
          storeId={storeId}
          startDate={start}
          endDate={end}
        />
      )}

      {tab === 'crece' && (
        <GrowthCard
          storeId={storeId}
          startDate={start}
          endDate={end}
          customerCount={customerCount}
        />
      )}

      {tab === 'calidad' && (
        <SmsAuditPanel
          storeId={storeId}
          storeName={storeName}
          startDate={start}
          endDate={end}
        />
      )}

      {/* Se monta sólo mientras está abierto: cancelar descarta lo escrito. */}
      {createOpen && storeId && (
        <CreateCashierDialog
          storeId={storeId}
          onCreated={() => setTab('equipo')}
          onClose={() => setCreateOpen(false)}
        />
      )}
    </Stack>
  );
}
