'use client';

import RangePickerField, { type RangePickerValue } from '@/components/base/range-picker-field';
import { tint, tintBorder } from '@/theme/semantic';
import DownloadRounded from '@mui/icons-material/DownloadRounded';
import FilterAltRounded from '@mui/icons-material/FilterAltRounded';
import {
  alpha,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { METHOD_OPTIONS, type MethodFilter } from './constants';

interface Props {
  /** A qué se refieren los números: el sorteo activo o todos los de la tienda. */
  scopeLabel: string;
  dateRange: RangePickerValue;
  onDateRangeChange: (next: RangePickerValue) => void;
  method: MethodFilter;
  onMethodChange: (next: MethodFilter) => void;
  onExport: () => void;
  exporting: boolean;
}

export default function StatsFilterBar({
  scopeLabel,
  dateRange,
  onDateRangeChange,
  method,
  onMethodChange,
  onExport,
  exporting,
}: Props) {
  return (
    <Card
      variant="elevation"
      elevation={0}
      sx={{
        borderRadius: 3,
        mb: 3,
        border: '1px solid',
        borderColor: (t) => (t.palette.mode === 'dark' ? t.palette.divider : tintBorder(t, 'primary', 0.1)),
        bgcolor: (t) =>
          t.palette.mode === 'dark' ? alpha(t.palette.background.paper, 0.4) : tint(t, 'primary', 0.04),
      }}
    >
      <CardContent sx={{ p: '12px !important' }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={1.5}
          alignItems={{ xs: 'stretch', md: 'center' }}
        >
          <Stack direction="row"
alignItems="center"
spacing={1}
pl={0.5}>
            <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', color: 'primary.contrastText' }}>
              <FilterAltRounded fontSize="small" />
            </Avatar>
            <Box sx={{ display: { xs: 'block', md: 'none', lg: 'block' } }}>
              <Typography variant="subtitle2"
fontWeight={800}
color="text.primary"
lineHeight={1.2}>
                Filtros
              </Typography>
              <Typography variant="body2"
color="text.secondary"
sx={{ fontSize: 12 }}>
                {scopeLabel}
              </Typography>
            </Box>
          </Stack>

          <Divider orientation="vertical"
flexItem
sx={{ display: { xs: 'none', md: 'block' } }} />

          <RangePickerField
            label="Fechas del reporte"
            value={dateRange}
            onChange={onDateRangeChange}
            sx={{
              flex: { xs: '1 1 auto', md: 2 },
              minWidth: { md: 240 },
              bgcolor: 'background.paper',
              borderRadius: 1,
              '& .MuiOutlinedInput-root': { borderRadius: 2 },
            }}
          />

          <FormControl
            size="small"
            sx={{ flex: { xs: '1 1 auto', md: 1 }, minWidth: { md: 140 }, bgcolor: 'background.paper', borderRadius: 2 }}
          >
            <InputLabel sx={{ fontWeight: 600 }}>Método</InputLabel>
            <Select
              value={method}
              label="Método"
              onChange={(e) => onMethodChange(e.target.value as MethodFilter)}
              sx={{ borderRadius: 2 }}
            >
              <MenuItem value="all">Todos</MenuItem>
              {METHOD_OPTIONS.map((o) => (
                <MenuItem key={o.value}
value={o.value}>
                  {o.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Box flexGrow={1}
display={{ xs: 'none', lg: 'block' }} />

          <Tooltip title="Exportar los participantes del rango y método elegidos (CSV)">
            <span>
              <Button
                variant="contained"
                color="primary"
                disableElevation
                fullWidth
                startIcon={exporting ? <CircularProgress size={16}
color="inherit" /> : <DownloadRounded />}
                onClick={onExport}
                disabled={exporting}
                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, height: 40, px: 3, whiteSpace: 'nowrap' }}
              >
                Descargar CSV
              </Button>
            </span>
          </Tooltip>
        </Stack>
      </CardContent>
    </Card>
  );
}
