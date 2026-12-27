'use client';

import {
  FilterPill,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { CardHead } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { Box } from '@mui/material';
import { useState } from 'react';
import { ActiveStores } from './active-stores';
import { EnrolledStores } from './enrolled-stores';
import type { StoreMetric } from './store-metrics';

type View = 'active' | 'enrolled';

const VIEWS: { value: View; label: string; hint: string }[] = [
  {
    value: 'active',
    label: 'Con participantes',
    hint: 'Tiendas que registraron gente, con los filtros de arriba.',
  },
  {
    value: 'enrolled',
    label: 'Todas las del sorteo',
    hint: 'También las que aún no registran a nadie. Cuenta el sorteo completo: los filtros de arriba no la cambian.',
  },
];

/** Las tiendas del sorteo: las que ya registran gente, o todas las inscritas. */
export function StoresTab({
  sweepstakeId,
  stores,
  loading,
}: {
  sweepstakeId: string;
  stores: StoreMetric[];
  loading: boolean;
}) {
  const [view, setView] = useState<View>('active');

  return (
    <PanelCard aria-label="Tiendas del sorteo">
      <CardHead
        title="Tiendas"
        hint={VIEWS.find((v) => v.value === view)?.hint}
        action={
          <Box
            role="group"
            aria-label="Qué tiendas mostrar"
            sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}
          >
            {VIEWS.map((v) => (
              <FilterPill
                key={v.value}
                label={v.label}
                active={view === v.value}
                onClick={() => setView(v.value)}
              />
            ))}
          </Box>
        }
      />
      {view === 'active' ? (
        <ActiveStores
          stores={stores}
          loading={loading}
        />
      ) : (
        <EnrolledStores sweepstakeId={sweepstakeId} />
      )}
    </PanelCard>
  );
}
