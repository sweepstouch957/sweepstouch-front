'use client';

import { QrCard, QrCardGrid } from '@/components/application-ui/content-shells/qr/QrCard';
import { LINK_QR, LinkQrGrid, type LinkQrKind } from '@/components/application-ui/content-shells/qr/LinkQrGrid';
import {
  generateQr,
  listQrs,
  upsertStoreGenericQr,
  upsertSweepstakeOptinQr,
  type GenerateQrResponse,
  type QrListItem,
  type StorePopulated,
} from '@/services/qr.service';
import { type Store } from '@/services/store.service';
import { useStoreSearch } from '@/hooks/fetching/stores/useStoreSearch';
import { sweepstakesClient } from '@/services/sweepstakes.service';
import { downloadRemoteFile } from '@/services/download.service';
import {
  AddRounded,
  CloseRounded,
  DownloadRounded,
  LinkRounded,
  OpenInNewRounded,
  QrCode2Rounded,
  QrCodeRounded,
  RefreshRounded,
  StorefrontRounded,
} from '@mui/icons-material';
import {
  Alert,
  alpha,
  Autocomplete,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  Tab,
  Tabs,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

/* ─────────────────────────── helpers */
function fmtDate(d?: string | Date) {
  if (!d) return '—';
  return new Date(d).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
}

function storeOf(item: QrListItem): StorePopulated | undefined {
  return item.store && typeof item.store === 'object' ? (item.store as StorePopulated) : undefined;
}

function qrSrc(item: QrListItem): string | undefined {
  return item.qr?.secureUrl || (item.qr as any)?.url;
}

/* ─────────────────────────── QR guardado (tienda o sorteo) */
function SavedQrCard({ item, showKind }: { item: QrListItem; showKind: boolean }) {
  const isSweep = item.kind === 'sweepstake';
  const src = qrSrc(item);
  return (
    <QrCard
      name={storeOf(item)?.name || item.slug || 'Tienda sin nombre'}
      detail={isSweep ? item.sweepstakeName || 'Sorteo' : 'Registro en la tienda'}
      tag={showKind ? { label: isSweep ? 'Sorteo' : 'Tienda', tone: isSweep ? 'success' : 'neutral' } : undefined}
      link={item.link}
      meta={`Actualizado: ${fmtDate(item.updatedAt)}`}
      emptyText="Este código no tiene imagen."
      onDownload={src ? () => downloadRemoteFile(src, `${item.kind}-${item.slug}.png`) : undefined}
    >
      {src && (
        <Box component="img" src={src} alt="" loading="lazy" sx={{ width: 160, height: 160, objectFit: 'contain' }} />
      )}
    </QrCard>
  );
}

/* ─────────────────────────── Create dialog */
type CreateMode = 'url' | 'store';

function CreateQrDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (msg: string) => void;
}) {
  const theme = useTheme();
  // Busqueda propia: no comparte termino con el filtro de la pagina.
  const [storeTerm, setStoreTerm] = useState('');
  const { options: stores, loading: storesLoading } = useStoreSearch(storeTerm);
  const [mode, setMode] = useState<CreateMode>('url');
  const [url, setUrl] = useState('');
  const [store, setStore] = useState<Store | null>(null);
  const [urlResult, setUrlResult] = useState<GenerateQrResponse | null>(null);

  const reset = () => {
    setUrl('');
    setStore(null);
    setUrlResult(null);
  };

  const urlMut = useMutation({
    mutationFn: () => generateQr({ url: url.trim() }),
    onSuccess: (data) => setUrlResult(data),
  });

  const storeMut = useMutation({
    mutationFn: async (storeId: string) => {
      const out = { store: false, sweep: false };
      await upsertStoreGenericQr(storeId);
      out.store = true;
      try {
        const sw = await sweepstakesClient.getSweepstakeByStoreId(storeId, false);
        if (sw?._id) {
          await upsertSweepstakeOptinQr(sw._id, storeId);
          out.sweep = true;
        }
      } catch {
        /* sin sorteo activo → solo QR de tienda */
      }
      return out;
    },
    onSuccess: (out) => {
      onCreated(
        out.sweep
          ? 'QR de tienda y de sorteo activo generados ✅'
          : 'QR de tienda generado (sin sorteo activo) ✅'
      );
      reset();
      onClose();
    },
  });

  const handleClose = () => {
    if (urlMut.isPending || storeMut.isPending) return;
    onClose();
  };

  const urlImg = urlResult?.cloudinary?.secure_url || urlResult?.url;
  const validUrl = /^https?:\/\/.+/i.test(url.trim());

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" alignItems="center" spacing={1.25}>
          <Avatar variant="rounded" sx={{ bgcolor: alpha(theme.palette.primary.main, 0.12), color: 'primary.main', width: 36, height: 36 }}>
            <QrCodeRounded fontSize="small" />
          </Avatar>
          <Box flex={1}>
            <Typography fontWeight={700}>Crear QR</Typography>
            <Typography variant="caption" color="text.secondary">
              Desde una URL o para una tienda (con su sorteo activo)
            </Typography>
          </Box>
          <IconButton size="small" onClick={handleClose}>
            <CloseRounded fontSize="small" />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent>
        <ToggleButtonGroup
          exclusive
          fullWidth
          size="small"
          value={mode}
          onChange={(_, v) => v && setMode(v)}
          sx={{ mb: 2.5, mt: 0.5 }}
        >
          <ToggleButton value="url" sx={{ textTransform: 'none', gap: 0.75 }}>
            <LinkRounded fontSize="small" /> Desde URL
          </ToggleButton>
          <ToggleButton value="store" sx={{ textTransform: 'none', gap: 0.75 }}>
            <StorefrontRounded fontSize="small" /> Desde tienda
          </ToggleButton>
        </ToggleButtonGroup>

        {mode === 'url' ? (
          <Stack spacing={2}>
            <TextField
              label="URL"
              placeholder="https://..."
              fullWidth
              size="small"
              value={url}
              onChange={(e) => { setUrl(e.target.value); setUrlResult(null); }}
              error={Boolean(url) && !validUrl}
              helperText={url && !validUrl ? 'Debe empezar con http:// o https://' : 'El QR se genera y descarga; no se guarda en la lista.'}
            />

            {urlImg && (
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5 }}>
                <Box
                  sx={{
                    width: 180,
                    aspectRatio: '1 / 1',
                    borderRadius: 2,
                    bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'white',
                    border: `1px solid ${theme.palette.divider}`,
                    p: 1.5,
                  }}
                >
                  <Box component="img" src={urlImg} alt="QR" sx={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </Box>
                <Stack direction="row" spacing={1}>
                  <Button size="small" variant="outlined" startIcon={<DownloadRounded />} onClick={() => downloadRemoteFile(urlImg!, 'qr.png')} sx={{ borderRadius: 2, textTransform: 'none' }}>
                    Descargar
                  </Button>
                  <Button size="small" variant="outlined" startIcon={<OpenInNewRounded />} href={urlImg} target="_blank" rel="noopener noreferrer" sx={{ borderRadius: 2, textTransform: 'none' }}>
                    Abrir
                  </Button>
                </Stack>
              </Paper>
            )}

            {urlMut.isError && <Alert severity="error" sx={{ borderRadius: 2 }}>No se pudo generar el QR. Revisa la URL.</Alert>}
          </Stack>
        ) : (
          <Stack spacing={2}>
            <Autocomplete
              options={stores}
              loading={storesLoading}
              value={store}
              onChange={(_, v) => setStore(v)}
              inputValue={storeTerm}
              onInputChange={(_, v, reason) => { if (reason !== 'reset') setStoreTerm(v); }}
              filterOptions={(x) => x}
              noOptionsText={storeTerm.trim().length < 2 ? 'Escribi al menos 2 letras...' : 'Sin resultados'}
              getOptionLabel={(o) => o.name || ''}
              isOptionEqualToValue={(o, v) => o._id === v._id}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Tienda"
                  size="small"
                  placeholder="Buscar tienda..."
                  InputProps={{
                    ...params.InputProps,
                    endAdornment: (
                      <>
                        {storesLoading ? <CircularProgress size={16} /> : null}
                        {params.InputProps.endAdornment}
                      </>
                    ),
                  }}
                />
              )}
            />
            <Alert severity="info" sx={{ borderRadius: 2, py: 0 }}>
              Genera el QR genérico de la tienda y, si tiene un sorteo activo, también su QR de opt-in.
            </Alert>
            {storeMut.isError && <Alert severity="error" sx={{ borderRadius: 2 }}>No se pudo generar el QR de la tienda.</Alert>}
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={handleClose} sx={{ borderRadius: 2, textTransform: 'none' }}>
          Cerrar
        </Button>
        {mode === 'url' ? (
          <Button
            variant="contained"
            disabled={!validUrl || urlMut.isPending}
            startIcon={urlMut.isPending ? <CircularProgress size={14} color="inherit" /> : <QrCode2Rounded />}
            onClick={() => urlMut.mutate()}
            sx={{ borderRadius: 2, textTransform: 'none' }}
          >
            {urlMut.isPending ? 'Generando...' : 'Generar'}
          </Button>
        ) : (
          <Button
            variant="contained"
            disabled={!store || storeMut.isPending}
            startIcon={storeMut.isPending ? <CircularProgress size={14} color="inherit" /> : <QrCode2Rounded />}
            onClick={() => store && storeMut.mutate(store._id)}
            sx={{ borderRadius: 2, textTransform: 'none' }}
          >
            {storeMut.isPending ? 'Generando...' : 'Generar'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

/* ─────────────────────────── Page */
/** Los guardados (tienda y sorteo) vienen del servidor; el resto se arma con cada tienda. */
type SavedKind = 'all' | 'store' | 'sweepstake';
const isLinkKind = (k: SavedKind | LinkQrKind): k is LinkQrKind => k in LINK_QR;

export default function QrManagementPage() {
  const theme = useTheme();
  const qc = useQueryClient();
  const [storeFilter, setStoreFilter] = useState<Store | null>(null);
  const [kind, setKind] = useState<SavedKind | LinkQrKind>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [snack, setSnack] = useState<{ open: boolean; msg: string }>({ open: false, msg: '' });

  // Busqueda server-side: antes traia el catalogo completo de tiendas.
  const [storeTerm, setStoreTerm] = useState('');
  const { options: stores, loading: storesLoading } = useStoreSearch(storeTerm);

  const {
    data: qrResp,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['qr-list', storeFilter?._id ?? 'all', kind],
    queryFn: () => listQrs({ store: storeFilter?._id, kind: isLinkKind(kind) ? 'all' : kind }),
    enabled: !isLinkKind(kind),
  });

  const items = qrResp?.data ?? [];
  const gradient =
    theme.palette.mode === 'dark'
      ? `linear-gradient(135deg, ${alpha(theme.palette.primary.dark, 0.9)} 0%, ${alpha(theme.palette.primary.main, 0.65)} 100%)`
      : `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 100%)`;

  const onCreated = (msg: string) => {
    setSnack({ open: true, msg });
    qc.invalidateQueries({ queryKey: ['qr-list'] });
  };

  const headerCount = useMemo(() => (qrResp ? `${qrResp.total} códigos` : ''), [qrResp]);

  return (
    <Box sx={{ width: 1, p: { xs: 2, md: 3 } }}>
      {/* Header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="space-between"
        gap={1.5}
        mb={3}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2.5,
              background: gradient,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'common.white',
            }}
          >
            <QrCodeRounded />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight={800} lineHeight={1.2}>
              Códigos QR
            </Typography>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
              {isLinkKind(kind) ? 'Un código por tienda' : isLoading ? 'Cargando...' : `Tienda y sorteo · ${headerCount}`}
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center">
          <Tooltip title="Refrescar">
            <span>
              <IconButton
                onClick={() => (isLinkKind(kind) ? qc.invalidateQueries({ queryKey: [kind === 'linktree' ? 'linktree-short-links' : 'stores'] }) : refetch())}
                disabled={isFetching}
                sx={{ bgcolor: alpha(theme.palette.primary.main, 0.06), '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.12) } }}
              >
                {isFetching ? <CircularProgress size={20} /> : <RefreshRounded />}
              </IconButton>
            </span>
          </Tooltip>
          <Button variant="contained" startIcon={<AddRounded />} onClick={() => setCreateOpen(true)} sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, background: gradient }}>
            Crear QR
          </Button>
        </Stack>
      </Stack>

      <Tabs
        value={kind}
        onChange={(_, v) => setKind(v)}
        variant="scrollable"
        allowScrollButtonsMobile
        aria-label="Tipo de código QR"
        sx={{ mb: 2.5, borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab value="all" label="Generados" sx={{ textTransform: 'none' }} />
        <Tab value="store" label="Tienda" sx={{ textTransform: 'none' }} />
        <Tab value="sweepstake" label="Sorteo" sx={{ textTransform: 'none' }} />
        {(Object.keys(LINK_QR) as LinkQrKind[]).map((k) => (
          <Tab key={k} value={k} label={LINK_QR[k].label} sx={{ textTransform: 'none' }} />
        ))}
      </Tabs>

      {/* Filters */}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', sm: 'center' }} mb={3}>
        <Autocomplete
          sx={{ minWidth: { sm: 320 }, flex: { xs: 1, sm: 'unset' } }}
          options={stores}
          loading={storesLoading}
          value={storeFilter}
          onChange={(_, v) => setStoreFilter(v)}
          inputValue={storeTerm}
          onInputChange={(_, v, reason) => { if (reason !== 'reset') setStoreTerm(v); }}
          filterOptions={(x) => x}
          noOptionsText={storeTerm.trim().length < 2 ? 'Escribi al menos 2 letras...' : 'Sin resultados'}
          getOptionLabel={(o) => o.name || ''}
          isOptionEqualToValue={(o, v) => o._id === v._id}
          renderInput={(params) => (
            <TextField
              {...params}
              size="small"
              label="Filtrar por tienda"
              placeholder="Todas las tiendas"
              InputProps={{
                ...params.InputProps,
                endAdornment: (
                  <>
                    {storesLoading ? <CircularProgress size={16} /> : null}
                    {params.InputProps.endAdornment}
                  </>
                ),
              }}
            />
          )}
        />
      </Stack>

      {/* Content */}
      {isLinkKind(kind) ? (
        <LinkQrGrid key={kind} kind={kind} storeId={storeFilter?._id} />
      ) : isError ? (
        <Alert severity="error" sx={{ borderRadius: 2 }}>
          No se pudieron cargar los códigos QR.
        </Alert>
      ) : isLoading ? (
        <QrCardGrid>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rounded" height={360} sx={{ borderRadius: '18px' }} />
          ))}
        </QrCardGrid>
      ) : items.length === 0 ? (
        <Paper variant="outlined" sx={{ borderRadius: 3, py: 8, textAlign: 'center' }}>
          <QrCode2Rounded sx={{ fontSize: 56, color: 'text.disabled', opacity: 0.35, mb: 1.5 }} />
          <Typography variant="subtitle1" color="text.secondary" gutterBottom>
            {storeFilter ? 'Esta tienda no tiene códigos QR' : 'Aún no hay códigos QR'}
          </Typography>
          <Button variant="outlined" startIcon={<AddRounded />} onClick={() => setCreateOpen(true)} sx={{ borderRadius: 2, textTransform: 'none', mt: 1 }}>
            Crear el primero
          </Button>
        </Paper>
      ) : (
        <QrCardGrid>
          {items.map((item) => (
            <SavedQrCard key={`${item.kind}-${item._id}`} item={item} showKind={kind === 'all'} />
          ))}
        </QrCardGrid>
      )}

      <CreateQrDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={onCreated}
      />

      <Snackbar
        open={snack.open}
        autoHideDuration={3500}
        onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity="success" variant="filled" sx={{ width: '100%' }} onClose={() => setSnack((s) => ({ ...s, open: false }))}>
          {snack.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}
