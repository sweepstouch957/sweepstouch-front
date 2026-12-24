'use client';

import { contactLinks } from '@/services/rcs-matrix.service';
import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react';
import type { PersonRow } from './matrix-model';

/**
 * La lista se puede trabajar sin mouse: J y K para moverse, E para marcar como
 * atendida y W para abrir el WhatsApp de la persona.
 */
export function useQueueKeyboard({
  rows,
  selectedKey,
  onSelect,
  onAttend,
  listRef,
}: {
  /** Personas a la vista, en el orden en que se pintan. */
  rows: PersonRow[];
  selectedKey: string;
  onSelect: (p: PersonRow) => void;
  onAttend: (keys: string[]) => void;
  listRef: RefObject<HTMLElement | null>;
}) {
  const cursor = useMemo(() => rows.findIndex((p) => p.key === selectedKey), [rows, selectedKey]);

  const move = useCallback(
    (delta: number) => {
      if (!rows.length) return;
      const next = Math.min(rows.length - 1, Math.max(0, (cursor < 0 ? -1 : cursor) + delta));
      onSelect(rows[next]);
      listRef.current
        ?.querySelector(`[data-person="${CSS.escape(rows[next].key)}"]`)
        ?.scrollIntoView({ block: 'nearest' });
    },
    [cursor, rows, onSelect, listRef]
  );

  // Las teclas leen el estado por ref: así el listener se registra UNA vez y no
  // se vuelve a suscribir con cada movimiento.
  const stateRef = useRef({ rows, cursor, move, onAttend });
  stateRef.current = { rows, cursor, move, onAttend };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      // No robar teclas mientras se escribe en un campo.
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
      const state = stateRef.current;
      const current = state.rows[state.cursor];
      if (e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        state.move(1);
      } else if (e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        state.move(-1);
      } else if ((e.key === 'e' || e.key === 'E') && current) {
        e.preventDefault();
        state.onAttend([current.key]);
      } else if ((e.key === 'w' || e.key === 'W') && current?.phone) {
        e.preventDefault();
        window.open(contactLinks(current.phone)!.whatsapp, '_blank', 'noopener');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
