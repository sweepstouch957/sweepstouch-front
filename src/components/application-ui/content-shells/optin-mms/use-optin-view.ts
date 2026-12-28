import type { SortField } from '@/hooks/optin/useOptinMmsReport';
import { useCallback, useState } from 'react';
import {
  DEFAULT_SORT,
  presetRange,
  toggleSort,
  type MonthPreset,
  type Period,
  type Sort,
} from './constants';

/**
 * Lo que la persona eligió en pantalla: el período, la búsqueda, qué tiendas ver y
 * el orden. No pide nada al servidor; de eso se encarga `useOptinMmsReport`.
 */
export function useOptinView() {
  const [period, setPeriod] = useState<Period>(() => ({
    preset: 'current',
    ...presetRange('current'),
  }));
  const [search, setSearch] = useState('');
  const [onlyWithData, setOnlyWithData] = useState(true);
  const [sort, setSort] = useState<Sort>(DEFAULT_SORT);

  const applyPreset = useCallback(
    (preset: MonthPreset) => setPeriod({ preset, ...presetRange(preset) }),
    []
  );
  const pickStart = useCallback(
    (start: Date) => setPeriod((current) => ({ ...current, preset: 'custom', start })),
    []
  );
  const pickEnd = useCallback(
    (end: Date) => setPeriod((current) => ({ ...current, preset: 'custom', end })),
    []
  );
  const toggleSortBy = useCallback(
    (field: SortField) => setSort((current) => toggleSort(current, field)),
    []
  );

  return {
    period,
    applyPreset,
    pickStart,
    pickEnd,
    search,
    setSearch,
    onlyWithData,
    setOnlyWithData,
    sort,
    setSort,
    toggleSortBy,
  };
}
