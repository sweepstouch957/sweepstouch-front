import type { Promo } from '@/services/promo.service';
import { isVideoUrl } from '@/services/upload.service';
import { CalendarToday, CampaignOutlined, DeleteRounded, Edit } from '@mui/icons-material';
import {
  Avatar,
  Box,
  Card,
  Chip,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tooltip,
  Typography,
  alpha,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useState } from 'react';
import { tint, tintBorder } from '@/theme/semantic';
import { CATEGORY_KEY, formatPromoDate, promoTypeLabel } from './constants';
import { PromoCard } from './promo-card';
import { PromoPreviewDialog, type PromoPreview } from './promo-preview-dialog';
import { StatusBadge } from './status-badge';
import { useAdsT } from './use-ads-t';

/** El tipo vive en el service; se reexporta para quien ya lo importaba de aquí. */
export type { Promo };

interface Props {
  promos: Promo[];
  total: number;
  page: number;
  limit: number;
  idStore?: string;
  /** Hay filtros puestos: una lista vacía es "nada coincide", no "aún no hay anuncios". */
  hasFilters?: boolean;
  onChangePage: (page: number) => void;
  onChangeLimit: (limit: number) => void;
  onEdit: (promo: Promo) => void;
  onDelete: (id: string) => void;
}

export const PromoResults = ({
  promos,
  total,
  page,
  limit,
  idStore,
  hasFilters,
  onChangePage,
  onChangeLimit,
  onEdit,
  onDelete,
}: Props) => {
  const t = useAdsT();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  // Debajo de md la tabla de 7 columnas no se lee: se cambia por tarjetas.
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [preview, setPreview] = useState<PromoPreview | null>(null);
  const handlePreview = (url: string, title: string) => setPreview({ url, title });

  // Tienda (sólo en el listado general) + anuncio, categoría, tipo, estado, vigencia y acciones.
  const columnCount = idStore ? 6 : 7;
  const emptyTitle = t(hasFilters ? 'No ads match the filters' : 'No ads found');
  const emptyHint = t(hasFilters ? 'Try clearing the filters' : 'Create your first ad to get started');
  const paginationLabels = {
    labelRowsPerPage: t('Rows per page'),
    labelDisplayedRows: ({ from, to, count }: { from: number; to: number; count: number }) =>
      `${from}–${to} de ${count}`,
  };

  const headerBg = alpha(
    isDark ? theme.palette.common.white : theme.palette.common.black,
    isDark ? 0.03 : 0.025
  );

  return (
    <>
      {isMobile ? (
        <Stack spacing={1.5}>
          {promos.map((promo) => (
            <PromoCard
              key={promo._id}
              promo={promo}
              showStore={!idStore}
              onEdit={onEdit}
              onDelete={onDelete}
              onPreview={handlePreview}
            />
          ))}

          {promos.length === 0 && (
            <Card
              elevation={0}
              sx={{
                border: '1px dashed',
                borderColor: 'divider',
                borderRadius: 3,
                py: 6,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 1,
              }}
            >
              <CampaignOutlined sx={{ fontSize: 30, color: 'text.disabled' }} />
              <Typography fontWeight={600}
color="text.secondary">
                {emptyTitle}
              </Typography>
              <Typography variant="body2"
color="text.disabled">
                {emptyHint}
              </Typography>
            </Card>
          )}

          <TablePagination
            component="div"
            count={total}
            page={page - 1}
            onPageChange={(_, newPage) => onChangePage(newPage + 1)}
            rowsPerPage={limit}
            onRowsPerPageChange={(e) => onChangeLimit(parseInt(e.target.value, 10))}
            rowsPerPageOptions={[5, 10, 15, 20]}
            labelDisplayedRows={paginationLabels.labelDisplayedRows}
            labelRowsPerPage=""
            sx={{ '& .MuiTablePagination-toolbar': { px: 0, flexWrap: 'wrap' } }}
          />
        </Stack>
      ) : (
      <Card
        elevation={0}
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          overflow: 'hidden',
        }}
      >
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow
                sx={{
                  bgcolor: headerBg,
                  '& .MuiTableCell-head': {
                    fontWeight: 700,
                    fontSize: '0.72rem',
                    letterSpacing: 0.6,
                    textTransform: 'uppercase',
                    color: 'text.secondary',
                    py: 1.75,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    whiteSpace: 'nowrap',
                  },
                }}
              >
                {!idStore && <TableCell>{t('Store')}</TableCell>}
                <TableCell>{t('Ad')}</TableCell>
                <TableCell>{t('Category')}</TableCell>
                <TableCell>{t('Type')}</TableCell>
                <TableCell>{t('Status')}</TableCell>
                <TableCell>{t('Duration')}</TableCell>
                <TableCell align="center">{t('Actions')}</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {promos.map((promo) => (
                <TableRow
                  key={promo._id}
                  hover
                  sx={{
                    transition: 'background-color 0.15s ease',
                    '&:last-child td, &:last-child th': { border: 0 },
                  }}
                >
                  {/* Store */}
                  {!idStore && (
                    <TableCell>
                      <Box
                        display="flex"
                        alignItems="center"
                        gap={1.25}
                        sx={{
                          cursor: 'pointer',
                          width: 'fit-content',
                          '&:hover .store-name': { color: 'primary.main' },
                        }}
                        onClick={() => {
                          if (promo.storeId?._id) {
                            window.open(
                              `/admin/management/stores/edit/${promo.storeId._id}`,
                              '_blank',
                            );
                          }
                        }}
                      >
                        <Avatar
                          src={promo.storeId?.image || ''}
                          sx={{
                            width: 34,
                            height: 34,
                            border: '1px solid',
                            borderColor: 'divider',
                          }}
                          alt={promo.storeId?.name || ''}
                        />
                        <Typography
                          className="store-name"
                          variant="body2"
                          fontWeight={500}
                          sx={{ transition: 'color 0.15s ease' }}
                        >
                          {promo?.genericType !== 'root'
                            ? promo.storeId?.name
                            : t('Generic')}
                        </Typography>
                      </Box>
                    </TableCell>
                  )}

                  {/* Ad info */}
                  <TableCell sx={{ maxWidth: 240 }}>
                    <Box
                      display="flex"
                      alignItems="center"
                      gap={1.5}
                    >
                      <Avatar
                        src={isVideoUrl(promo.imageMobile) ? undefined : promo.imageMobile}
                        variant="rounded"
                        sx={{
                          width: 52,
                          height: 52,
                          borderRadius: 2,
                          flexShrink: 0,
                          border: '1px solid',
                          borderColor: 'divider',
                          cursor: 'pointer',
                          transition: 'transform 0.15s ease, border-color 0.15s ease',
                          '&:hover': {
                            transform: 'scale(1.06)',
                            borderColor: tintBorder(theme, 'primary'),
                          },
                          '@media (prefers-reduced-motion: reduce)': {
                            transition: 'border-color 0.15s ease',
                            '&:hover': { transform: 'none' },
                          },
                        }}
                        onClick={() => handlePreview(promo.imageMobile, promo.title)}
                        imgProps={{
                          loading: 'lazy',
                          alt: promo.title || t('Ad image'),
                        }}
                      >
                        {isVideoUrl(promo.imageMobile) && (
                          <video
                            src={promo.imageMobile}
                            muted
                            playsInline
                            preload="metadata"
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        )}
                      </Avatar>
                      <Box minWidth={0}>
                        <Typography
                          variant="body2"
                          fontWeight={600}
                          noWrap
                          title={promo.title}
                        >
                          {promo.title || t('Untitled')}
                        </Typography>
                        {promo.sweepstakeId && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            noWrap
                            display="block"
                          >
                            {promo.sweepstakeId.name}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  </TableCell>

                  {/* Category */}
                  <TableCell>
                    <Chip
                      label={t(CATEGORY_KEY[promo.category] ?? 'Custom')}
                      size="small"
                      variant="outlined"
                      sx={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        height: 22,
                        borderRadius: 1,
                        ...(promo.category === 'custom'
                          ? {
                              borderColor: tintBorder(theme, 'primary', 0.5),
                              color: 'primary.main',
                              bgcolor: tint(theme, 'primary', 0.06),
                            }
                          : {
                              borderColor: tintBorder(theme, 'secondary', 0.4),
                              color: 'secondary.main',
                              bgcolor: tint(theme, 'secondary', 0.06),
                            }),
                      }}
                    />
                  </TableCell>

                  {/* Type */}
                  <TableCell>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 700,
                        letterSpacing: 0.5,
                        color: 'text.secondary',
                        textTransform: 'uppercase',
                      }}
                    >
                      {t(promoTypeLabel(promo.type))}
                    </Typography>
                  </TableCell>

                  {/* Status */}
                  <TableCell>
                    <StatusBadge status={promo.status} />
                  </TableCell>

                  {/* Duration */}
                  <TableCell sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    <Stack spacing={0.4}>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        display="flex"
                        alignItems="center"
                        gap={0.5}
                      >
                        <CalendarToday sx={{ fontSize: 10 }} />
                        {formatPromoDate(promo.startDate)}
                      </Typography>
                      <Typography
                        variant="caption"
                        color="text.disabled"
                        sx={{ pl: '14px' }}
                      >
                        → {formatPromoDate(promo.endDate)}
                      </Typography>
                    </Stack>
                  </TableCell>

                  {/* Actions */}
                  <TableCell align="center">
                    <Stack
                      direction="row"
                      spacing={0.5}
                      justifyContent="center"
                    >
                      <Tooltip
                        title={t('Edit')}
                        placement="top"
                      >
                        <IconButton
                          size="small"
                          onClick={() => onEdit(promo)}
                          aria-label={t('Edit ad')}
                          sx={{
                            color: 'text.disabled',
                            transition: 'all 0.15s ease',
                            '&:hover': {
                              color: 'primary.main',
                              bgcolor: tint(theme, 'primary', 0.08),
                            },
                          }}
                        >
                          <Edit sx={{ fontSize: 17 }} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip
                        title={t('Delete')}
                        placement="top"
                      >
                        <IconButton
                          size="small"
                          onClick={() => onDelete(promo._id)}
                          aria-label={t('Delete ad')}
                          sx={{
                            color: 'text.disabled',
                            transition: 'all 0.15s ease',
                            '&:hover': {
                              color: 'error.main',
                              bgcolor: tint(theme, 'error', 0.08),
                            },
                          }}
                        >
                          <DeleteRounded sx={{ fontSize: 17 }} />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}

              {/* Empty state */}
              {promos.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={columnCount}
                    align="center"
                    sx={{ py: 9, border: 0 }}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 1.5,
                      }}
                    >
                      <Box
                        sx={{
                          width: 64,
                          height: 64,
                          borderRadius: 3,
                          bgcolor: alpha(isDark ? theme.palette.common.white : theme.palette.common.black, 0.04),
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <CampaignOutlined sx={{ fontSize: 30, color: 'text.disabled' }} />
                      </Box>
                      <Typography fontWeight={600}
color="text.secondary">
                        {emptyTitle}
                      </Typography>
                      <Typography variant="body2"
color="text.disabled">
                        {emptyHint}
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Box
          sx={{
            borderTop: promos.length > 0 ? '1px solid' : 'none',
            borderColor: 'divider',
            px: 1,
          }}
        >
          <TablePagination
            component="div"
            count={total}
            page={page - 1}
            onPageChange={(_, newPage) => onChangePage(newPage + 1)}
            rowsPerPage={limit}
            onRowsPerPageChange={(e) => onChangeLimit(parseInt(e.target.value, 10))}
            rowsPerPageOptions={[5, 10, 15, 20]}
            {...paginationLabels}
          />
        </Box>
      </Card>
      )}

      <PromoPreviewDialog preview={preview}
onClose={() => setPreview(null)} />
    </>
  );
};
