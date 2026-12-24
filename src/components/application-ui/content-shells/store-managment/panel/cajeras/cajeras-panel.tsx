'use client';

import { useState } from 'react';
import { Assessment, EmojiEvents, Sms } from '@mui/icons-material';
import { Box, Stack, Tab, Tabs, Typography } from '@mui/material';
import AudienceWeekSummary from '@/components/application-ui/metrics/AudienceWeekSummary';
import CashiersTable from '@/components/application-ui/tables/cashiers/cashiers-table';
import { currentWeekRange, type YmdRange } from '@/utils/ymd-range';
import { DateRangeControl } from './DateRangeControl';
import SmsAuditPanel from './SmsAuditPanel';

interface CajerasPanelProps {
  storeId: string;
  storeName?: string;
  customerCount?: number;
}

type CajerasTab = 'audience' | 'ranking' | 'sms';

/** No hay registros de cajeras anteriores a esta fecha. */
const FIRST_DAY_WITH_DATA = '2025-11-03';

/** Sección «Cajeras»: un solo rango de fechas para las tres pestañas. */
export default function CajerasPanel({ storeId, storeName, customerCount }: CajerasPanelProps) {
  const [range, setRange] = useState<YmdRange>(currentWeekRange);
  const [tab, setTab] = useState<CajerasTab>('audience');

  return (
    <Box p={3}>
      <Stack direction="row"
alignItems="center"
justifyContent="space-between"
flexWrap="wrap"
gap={1.5}
mb={2}>
        <Box>
          <Typography variant="h5"
fontWeight={800}>
            Cajeras {storeName ? `· ${storeName}` : ''}
          </Typography>
          <Typography variant="body2"
color="text.secondary">
            El rango de fechas aplica a las tres pestañas.
          </Typography>
        </Box>
        <DateRangeControl value={range}
onChange={setRange}
minDate={FIRST_DAY_WITH_DATA} />
      </Stack>

      <Tabs
        value={tab}
        onChange={(_, next: CajerasTab) => setTab(next)}
        variant="scrollable"
        sx={{ mb: 3, borderBottom: '1px solid', borderColor: 'divider' }}
      >
        <Tab value="audience"
icon={<Assessment sx={{ fontSize: 18 }} />}
iconPosition="start"
label="Crecimiento de audiencia" />
        <Tab value="ranking"
icon={<EmojiEvents sx={{ fontSize: 18 }} />}
iconPosition="start"
label="Ranking de cajeras" />
        <Tab value="sms"
icon={<Sms sx={{ fontSize: 18 }} />}
iconPosition="start"
label="Auditoría SMS" />
      </Tabs>

      {tab === 'audience' && (
        <AudienceWeekSummary
          storeId={storeId}
          startDate={range.start}
          endDate={range.end}
          customerCount={customerCount}
        />
      )}

      {/* La key reinicia página y búsqueda al cambiar de rango. */}
      {tab === 'ranking' && (
        <CashiersTable
          key={`${range.start}_${range.end}`}
          storeId={storeId}
          startDate={range.start}
          endDate={range.end}
        />
      )}

      {tab === 'sms' && (
        <SmsAuditPanel storeId={storeId}
storeName={storeName}
startDate={range.start}
endDate={range.end} />
      )}
    </Box>
  );
}
