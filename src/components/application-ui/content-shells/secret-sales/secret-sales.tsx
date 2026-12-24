'use client';

import {
  EmptyBlock,
  kitButton,
  PageHeader,
  PanelCard,
  Segmented,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import {
  PromoPreviewDialog,
  type PromoPreview,
} from '@/components/application-ui/tables/promos/promo-preview-dialog';
import { useConfirm } from '@/components/base/confirm';
import { useSecretSales } from '@/hooks/fetching/secret-sales/useSecretSales';
import { useStores } from '@/hooks/fetching/stores/useStores';
import type { SecretSale } from '@/services/secret-sale.service';
import type { Store } from '@/services/store.service';
import { Autocomplete, Box, Button, Stack, TextField, Tooltip } from '@mui/material';
import dynamic from 'next/dynamic';
import React, { useMemo, useState } from 'react';
import { filterSales, saleCounts, type SaleFilter } from './constants';
import { QrCard } from './qr-card';
import { SaleFilters } from './sale-filters';
import { SaleStats } from './sale-stats';
import { SalesList } from './sales-list';
import { useSecretSaleMutations } from './use-secret-sale-mutations';

// Pesan y no se ven en el primer render.
const SaleDialog = dynamic(() => import('./sale-dialog').then((m) => m.SaleDialog), {
  loading: () => null,
});
const LeadsDialog = dynamic(() => import('./leads-dialog').then((m) => m.LeadsDialog), {
  loading: () => null,
});

type Tab = 'sales' | 'qr';

const TABS: { value: Tab; label: string }[] = [
  { value: 'sales', label: 'Volantes' },
  { value: 'qr', label: 'Código QR de la tienda' },
];

/**
 * Ventas secretas — el volante que la tienda cambia por un contacto.
 *
 * Flujo completo: aquí se sube el volante con su vencimiento y se imprime el código
 * QR; quien lo escanea cae en el linktree (`/secret-sales?slug=`), deja nombre,
 * apellido, correo y teléfono, y recién ahí ve la pieza. Esas personas vuelven a
 * esta misma pantalla. Es el único archivo de la carpeta que conoce las consultas.
 */
export default function SecretSales(): React.JSX.Element {
  const confirm = useConfirm();

  const { data: stores, isPending: storesPending } = useStores();
  const [storeId, setStoreId] = useState('');
  const [tab, setTab] = useState<Tab>('sales');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<SaleFilter>('all');
  // Diálogo de crear/editar: cerrado, o abierto con la venta a editar (null = una nueva).
  const [editor, setEditor] = useState<{ sale: SecretSale | null } | null>(null);
  const [leadsOf, setLeadsOf] = useState<SecretSale | null>(null);
  const [preview, setPreview] = useState<PromoPreview | null>(null);

  const selectedStore = useMemo(
    () => (stores || []).find((s) => String(s?._id) === storeId) || null,
    [stores, storeId]
  );

  const list = useSecretSales(storeId, true);
  const { save, toggle, remove } = useSecretSaleMutations(storeId);

  const sales = list.data;
  const counts = useMemo(() => (sales ? saleCounts(sales) : undefined), [sales]);
  const visibleSales = useMemo(
    () => filterSales(sales ?? [], { search, status }),
    [sales, search, status]
  );

  const pickStore = (store: Store | null) => {
    setStoreId(store ? String(store._id) : '');
    // Cada tienda empieza con su lista completa: un filtro heredado la dejaría vacía sin explicación.
    setSearch('');
    setStatus('all');
  };

  const askDelete = (sale: SecretSale) =>
    void confirm({
      title: '¿Eliminar esta venta secreta?',
      description:
        'Se borra el volante y la lista de personas que lo abrieron queda sin él. No se puede deshacer.',
      details: [['Venta secreta', sale.title]],
      severity: 'error',
      confirmLabel: 'Sí, eliminar',
      cancelLabel: 'No, conservar',
    }).then((ok) => ok && remove.mutate(sale));

  const toggleActive = (sale: SecretSale) => {
    // Reanudar no quita nada a nadie: va directo. Pausar la saca de la vista del cliente: se pregunta.
    if (!sale.isActive) return toggle.mutate(sale);
    void confirm({
      title: '¿Pausar esta venta secreta?',
      description:
        'Quien escanee el código QR de la tienda dejará de ver este volante hasta que la reanudes.',
      details: [['Venta secreta', sale.title]],
      severity: 'warning',
      confirmLabel: 'Sí, pausar',
      cancelLabel: 'No, dejarla',
    }).then((ok) => ok && toggle.mutate(sale));
  };

  return (
    <>
      <Stack gap={2}>
        <PageHeader
          eyebrow="Campañas"
          title="Ventas secretas"
          description="El volante de ofertas que el cliente desbloquea al escanear el código QR de la tienda y dejar sus datos."
          actions={
            <Box
              sx={{
                flex: '1 1 320px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 1.25,
              }}
            >
              <Autocomplete<Store>
                size="small"
                options={stores || []}
                value={selectedStore}
                loading={storesPending}
                getOptionLabel={(option) => (option?.name || '').toString()}
                isOptionEqualToValue={(option, value) => option?._id === value?._id}
                noOptionsText="Ninguna tienda coincide"
                loadingText="Cargando tiendas…"
                clearText="Quitar la tienda"
                openText="Ver las tiendas"
                closeText="Cerrar la lista"
                onChange={(_, value) => pickStore(value)}
                sx={{ flex: '1 1 240px', maxWidth: { sm: 360 } }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Tienda"
                    placeholder="Escribe el nombre de la tienda"
                    InputLabelProps={{ ...params.InputLabelProps, shrink: true }}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px', bgcolor: 'background.paper' } }}
                  />
                )}
              />
              <Tooltip title={storeId ? '' : 'Primero elige una tienda'}>
                {/* El span recibe el tooltip: un botón deshabilitado no dispara eventos. */}
                <span>
                  <Button
                    disabled={!storeId}
                    onClick={() => setEditor({ sale: null })}
                    sx={kitButton.primary}
                  >
                    Nueva venta secreta
                  </Button>
                </span>
              </Tooltip>
            </Box>
          }
        />

        {!storeId ? (
          <PanelCard>
            <EmptyBlock
              title="Elige una tienda para empezar"
              hint="Cada venta secreta y su código QR son de una sola tienda. Búscala arriba por su nombre."
            />
          </PanelCard>
        ) : (
          <>
            <SaleStats counts={counts} />

            <Box>
              <Segmented<Tab>
                ariaLabel="Qué ver de la tienda"
                value={tab}
                onChange={setTab}
                options={TABS}
              />
            </Box>

            {tab === 'sales' ? (
              <PanelCard aria-label="Lista de ventas secretas">
                <SaleFilters
                  search={search}
                  status={status}
                  onSearchChange={setSearch}
                  onStatusChange={setStatus}
                />
                <SalesList
                  sales={visibleSales}
                  loading={list.isPending}
                  isError={list.isError}
                  storeHasNone={!sales?.length}
                  onRetry={() => void list.refetch()}
                  onEdit={(sale) => setEditor({ sale })}
                  onDelete={askDelete}
                  onToggleActive={toggleActive}
                  onViewLeads={setLeadsOf}
                  onPreview={(sale) => setPreview({ url: sale.flyerImage, title: sale.title })}
                />
              </PanelCard>
            ) : (
              <QrCard
                storeId={storeId}
                storeName={selectedStore?.name}
              />
            )}
          </>
        )}
      </Stack>

      {/* Se montan sólo mientras están abiertos: al cerrar no queda estado viejo. */}
      {editor && (
        <SaleDialog
          editing={editor.sale}
          saving={save.isPending}
          onClose={() => setEditor(null)}
          onSubmit={(values) =>
            save.mutate({ values, editing: editor.sale }, { onSuccess: () => setEditor(null) })
          }
        />
      )}
      {leadsOf && (
        <LeadsDialog
          sale={leadsOf}
          onClose={() => setLeadsOf(null)}
        />
      )}
      <PromoPreviewDialog
        preview={preview}
        onClose={() => setPreview(null)}
      />
    </>
  );
}
