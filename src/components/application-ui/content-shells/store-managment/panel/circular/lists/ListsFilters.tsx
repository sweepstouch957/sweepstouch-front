'use client';

import { Segmented } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { ShoppingListSummary } from '@/services/shopping-lists.service';
import { useMemo } from 'react';
import { LIST_FILTERS, type ListsFilter } from './constants';

/** Todas · Por validar · Validadas · Vencidas, cada una con su cifra. */
export default function ListsFilters({
  value,
  summary,
  onChange,
}: {
  value: ListsFilter;
  summary?: ShoppingListSummary;
  onChange: (v: ListsFilter) => void;
}) {
  const options = useMemo(
    () =>
      LIST_FILTERS.map((f) => ({
        value: f.value,
        label: summary ? `${f.label} · ${f.count(summary)}` : f.label,
      })),
    [summary]
  );
  return (
    <Segmented<ListsFilter>
      ariaLabel="Qué listas ver"
      value={value}
      onChange={onChange}
      options={options}
    />
  );
}
