'use client';

/**
 * Pantalla 6 — Alertas activas con la regla que las disparó. "Marcar como vista" se guarda en
 * este navegador (el tablero es de sólo lectura: no escribe en la plataforma). Presentacional.
 */
import type { CeoAlert, CeoEnvelope, CeoScreen } from '@/services/ceo.service';
import { Button, Stack, Typography } from '@mui/material';
import { memo, useCallback, useState } from 'react';
import { Panel } from './ceo-ui';
import { monthLong } from './constants';
import { AlertItem } from './summary-screen';

const STORAGE_KEY = 'ceo-alerts-seen';
const NO_SCREENS: CeoScreen[] = []; // referencia estable (el componente va con memo)
const idOf = (month: string, a: CeoAlert) => `${month}|${a.code}|${a.text}`;

function readSeen(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function AlertsScreen({
  envelope,
  screens = NO_SCREENS,
  onOpen,
}: {
  envelope: CeoEnvelope<{ month: string; alerts: CeoAlert[] }>;
  screens?: CeoScreen[];
  onOpen?: (screen: CeoScreen) => void;
}) {
  const detail = (a: CeoAlert) =>
    onOpen && a.screen && a.screen !== 'alerts' && screens.includes(a.screen) ? (
      <Button
        color="inherit"
        size="small"
        onClick={() => onOpen(a.screen as CeoScreen)}
      >
        Ver detalle
      </Button>
    ) : null;
  const { data, asOf, source } = envelope;
  const { month, alerts } = data;
  const [seen, setSeen] = useState<string[]>(readSeen);

  const toggle = useCallback((id: string) => {
    setSeen((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-300);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const pending = alerts.filter((a) => !seen.includes(idOf(month, a)));
  const done = alerts.filter((a) => seen.includes(idOf(month, a)));

  return (
    <Panel
      title={`Alertas · ${monthLong(month)}`}
      subtitle={`${pending.length} sin ver · ${done.length} vistas`}
      source={source}
      asOf={asOf}
    >
      <Stack gap={1}>
        {alerts.length === 0 && (
          <Typography sx={{ fontSize: 13, color: 'text.secondary', py: 3 }}>
            Sin alertas este mes.
          </Typography>
        )}
        {pending.map((a) => (
          <AlertItem
            key={idOf(month, a)}
            alert={a}
            action={
              <Stack
                direction="row"
                gap={0.5}
              >
                {detail(a)}
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => toggle(idOf(month, a))}
                >
                  Marcar como vista
                </Button>
              </Stack>
            }
          />
        ))}
        {done.length > 0 && (
          <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 1 }}>Vistas</Typography>
        )}
        {done.map((a) => (
          <Stack
            key={idOf(month, a)}
            sx={{ opacity: 0.6 }}
          >
            <AlertItem
              alert={a}
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => toggle(idOf(month, a))}
                >
                  Deshacer
                </Button>
              }
            />
          </Stack>
        ))}
      </Stack>
    </Panel>
  );
}

export default memo(AlertsScreen);
