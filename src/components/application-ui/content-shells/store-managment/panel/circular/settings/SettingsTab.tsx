'use client';

/**
 * Pestaña Ajustes: la tarjeta de opciones de la tienda y, plegados al pie, «Avanzado ·
 * agentes de IA» y «Postal con precios». Lo que está abierto viaja en la URL (`view`), así
 * un link a `?tab=agents` abre los agentes ya desplegados.
 */
import { Button, Skeleton, Stack } from '@mui/material';
import dynamic from 'next/dynamic';
import { kitButton } from '../../../panel-kit';
import ConfigSection from '../config';
import type { PanelTab } from '../header/tabs';
import type { PanelProps } from '../shared';

const loading = () => (
  <Skeleton
    variant="rounded"
    height={240}
    sx={{ borderRadius: '18px' }}
  />
);
const AgentsSection = dynamic(() => import('../agents'), { ssr: false, loading });
const PostcardSection = dynamic(() => import('../postcard'), { ssr: false, loading });

type Props = Pick<
  PanelProps,
  | 'storeId'
  | 'storeSlug'
  | 'storeName'
  | 'flyerOnly'
  | 'circularssUrl'
  | 'circularPriority'
  | 'listsEnabled'
  | 'listsLinkUrl'
  | 'listsPhone'
  | 'listsPhoneEnabled'
> & {
  /** Vista abierta: `config` (sólo los ajustes), `agents` o `postcard`. */
  view: PanelTab;
  onView: (view: PanelTab) => void;
};

const FOLDS: ReadonlyArray<{ view: PanelTab; label: string }> = [
  { view: 'agents', label: 'Avanzado · agentes de IA' },
  { view: 'postcard', label: 'Postal con precios' },
];

const openSx = { ...kitButton.outline, borderColor: 'primary.main', color: 'primary.main' };

export default function SettingsTab({ view, onView, storeSlug, storeName, ...config }: Props) {
  return (
    <Stack gap={2}>
      <ConfigSection
        storeSlug={storeSlug}
        {...config}
        footerActions={FOLDS.map((fold) => {
          const open = view === fold.view;
          return (
            <Button
              key={fold.view}
              aria-expanded={open}
              // Tocar el que está abierto lo cierra.
              onClick={() => onView(open ? 'config' : fold.view)}
              sx={open ? openSx : kitButton.outline}
            >
              {fold.label}
            </Button>
          );
        })}
      />
      {view === 'agents' && (
        <AgentsSection
          storeSlug={storeSlug}
          storeName={storeName}
        />
      )}
      {view === 'postcard' && <PostcardSection storeSlug={storeSlug} />}
    </Stack>
  );
}
