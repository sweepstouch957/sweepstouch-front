'use client';

import {
  FilterPill,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { AnalyticsFilters } from '@/services/analytics.service';
import { Box } from '@mui/material';
import { useState } from 'react';
import { PickStoreBlock } from './monitor-ui';
import StoreCompare from './store-compare';
import StoreConsole from './store-console';
import StoreLinks from './store-links';
import StoreNumbers from './store-numbers';
import type { MonitorStore } from './use-analytics';

const VIEWS = [
  { value: 'numbers', label: 'Ventas y avisos' },
  { value: 'console', label: 'Panel del dueño' },
  { value: 'links', label: 'Enlaces' },
  { value: 'compare', label: 'Comparar' },
] as const;

type View = (typeof VIEWS)[number]['value'];

/** Todo lo de UNA tienda: sus ventas en línea, su panel en vivo, sus enlaces y la comparación. */
export default function StoreTab({
  store,
  dates,
}: {
  store: MonitorStore;
  dates: AnalyticsFilters;
}) {
  const [view, setView] = useState<View>('numbers');

  if (!store) {
    return (
      <PanelCard aria-label="Tienda">
        <PickStoreBlock what="sus ventas, su panel y sus enlaces" />
      </PanelCard>
    );
  }

  return (
    <>
      <Box
        role="group"
        aria-label={`Qué ver de ${store.name}`}
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}
      >
        {VIEWS.map((option) => (
          <FilterPill
            key={option.value}
            label={option.label}
            active={option.value === view}
            onClick={() => setView(option.value)}
          />
        ))}
      </Box>

      {view === 'numbers' && (
        <StoreNumbers
          store={store}
          dates={dates}
        />
      )}
      {view === 'console' && <StoreConsole store={store} />}
      {view === 'links' && (
        // Al cambiar de tienda se descarta el enlace que se estaba viendo.
        <StoreLinks
          key={store._id}
          store={store}
        />
      )}
      {view === 'compare' && <StoreCompare store={store} />}
    </>
  );
}
