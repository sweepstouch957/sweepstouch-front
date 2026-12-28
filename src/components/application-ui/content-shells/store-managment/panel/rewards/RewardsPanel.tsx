'use client';

import { Box, Stack, Typography } from '@mui/material';
import { useCallback, useState } from 'react';
import { Segmented } from '../../panel-kit';
import ReferralRewardsPanel from '../referral-rewards/ReferralRewardsPanel';
import WelcomeCouponsPanel from '../welcome-coupons/WelcomeCouponsPanel';

export type RewardsTab = 'coupon' | 'referral';

const TABS: ReadonlyArray<{ value: RewardsTab; label: string }> = [
  { value: 'coupon', label: 'Cupón de bienvenida' },
  { value: 'referral', label: 'Premio por referidos' },
];

const PANELS = { coupon: WelcomeCouponsPanel, referral: ReferralRewardsPanel } as const;

interface Props {
  storeId: string;
  initialTab?: RewardsTab;
}

/**
 * "Cupones y referidos": los dos premios automáticos de la tienda, uno por pestaña.
 *
 * Sólo se monta la pestaña abierta. La excepción es una pestaña con cambios sin
 * guardar: se queda montada (oculta) para que lo escrito siga ahí al volver, y
 * arriba se avisa que quedó algo pendiente.
 */
export default function RewardsPanel({ storeId, initialTab = 'coupon' }: Props) {
  const [tab, setTab] = useState<RewardsTab>(initialTab);
  const [dirty, setDirty] = useState<Record<RewardsTab, boolean>>({
    coupon: false,
    referral: false,
  });

  // Si quien lo monta pide otra pestaña (otro link del menú), se abre esa.
  const [requested, setRequested] = useState(initialTab);
  if (requested !== initialTab) {
    setRequested(initialTab);
    setTab(initialTab);
  }

  const markDirty = useCallback(
    (which: RewardsTab, on: boolean) =>
      setDirty((prev) => (prev[which] === on ? prev : { ...prev, [which]: on })),
    []
  );
  const onCouponDirty = useCallback((on: boolean) => markDirty('coupon', on), [markDirty]);
  const onReferralDirty = useCallback((on: boolean) => markDirty('referral', on), [markDirty]);
  const onDirty = { coupon: onCouponDirty, referral: onReferralDirty };

  const pending = TABS.filter((t) => t.value !== tab && dirty[t.value]);

  return (
    <Stack gap={2}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
        <Segmented<RewardsTab>
          value={tab}
          onChange={setTab}
          options={TABS}
          ariaLabel="Premio a configurar"
        />
        {pending.map((t) => (
          <Typography
            key={t.value}
            role="status"
            sx={{ fontSize: 12.5, fontWeight: 600, color: 'warning.dark' }}
          >
            Dejaste cambios sin guardar en «{t.label}». Vuelve a esa pestaña para guardarlos.
          </Typography>
        ))}
      </Box>

      {TABS.map(({ value }) => {
        const open = value === tab;
        if (!open && !dirty[value]) return null;
        const Panel = PANELS[value];
        return (
          <Box
            key={value}
            hidden={!open}
            sx={{ display: open ? 'block' : 'none' }}
          >
            <Panel
              storeId={storeId}
              onDirtyChange={onDirty[value]}
            />
          </Box>
        );
      })}
    </Stack>
  );
}
