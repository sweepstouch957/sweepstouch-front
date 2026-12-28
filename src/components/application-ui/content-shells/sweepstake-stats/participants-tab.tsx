'use client';

import {
  PanelCard,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { CardHead } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { whenLabel } from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/constants';
import type { RangePickerValue } from '@/components/base/range-picker-field';
import { formatPhone } from '@/components/lists-analytics/people';
import { sweepstakesClient, type ExportedParticipant } from '@/services/sweepstakes.service';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { methodText, plural, ROLE_TEXT } from './constants';
import { DataList, LoadError, type Column } from './data-list';
import { ListPages } from './list-pages';

const COLUMNS: Column<ExportedParticipant>[] = [
  { label: 'Teléfono', render: (r) => formatPhone(r.phone) || '—' },
  { label: 'Cuándo se registró', render: (r) => whenLabel(r.registeredAt) },
  { label: 'Cómo se registró', render: (r) => methodText(r.method) },
  {
    label: 'Cliente',
    render: (r) => (
      <StatusPill
        label={r.isNewUser ? 'Cliente nuevo' : 'Ya era cliente'}
        tone={r.isNewUser ? 'success' : 'neutral'}
      />
    ),
  },
  { label: 'Cupón', render: (r) => r.coupon ?? 'Sin cupón' },
];

const ROLE_COLUMN: Column<ExportedParticipant> = {
  label: 'Quién es',
  render: (r) => (r.nsaRole ? ROLE_TEXT[r.nsaRole] : 'No respondió'),
};

/**
 * La lista de participantes: las mismas filas que se descargan, así nunca difieren.
 * ponytail: trae todo el rango y pagina en el navegador; si un sorteo llega a decenas
 * de miles, toca paginar en el servidor.
 */
export function ParticipantsTab({
  sweepstakeId,
  range: { startYmd, endYmd },
  methodFiltered,
}: {
  sweepstakeId: string;
  range: RangePickerValue;
  /** Hay una forma de registro elegida, que esta lista no sabe filtrar. */
  methodFiltered: boolean;
}) {
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(10);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['sweepstake-participant-records', sweepstakeId, startYmd, endYmd],
    queryFn: () =>
      sweepstakesClient.exportParticipants({ sweepstakeId, startDate: startYmd, endDate: endYmd }),
    enabled: Boolean(sweepstakeId),
  });

  if (isError && !data) {
    return (
      <LoadError
        what="los participantes"
        onRetry={refetch}
      />
    );
  }

  const rows = data?.rows ?? [];
  const count = isLoading
    ? 'Cargando la lista…'
    : `${plural(rows.length, 'participante', 'participantes')} en las fechas elegidas.`;

  return (
    <PanelCard aria-label="Participantes del sorteo">
      <CardHead
        title="Participantes"
        hint={
          methodFiltered
            ? `${count} Esta lista y la descarga sólo cambian con las fechas, no con «Cómo se registraron».`
            : count
        }
      />
      <DataList
        rows={rows.slice(page * limit, page * limit + limit)}
        rowKey={(r) => `${r.phone}-${r.registeredAt}`}
        columns={data?.isNsa ? [...COLUMNS, ROLE_COLUMN] : COLUMNS}
        loading={isLoading}
        empty={{
          title: 'Nadie se registró en estas fechas',
          hint: 'Elige «Todas las fechas» para ver el sorteo completo.',
        }}
      />
      <ListPages
        count={rows.length}
        page={page}
        limit={limit}
        sizes={[10, 25, 50, 100]}
        onPage={setPage}
        onLimit={setLimit}
      />
    </PanelCard>
  );
}
