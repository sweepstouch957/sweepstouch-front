'use client';

/**
 * Un día de salida, como en el diseño: cuándo sale y de dónde viene, las tres acciones («Ver
 * el flyer», «Revisar otra vez con IA», «Sacarlos hoy») y sus productos en tarjetas grandes, con
 * todo a la vista y editable ahí mismo: se revisa de corrido, sin abrir uno por uno.
 */
import {
  kitButton,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { StoreProduct, UpcomingGroup } from '@/services/circular';
import { Box, Button, Stack, Typography, useMediaQuery } from '@mui/material';
import { memo, useCallback, useState } from 'react';
import FlyerPane from './FlyerPane';
import UpcomingProductCard from './UpcomingProductCard';
import { GROUP_PREVIEW, originPhrase, saleTitle, type UpcomingPatchFn } from './utils';

type Props = {
  group: UpcomingGroup;
  artBusy: boolean;
  agentsBusy: boolean;
  /** Producto cuyo editor se está abriendo / cuya foto se está rehaciendo. */
  editingId?: string;
  rephotoingId?: string;
  onEdit: (product: StoreProduct, group: UpcomingGroup) => void;
  onRephoto: (product: StoreProduct) => void;
  onPatch: UpcomingPatchFn;
  onPublishProduct: (product: StoreProduct) => void;
  onCancelProduct: (product: StoreProduct) => void;
  onPublishGroup: (group: UpcomingGroup) => void;
  onOpenArt: (group: UpcomingGroup) => void;
  onOpenAgents: (group: UpcomingGroup) => void;
  onAdd: (group: UpcomingGroup) => void;
};

function UpcomingGroupCard({
  group: g,
  artBusy,
  agentsBusy,
  editingId,
  rephotoingId,
  onEdit,
  onRephoto,
  onPatch,
  onPublishProduct,
  onCancelProduct,
  onPublishGroup,
  onOpenArt,
  onOpenAgents,
  onAdd,
}: Props) {
  // Un flyer trae 100+ productos por día: se pintan los primeros y el resto a pedido.
  const [expanded, setExpanded] = useState(false);
  // En pantalla grande el flyer queda al lado de los productos; en chica (o si es un PDF, que
  // hay que pedirlo) se abre en ventana como siempre. 1400 px: debajo de eso (laptops) el flyer
  // al lado dejaba una sola tarjeta por fila.
  const wide = useMediaQuery('(min-width:1400px)');
  const [flyerOpen, setFlyerOpen] = useState(true);
  const sideUrl = wide ? g.circular?.flyerUrl || '' : '';
  const edit = useCallback((p: StoreProduct) => onEdit(p, g), [onEdit, g]);
  const items = expanded ? g.items : g.items.slice(0, GROUP_PREVIEW);
  const hidden = g.items.length - items.length;
  const n = g.items.length;
  const origin = originPhrase(g.circular);
  const piece = g.circular?.fromCampaign ? 'flyer' : 'circular';

  return (
    <PanelCard sx={{ p: 2.25, display: 'flex', flexDirection: 'column', gap: 1.75, overflow: 'visible' }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}>
        <Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{ m: 0, fontSize: 15, fontWeight: 700, lineHeight: 1.3 }}
          >
            {saleTitle(g.day)}
          </Typography>
          <Typography sx={{ mt: 0.25, fontSize: 13, color: 'text.secondary', lineHeight: 1.45 }}>
            {n} producto{n !== 1 ? 's' : ''}
            {origin ? ` ${origin}` : ''}. Salen solos ese día: no hay que hacer nada.
          </Typography>
        </Box>
        {g.circular?.hasFile && (
          <>
            <Button
              disabled={artBusy}
              onClick={() => (sideUrl ? setFlyerOpen((o) => !o) : onOpenArt(g))}
              sx={kitButton.outline}
            >
              {sideUrl && flyerOpen ? 'Ocultar' : 'Ver'} el {piece}
            </Button>
            <Button
              disabled={agentsBusy}
              onClick={() => onOpenAgents(g)}
              sx={kitButton.outline}
            >
              Revisar otra vez con IA
            </Button>
          </>
        )}
        <Button
          onClick={() => onPublishGroup(g)}
          sx={kitButton.outline}
        >
          Sacarlos hoy
        </Button>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            display: 'grid',
            gap: 1.5,
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(220px, 100%), 1fr))',
          }}
        >
          {items.map((p) => (
            <UpcomingProductCard
              key={p._id}
              product={p}
              busy={editingId === p._id}
              rephotoing={rephotoingId === p._id}
              onEdit={edit}
              onRephoto={onRephoto}
              onPatch={onPatch}
              onPublish={onPublishProduct}
              onCancel={onCancelProduct}
            />
          ))}
        </Box>
        {sideUrl && flyerOpen && <FlyerPane url={sideUrl} />}
      </Box>

      <Stack
        direction="row"
        flexWrap="wrap"
        alignItems="center"
        gap={1.25}
      >
        <Typography sx={{ flex: '1 1 260px', minWidth: 0, fontSize: 12.5, color: 'text.secondary' }}>
          {hidden > 0 ? `Y ${hidden} producto${hidden !== 1 ? 's' : ''} más. ` : ''}
          Toca un dato para cambiarlo: se guarda al salir del campo.
        </Typography>
        {hidden > 0 && (
          <Button
            onClick={() => setExpanded(true)}
            sx={kitButton.outline}
          >
            Ver todos
          </Button>
        )}
        {/* Lo que la lectura se saltó se agrega a mano: sale con los demás en su fecha. */}
        <Button
          onClick={() => onAdd(g)}
          sx={kitButton.outline}
        >
          Agregar producto
        </Button>
      </Stack>
    </PanelCard>
  );
}

export default memo(UpcomingGroupCard);
