'use client';

import { rowActionSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { promoDateRange } from '@/components/application-ui/tables/promos/constants';
import type { SecretSale } from '@/services/secret-sale.service';
import { Box, Button, Stack, Typography } from '@mui/material';
import Image from 'next/image';
import { expiryHint, peopleLabel, saleStatus, statusMeta } from './constants';

/** Lo que reciben la tabla y las tarjetas: las mismas ventas, dibujadas distinto. */
export type SaleRowsProps = {
  sales: SecretSale[];
  onEdit: (sale: SecretSale) => void;
  onDelete: (sale: SecretSale) => void;
  onToggleActive: (sale: SecretSale) => void;
  onViewLeads: (sale: SecretSale) => void;
  onPreview: (sale: SecretSale) => void;
};

type SaleProp = { sale: SecretSale };

/** Miniatura del volante. Al tocarla se abre en grande para revisarlo. */
export function SaleThumb({ sale, onPreview }: SaleProp & Pick<SaleRowsProps, 'onPreview'>) {
  return (
    <Box
      component="button"
      type="button"
      onClick={() => onPreview(sale)}
      aria-label={`Ver el volante de «${sale.title}» en grande`}
      title="Ver en grande"
      sx={{
        position: 'relative',
        width: 48,
        height: 60,
        p: 0,
        flexShrink: 0,
        overflow: 'hidden',
        borderRadius: '10px',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'action.hover',
        cursor: 'zoom-in',
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
      }}
    >
      <Image
        src={sale.flyerImage}
        alt=""
        fill
        sizes="48px"
        style={{
          objectFit: 'cover',
          // Un volante vencido se ve apagado: ya no lo está viendo nadie.
          filter: saleStatus(sale) === 'expired' ? 'grayscale(1)' : undefined,
        }}
      />
    </Box>
  );
}

/** Vigente, programada, vencida o pausada. */
export function SaleStatusPill({ sale }: SaleProp) {
  const meta = statusMeta(saleStatus(sale));
  return (
    <StatusPill
      label={meta.label}
      tone={meta.tone}
    />
  );
}

/** Desde cuándo y hasta cuándo, y cuánto le queda si está vigente. */
export function SaleDates({ sale }: SaleProp) {
  const hint = expiryHint(sale);
  return (
    <>
      <Typography sx={{ fontSize: 13 }}>{promoDateRange(sale.startDate, sale.endDate)}</Typography>
      {hint && <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{hint}</Typography>}
    </>
  );
}

/** Cuántas personas dejaron sus datos para ver el volante; abre la lista. */
export function SalePeopleButton({ sale, onViewLeads }: SaleProp & Pick<SaleRowsProps, 'onViewLeads'>) {
  return (
    <Button
      onClick={() => onViewLeads(sale)}
      aria-label={`Ver las personas que abrieron «${sale.title}»`}
      sx={{ ...rowActionSx, border: '1px solid', borderColor: 'divider', color: 'text.primary' }}
    >
      {peopleLabel(sale.leadCount ?? 0)}
    </Button>
  );
}

/** Acciones de una venta, con texto que dice lo que hacen. */
export function SaleActions({
  sale,
  onEdit,
  onToggleActive,
  onDelete,
}: SaleProp & Pick<SaleRowsProps, 'onEdit' | 'onToggleActive' | 'onDelete'>) {
  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      gap={0.25}
    >
      <Button
        onClick={() => onEdit(sale)}
        aria-label={`Editar «${sale.title}»`}
        sx={rowActionSx}
      >
        Editar
      </Button>
      <Button
        color="inherit"
        onClick={() => onToggleActive(sale)}
        aria-label={`${sale.isActive ? 'Pausar' : 'Reanudar'} «${sale.title}»`}
        sx={{ ...rowActionSx, color: 'text.secondary' }}
      >
        {sale.isActive ? 'Pausar' : 'Reanudar'}
      </Button>
      <Button
        color="inherit"
        onClick={() => onDelete(sale)}
        aria-label={`Eliminar «${sale.title}»`}
        sx={{ ...rowActionSx, color: 'text.secondary', '&:hover': { color: 'error.main' } }}
      >
        Eliminar
      </Button>
    </Stack>
  );
}
