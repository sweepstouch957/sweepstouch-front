'use client';

import { formatDate } from '@/components/application-ui/content-shells/store-managment/panel/billing/utils/billingFormatters';
import {
  EmptyBlock,
  Field,
  FieldGrid,
  kitButton,
  PanelCard,
  panelDivider,
  SectionHeader,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { CampaignRequest } from '@/services/campaign-request.service';
import { Box, Button, Stack, Typography, type Theme } from '@mui/material';
import { campaignDay, daysLabel, previewLabel, storeLabel } from './constants';
import ProductTile, { productGridSx } from './product-tile';

type Props = {
  request: CampaignRequest;
  onEdit: () => void;
};

/** Pestaña «El pedido»: lo que la tienda pidió, sus productos y los recordatorios que recibió. */
export default function RequestOrderTab({ request, onEdit }: Props) {
  const products = request.products || [];
  const reminders = request.previewsSent || [];

  return (
    <Stack gap={2}>
      <PanelCard aria-label="Lo que pidió la tienda">
        <SectionHeader
          title="Lo que pidió la tienda"
          action={
            <Button
              onClick={onEdit}
              sx={kitButton.outline}
            >
              Editar pedido
            </Button>
          }
        />
        <FieldGrid min={150}>
          <Field
            label="Tienda"
            value={storeLabel(request)}
          />
          <Field
            label="Teléfono de la tienda"
            value={request.storePhone}
          />
          <Field
            label="Empieza"
            value={campaignDay(request.startDate)}
            empty="Sin fecha"
          />
          <Field
            label="Termina"
            value={campaignDay(request.endDate)}
            empty="Sin fecha"
          />
          <Field
            label="Duración"
            value={daysLabel(request.durationDays)}
          />
          <Field
            label="Quién lo diseña"
            value={request.assignedDesignerName}
            empty="Sin asignar"
          />
          {request.promotionText && (
            <Field
              label="Promoción"
              value={request.promotionText}
              span={2}
            />
          )}
          {request.specialNotes && (
            <Field
              label="Notas de la tienda"
              value={request.specialNotes}
              span={2}
            />
          )}
        </FieldGrid>
      </PanelCard>

      <PanelCard aria-label="Productos del pedido">
        <SectionHeader
          title="Productos"
          count={products.length}
        />
        {products.length === 0 ? (
          <EmptyBlock
            title="El pedido no tiene productos"
            hint="Usa «Editar pedido» para agregarlos desde el catálogo."
          />
        ) : (
          <Box sx={{ ...productGridSx, p: 2 }}>
            {products.map((product, index) => (
              <ProductTile
                key={`${product.name}-${index}`}
                product={product}
              />
            ))}
          </Box>
        )}
      </PanelCard>

      {reminders.length > 0 && (
        <PanelCard aria-label="Recordatorios enviados a la tienda">
          <SectionHeader
            title="Recordatorios enviados a la tienda"
            count={reminders.length}
          />
          <Box
            component="ul"
            sx={{ listStyle: 'none', m: 0, p: 0 }}
          >
            {reminders.map((reminder) => (
              <Box
                component="li"
                key={`${reminder.type}-${reminder.sentAt}`}
                sx={{
                  px: 2.25,
                  py: 1.25,
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  gap: 0.5,
                  borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
                  '&:last-of-type': { borderBottom: 0 },
                }}
              >
                <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>
                  {previewLabel(reminder.type)}
                </Typography>
                <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                  {formatDate(reminder.sentAt)}
                </Typography>
              </Box>
            ))}
          </Box>
        </PanelCard>
      )}
    </Stack>
  );
}
