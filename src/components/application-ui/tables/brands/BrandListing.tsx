'use client';

import { BrandCreationModal } from '@/components/admin/stores/BrandCreationModal';
import {
  kitButton,
  PageHeader,
  StatRow,
  StatTile,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { Brand } from '@/services/brand.service';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { Box, Button, Stack } from '@mui/material';
import { useState } from 'react';
import BrandsTable from './BrandsTable';
import { useBrandList } from './use-brand-list';

/** Pantalla Marcas: cabecera con las acciones, los números, la lista y la ventana de alta/edición. */
export default function BrandListing() {
  const list = useBrandList();
  // `null` = ventana cerrada; `brand: null` = marca nueva.
  const [dialog, setDialog] = useState<{ brand: Brand | null } | null>(null);

  const { stats } = list;
  const ready = !list.isLoading && !list.failed;
  const count = (value: number) => (ready ? value.toLocaleString('es-US') : '—');

  return (
    <Stack gap={2}>
      <PageHeader
        eyebrow="Tiendas"
        title="Marcas"
        description="Las marcas o cadenas a las que pertenecen las tiendas. Crea una nueva o cambia su nombre, logotipo o estado."
        actions={
          // En teléfono los dos botones ocupan el ancho completo, repartido.
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 1.25,
              width: { xs: '100%', sm: 'auto' },
              '& > *': { flex: { xs: '1 1 auto', sm: '0 0 auto' } },
            }}
          >
            <Button
              startIcon={<FileDownloadOutlinedIcon fontSize="small" />}
              disabled={list.total === 0}
              onClick={list.exportExcel}
              sx={kitButton.outline}
            >
              Descargar Excel ({list.total})
            </Button>
            <Button
              startIcon={<AddRoundedIcon fontSize="small" />}
              onClick={() => setDialog({ brand: null })}
              sx={kitButton.primary}
            >
              Nueva marca
            </Button>
          </Box>
        }
      />

      <StatRow>
        <StatTile
          label="Marcas"
          value={count(stats.total)}
        />
        <StatTile
          label="Activas"
          value={count(stats.active)}
        />
        <StatTile
          label="Inactivas"
          value={count(stats.inactive)}
        />
        <StatTile
          label="Tiendas activas"
          value={ready ? `${count(stats.storesActive)} de ${count(stats.storesTotal)}` : '—'}
        />
      </StatRow>

      <BrandsTable
        list={list}
        onEdit={(brand) => setDialog({ brand })}
      />

      <BrandCreationModal
        open={Boolean(dialog)}
        initialData={dialog?.brand}
        onClose={() => setDialog(null)}
      />
    </Stack>
  );
}
