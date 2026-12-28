'use client';

/**
 * Renglón de arriba de «Próximo»: buscador y cuántos productos entran nuevos o sólo cambian
 * de precio. Sin tarjeta propia: el diseño abre directo con lo que sale.
 */
import { StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { InputAdornment, Stack, TextField, Tooltip } from '@mui/material';

type Props = {
  query: string;
  onQueryChange: (q: string) => void;
  total: number;
  nNew: number;
  /** Store.flyerOnly (se cambia en Ajustes): aquí sólo sale lo de los flyers. */
  flyerOnly: boolean;
};

export default function UpcomingSummary({ query, onQueryChange, total, nNew, flyerOnly }: Props) {
  const same = total - nNew;
  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      alignItems="center"
      gap={1.25}
    >
      <TextField
        size="small"
        type="search"
        placeholder="Buscar producto…"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        sx={{
          width: { xs: '100%', sm: 260 },
          '& .MuiOutlinedInput-root': { borderRadius: '12px', bgcolor: 'background.paper' },
          '& input': { fontSize: 13.5 },
        }}
        inputProps={{ 'aria-label': 'Buscar producto' }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchRoundedIcon fontSize="small" />
            </InputAdornment>
          ),
        }}
      />
      {nNew > 0 && (
        <Tooltip title="No estaban en la lista: aparecen por primera vez ese día.">
          <span>
            <StatusPill
              tone="success"
              label={`${nNew} nuevo${nNew !== 1 ? 's' : ''}`}
            />
          </span>
        </Tooltip>
      )}
      {same > 0 && (
        <Tooltip title="Ya están en la lista de hoy: ese día sólo les cambia el precio.">
          <span>
            <StatusPill
              tone="info"
              label={`${same} ya ${same !== 1 ? 'están' : 'está'} en la lista`}
            />
          </span>
        </Tooltip>
      )}
      {flyerOnly && (
        <Tooltip title="El circular semanal no se está cargando: aquí salen sólo los productos de los flyers. Se cambia en Ajustes.">
          <span>
            <StatusPill label="Sólo flyer" />
          </span>
        </Tooltip>
      )}
    </Stack>
  );
}
