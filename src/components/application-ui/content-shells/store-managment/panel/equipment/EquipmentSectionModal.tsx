'use client';

import * as React from 'react';
import {
  alpha, Box, Button, Checkbox, CircularProgress, Dialog, DialogContent, IconButton, Paper,
  Stack, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import {
  AddRounded, CloseRounded, Inventory2Outlined, PrintRounded, RemoveRounded,
} from '@mui/icons-material';
import { useController, useForm, useWatch, type Control } from 'react-hook-form';
import type { InventorySection } from './equipment-catalog';
import { rowsTotal, SECTION_LABEL, type InventoryRow } from './equipment-inventory';

interface FormValues {
  rows: InventoryRow[];
}

const SECTION_META = {
  printers: { Icon: PrintRounded, desc: 'Impresoras térmicas asignadas a la tienda', role: 'info' },
  materials: { Icon: Inventory2Outlined, desc: 'Posters, ánforas, stands y servicios', role: 'success' },
} as const;

const money = (value: number) => `$${value.toLocaleString('es')}`;

/* ── Qty Stepper ─────────────────────────────────────────── */
function QtyStepper({
  value, onChange, min = 0, max = 99,
}: { value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  const theme = useTheme();
  const buttonSx = {
    width: 30, height: 30, borderRadius: 1.5,
    border: `1px solid ${theme.palette.divider}`,
    '&:hover:not(:disabled)': { bgcolor: alpha(theme.palette.primary.main, 0.08) },
  };
  return (
    <Stack direction="row"
alignItems="center"
spacing={0.5}
flexShrink={0}>
      <IconButton size="small"
onClick={() => onChange(Math.max(min, value - 1))}
disabled={value <= min}
sx={buttonSx}
aria-label="Quitar uno">
        <RemoveRounded sx={{ fontSize: 14 }} />
      </IconButton>
      <Typography variant="body2"
fontWeight={700}
sx={{ minWidth: 26, textAlign: 'center' }}>
        {value}
      </Typography>
      <IconButton size="small"
onClick={() => onChange(Math.min(max, value + 1))}
disabled={value >= max}
sx={buttonSx}
aria-label="Agregar uno">
        <AddRounded sx={{ fontSize: 14 }} />
      </IconButton>
    </Stack>
  );
}

/* ── Fila de impresora: foto + cantidad ──────────────────── */
function PrinterRow({ control, index, row, accent }: {
  control: Control<FormValues>; index: number; row: InventoryRow; accent: string;
}) {
  const theme = useTheme();
  const { field } = useController({ control, name: `rows.${index}.qty` });
  const [imgErr, setImgErr] = React.useState(false);
  const qty = field.value;

  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 2.5,
        overflow: 'hidden',
        borderColor: qty > 0 ? alpha(accent, 0.45) : theme.palette.divider,
        bgcolor: qty > 0 ? alpha(accent, 0.02) : 'transparent',
        transition: 'border-color 0.2s, background 0.2s',
      }}
    >
      <Stack direction="row"
alignItems="center"
p={1.5}
spacing={1.5}>
        <Box
          sx={{
            width: 68, height: 68, borderRadius: 2, overflow: 'hidden', flexShrink: 0,
            bgcolor: theme.palette.mode === 'dark' ? alpha(theme.palette.common.white, 0.06) : 'grey.50',
            border: `1px solid ${theme.palette.divider}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          {row.image && !imgErr ? (
            <Box
              component="img"
              src={row.image}
              alt={row.name}
              onError={() => setImgErr(true)}
              sx={{ width: '100%', height: '100%', objectFit: 'contain', p: 0.75 }}
            />
          ) : (
            <PrintRounded sx={{ fontSize: 30, color: 'text.disabled' }} />
          )}
        </Box>

        <Box flex={1}
minWidth={0}>
          <Typography variant="subtitle2"
fontWeight={700}
lineHeight={1.3}>{row.name}</Typography>
          {row.detail && (
            <Typography variant="caption"
color="text.secondary"
display="block">{row.detail}</Typography>
          )}
          <Typography variant="caption"
fontWeight={600}
sx={{ color: qty > 0 ? accent : 'text.disabled' }}>
            {money(row.price)} c/u
            {qty > 0 && (
              <Box component="span"
sx={{ ml: 0.75, color: accent }}>
                · {money(row.price * qty)} total
              </Box>
            )}
          </Typography>
        </Box>

        <QtyStepper value={qty}
onChange={field.onChange} />
      </Stack>
    </Paper>
  );
}

/* ── Fila de material: casilla + cantidad ────────────────── */
function MaterialRow({ control, index, row, accent }: {
  control: Control<FormValues>; index: number; row: InventoryRow; accent: string;
}) {
  const theme = useTheme();
  const { field: checked } = useController({ control, name: `rows.${index}.checked` });
  const { field: qty } = useController({ control, name: `rows.${index}.qty` });

  const toggle = () => {
    const next = !checked.value;
    checked.onChange(next);
    if (next && qty.value < 1) qty.onChange(1);
  };

  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 2, overflow: 'hidden',
        borderColor: checked.value ? alpha(accent, 0.45) : theme.palette.divider,
        bgcolor: checked.value ? alpha(accent, 0.025) : 'transparent',
        transition: 'all 0.18s',
      }}
    >
      <Stack direction="row"
alignItems="center"
px={1.25}
py={1}
spacing={0.75}>
        <Checkbox
          size="small"
          checked={checked.value}
          onChange={toggle}
          inputProps={{ 'aria-label': row.name }}
          sx={{ p: 0.5, flexShrink: 0, color: alpha(accent, 0.4), '&.Mui-checked': { color: accent } }}
        />
        <Box flex={1}
minWidth={0}>
          <Typography variant="body2"
fontWeight={checked.value ? 700 : 400}
noWrap>
            {row.name}
          </Typography>
          <Typography variant="caption"
color="text.disabled"
noWrap>
            {row.detail} · {money(row.price)}
          </Typography>
        </Box>
        {checked.value && (
          <Stack direction="row"
alignItems="center"
spacing={1}
flexShrink={0}>
            <QtyStepper value={qty.value}
min={1}
onChange={qty.onChange} />
            <Typography variant="caption"
fontWeight={600}
sx={{ color: accent, minWidth: 52, textAlign: 'right' }}>
              {money(qty.value * row.price)}
            </Typography>
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}

/** Observa las filas acá abajo para que el total no repinte todo el formulario. */
function SectionTotal({ control, section, accent }: {
  control: Control<FormValues>; section: InventorySection; accent: string;
}) {
  const rows = useWatch({ control, name: 'rows' });
  return (
    <Box>
      <Typography variant="caption"
color="text.secondary"
display="block"
lineHeight={1.2}>
        Total sección
      </Typography>
      <Typography variant="h6"
fontWeight={800}
sx={{ color: accent, lineHeight: 1.3 }}>
        {money(rowsTotal(section, rows))}
      </Typography>
    </Box>
  );
}

export interface EquipmentSectionModalProps {
  section: InventorySection;
  /** Catálogo + lo guardado. Se toma una vez: el diálogo se monta al abrir. */
  defaultRows: InventoryRow[];
  saving: boolean;
  onSubmit: (rows: InventoryRow[]) => void;
  onClose: () => void;
}

/**
 * Formulario de una sección del inventario. Es dueño de su estado (react-hook-form):
 * el panel sólo recibe las filas en `onSubmit`.
 */
export function EquipmentSectionModal({
  section, defaultRows, saving, onSubmit, onClose,
}: EquipmentSectionModalProps) {
  const theme = useTheme();
  const smUp = useMediaQuery(theme.breakpoints.up('sm'));
  const { control, handleSubmit } = useForm<FormValues>({ defaultValues: { rows: defaultRows } });

  const { Icon, desc, role } = SECTION_META[section];
  const accent = theme.palette[role].main;
  const gradient = `linear-gradient(135deg, ${theme.palette[role].dark}, ${accent})`;
  const onWhite = (amount: number) => alpha(theme.palette.common.white, amount);
  const Row = section === 'printers' ? PrinterRow : MaterialRow;

  return (
    <Dialog
      open
      onClose={saving ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      fullScreen={!smUp}
      PaperProps={{
        component: 'form',
        // Sólo cantidad y casilla se editan; el resto de la fila sale de `defaultRows`.
        onSubmit: handleSubmit((values) =>
          onSubmit(defaultRows.map((row, i) => ({ ...row, qty: values.rows[i].qty, checked: values.rows[i].checked })))
        ),
        sx: { borderRadius: smUp ? 3 : 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' },
      }}
    >
      <Box sx={{ background: gradient, px: 2.5, py: 2, flexShrink: 0 }}>
        <Stack direction="row"
alignItems="center"
spacing={1.5}>
          <Box
            sx={{
              width: 46, height: 46, borderRadius: 2,
              bgcolor: onWhite(0.18), backdropFilter: 'blur(4px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'common.white', flexShrink: 0,
            }}
          >
            <Icon sx={{ fontSize: 22 }} />
          </Box>
          <Box flex={1}
minWidth={0}>
            <Typography variant="subtitle1"
fontWeight={800}
color="common.white"
lineHeight={1.2}>
              {SECTION_LABEL[section]}
            </Typography>
            <Typography variant="caption"
sx={{ color: onWhite(0.75) }}>
              {desc}
            </Typography>
          </Box>
          <IconButton
            onClick={onClose}
            disabled={saving}
            size="small"
            aria-label="Cerrar"
            sx={{ color: onWhite(0.85), '&:hover': { bgcolor: onWhite(0.12) } }}
          >
            <CloseRounded />
          </IconButton>
        </Stack>
      </Box>

      <DialogContent sx={{ p: 2.5, flex: 1, overflowY: 'auto' }}>
        <Stack spacing={section === 'printers' ? 2 : 1}>
          {defaultRows.map((row, index) => (
            <Row key={row.id}
control={control}
index={index}
row={row}
accent={accent} />
          ))}
        </Stack>
      </DialogContent>

      <Box
        sx={{
          px: 2.5, py: 2, flexShrink: 0,
          borderTop: `1px solid ${theme.palette.divider}`,
          bgcolor: alpha(accent, 0.03),
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2,
        }}
      >
        <SectionTotal control={control}
section={section}
accent={accent} />
        <Stack direction="row"
spacing={1}
flexShrink={0}>
          <Button onClick={onClose}
disabled={saving}
sx={{ borderRadius: 2, textTransform: 'none' }}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={saving}
            startIcon={saving ? <CircularProgress size={14}
color="inherit" /> : null}
            sx={{
              borderRadius: 2, textTransform: 'none',
              background: gradient,
              '&:hover': { background: gradient, filter: 'brightness(1.07)' },
            }}
          >
            {saving ? 'Guardando…' : 'Guardar'}
          </Button>
        </Stack>
      </Box>
    </Dialog>
  );
}
