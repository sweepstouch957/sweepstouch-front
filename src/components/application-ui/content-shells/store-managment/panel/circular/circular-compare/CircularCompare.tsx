'use client';

/**
 * Comparativo: lo que el cliente ve HOY vs. lo que va a ver cuando entre el próximo circular o
 * flyer agendado. Producto por producto (nombre normalizado): sigue igual, cambia de precio,
 * entra nuevo, sale. Es lo que la encargada necesita para aprobar la semana que viene de un
 * vistazo, sin abrir los dos PDFs. Vive plegado al final de la pestaña «Próximo».
 *
 * Contenedor: el único de la carpeta que toca los hooks de datos.
 */
import {
  kitButton,
  PanelCard,
  SectionHeader,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Button, Collapse, Stack, Typography } from '@mui/material';
import { useCallback, useMemo, useState } from 'react';
import { diffProducts, pickTodayAndNext, type DiffKind } from '../domain/circulars';
import { useStoreCirculars } from '../hooks';
import { fmtDate } from '../shared';
import CompareColumn from './CompareColumn';
import DiffChips from './DiffChips';
import DiffTable from './DiffTable';
import { useCircularDetail } from './use-circular-detail';

type Props = {
  storeSlug: string;
  storeName?: string;
  /** Sólo fuera de «Próximo»: lleva a revisar los productos que salen. */
  onOpenUpcoming?: () => void;
};

export default function CircularCompare({ storeSlug, storeName, onOpenUpcoming }: Props) {
  const { items, flyers } = useStoreCirculars(storeSlug);
  const { current, next } = useMemo(
    () => pickTodayAndNext([...flyers, ...items], Date.now()),
    [items, flyers]
  );

  const curQ = useCircularDetail(current?._id);
  const nextQ = useCircularDetail(next?._id);
  const [open, setOpen] = useState<DiffKind | null>(null);
  const toggle = useCallback((k: DiffKind) => setOpen((o) => (o === k ? null : k)), []);

  const diff = useMemo(
    () => diffProducts(curQ.data?.products || [], nextQ.data?.products || []),
    [curQ.data, nextQ.data]
  );

  // Sin nada agendado no hay qué comparar: la sección no se muestra.
  if (!next) return null;

  const from = fmtDate(next.startDate);

  return (
    <PanelCard>
      <SectionHeader
        title="Hoy y lo que sigue"
        hint={`El ${from} la lista cambia`}
        action={
          onOpenUpcoming ? (
            <Button
              onClick={onOpenUpcoming}
              sx={kitButton.outline}
            >
              Revisar lo que sale
            </Button>
          ) : undefined
        }
      />
      <Stack
        gap={1.5}
        sx={{ p: 2.25 }}
      >
        <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
          Esto es lo que entra, lo que sale y qué precios cambian. Toca un grupo para ver sus
          productos.
        </Typography>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          gap={1.5}
        >
          <CompareColumn
            circular={current}
            tag="Hoy"
            storeSlug={storeSlug}
            storeName={storeName}
          />
          <CompareColumn
            circular={next}
            tag={`Desde el ${from}`}
            storeSlug={storeSlug}
            storeName={storeName}
          />
        </Stack>
        <DiffChips
          diff={diff}
          loading={curQ.isLoading || nextQ.isLoading}
          open={open}
          onToggle={toggle}
        />
        <Collapse
          in={!!open}
          unmountOnExit
        >
          <DiffTable rows={open ? diff[open] : []} />
        </Collapse>
      </Stack>
    </PanelCard>
  );
}
