'use client';

/**
 * Un día de salida, como en el diseño: cuándo sale y de dónde viene, las tres acciones («Ver
 * el flyer», «Revisar otra vez con IA», «Sacarlos hoy») y sus productos en fichas chicas.
 */
import {
  kitButton,
  PanelCard,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { StoreProduct, UpcomingGroup } from '@/services/circular';
import { Box, Button, Stack, Typography } from '@mui/material';
import { memo, useState } from 'react';
import UpcomingProductTile from './UpcomingProductTile';
import { GROUP_PREVIEW, originPhrase, saleTitle } from './utils';

type Props = {
  group: UpcomingGroup;
  artBusy: boolean;
  agentsBusy: boolean;
  /** Abrir la ficha de un producto para corregirlo. */
  onOpenProduct: (product: StoreProduct) => void;
  onPublishGroup: (group: UpcomingGroup) => void;
  onOpenArt: (group: UpcomingGroup) => void;
  onOpenAgents: (group: UpcomingGroup) => void;
  onAdd: (group: UpcomingGroup) => void;
};

function UpcomingGroupCard({
  group: g,
  artBusy,
  agentsBusy,
  onOpenProduct,
  onPublishGroup,
  onOpenArt,
  onOpenAgents,
  onAdd,
}: Props) {
  // Un flyer trae 100+ productos por día: se pintan los primeros y el resto a pedido.
  const [expanded, setExpanded] = useState(false);
  const items = expanded ? g.items : g.items.slice(0, GROUP_PREVIEW);
  const hidden = g.items.length - items.length;
  const n = g.items.length;
  const origin = originPhrase(g.circular);
  const piece = g.circular?.fromCampaign ? 'flyer' : 'circular';

  return (
    <PanelCard sx={{ p: 2.25, display: 'flex', flexDirection: 'column', gap: 1.75 }}>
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
              onClick={() => onOpenArt(g)}
              sx={kitButton.outline}
            >
              Ver el {piece}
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

      <Box
        sx={{
          display: 'grid',
          gap: 1.25,
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))',
        }}
      >
        {items.map((p) => (
          <UpcomingProductTile
            key={p._id}
            product={p}
            onOpen={onOpenProduct}
          />
        ))}
      </Box>

      <Stack
        direction="row"
        flexWrap="wrap"
        alignItems="center"
        gap={1.25}
      >
        <Typography sx={{ flex: '1 1 260px', minWidth: 0, fontSize: 12.5, color: 'text.secondary' }}>
          {hidden > 0 ? `Y ${hidden} producto${hidden !== 1 ? 's' : ''} más. ` : ''}
          Toca uno para corregir nombre, precio o foto antes de que salga.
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
