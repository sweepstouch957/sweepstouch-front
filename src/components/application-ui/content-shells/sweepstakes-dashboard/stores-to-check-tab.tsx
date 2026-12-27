'use client';

import {
  PanelCard,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import {
  CardHead,
  rowActionSx,
  useShowMore,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { num } from '@/components/application-ui/content-shells/store-managment/panel/sweepstakes/constants';
import {
  DataList,
  LoadError,
  MoreButton,
  type Column,
} from '@/components/application-ui/content-shells/sweepstake-stats/data-list';
import type { ActiveStoreStatusRow } from '@/services/sweepstakes.service';
import { Button } from '@mui/material';
import Link from 'next/link';
import { lastActivityText, storeProblem } from './constants';

const COLUMNS: Column<ActiveStoreStatusRow>[] = [
  { label: 'Tienda', render: (s) => s.storeName },
  {
    label: 'Qué pasa',
    render: (s) => {
      const { label, tone } = storeProblem(s.status);
      return (
        <StatusPill
          label={label}
          tone={tone}
        />
      );
    },
  },
  { label: 'Último registro', render: (s) => lastActivityText(s.hoursSinceLastActivity) },
  { label: 'Registros de hoy', numeric: true, render: (s) => num(s.todayContacts) },
  {
    label: 'Acciones',
    render: (s) => (
      <Button
        component={Link}
        href={`/admin/management/stores/edit/${s.storeId}?tag=sweepstakes`}
        aria-label={`Ver la tienda ${s.storeName}`}
        sx={{ ...rowActionSx, ml: -1 }}
      >
        Ver tienda
      </Button>
    ),
  },
];

type Props = {
  stores: ActiveStoreStatusRow[];
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
};

/** Tiendas activas que dejaron de registrar o registran menos que siempre. */
export function StoresToCheckTab({ stores, loading, failed, onRetry }: Props) {
  const { visible, hidden, showMore } = useShowMore(stores);

  if (failed) {
    return (
      <LoadError
        what="las tiendas"
        onRetry={onRetry}
      />
    );
  }

  return (
    <PanelCard aria-label="Tiendas por revisar">
      <CardHead
        title="Tiendas por revisar"
        hint="Llama a la tienda: puede que la tablet esté apagada o que no estén invitando a los clientes."
      />
      <DataList
        rows={visible}
        rowKey={(s) => s.storeId}
        columns={COLUMNS}
        loading={loading}
        empty={{
          title: 'Todas las tiendas van bien',
          hint: 'Si alguna deja de registrar clientes, aparecerá aquí.',
        }}
      />
      <MoreButton
        hidden={hidden}
        onClick={showMore}
      />
    </PanelCard>
  );
}
