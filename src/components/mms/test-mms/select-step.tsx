'use client';

import { alertSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import { Segmented } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { useCustomerSearch } from '@/hooks/useMmsTest';
import type { Customer } from '@/services/customerService';
import {
  Alert,
  Autocomplete,
  Avatar,
  Box,
  Chip,
  CircularProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { numbersLabel, recipientLabel, type TestFlow, type TestProduct } from './shared';

const FLOWS: ReadonlyArray<{ value: TestFlow; label: string }> = [
  { value: 'prercs', label: 'Lista de ofertas (Pre-RCS)' },
  { value: 'rcs', label: 'Experiencia completa (RCS)' },
];

type Props = {
  storeName: string;
  products: TestProduct[];
  flow: TestFlow;
  selected: Customer[];
  search: ReturnType<typeof useCustomerSearch>;
  error: string;
  onFlowChange: (flow: TestFlow) => void;
  onSelectedChange: (customers: Customer[]) => void;
};

function productSummary(products: TestProduct[]) {
  const names = products
    .slice(0, 3)
    .map((p) => p.name)
    .join(', ');
  return products.length > 3 ? `${names} y ${products.length - 3} más` : names;
}

/** Primer paso de la prueba: a quién se le envía y qué página abre el link. */
export default function SelectStep({
  storeName,
  products,
  flow,
  selected,
  search,
  error,
  onFlowChange,
  onSelectedChange,
}: Props) {
  const count = products.length;
  return (
    <Stack gap={2}>
      <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
        Elige a quién enviarle la prueba. Cada número recibe un mensaje con{' '}
        {count === 1 ? '1 oferta' : `${count} ofertas`} de <strong>{storeName}</strong>.
      </Typography>

      <Box>
        <Typography sx={{ mb: 0.75, fontSize: 12.5, fontWeight: 600 }}>
          ¿Qué abre el link del mensaje?
        </Typography>
        <Segmented
          ariaLabel="Qué abre el link del mensaje"
          value={flow}
          onChange={onFlowChange}
          options={FLOWS}
        />
      </Box>

      <Autocomplete
        multiple
        value={selected}
        onChange={(_event, customers) => onSelectedChange(customers)}
        // El número COMPLETO en cada chip, con su × para quitarlo.
        renderTags={(value, getTagProps) =>
          value.map((option, index) => (
            <Chip
              {...getTagProps({ index })}
              key={option.phoneNumber}
              size="small"
              label={recipientLabel(option)}
            />
          ))
        }
        options={search.customers}
        loading={search.loading}
        getOptionLabel={(option) => `${option.phoneNumber} — ${option.firstName || 'Sin nombre'}`}
        isOptionEqualToValue={(a, b) => a.phoneNumber === b.phoneNumber}
        filterSelectedOptions
        inputValue={search.search}
        onInputChange={(_event, value, reason) => {
          // Al elegir una opción MUI limpia el campo; conservar lo escrito permite seguir
          // agregando números sin volver a teclear.
          if (reason !== 'reset') search.setSearch(value);
        }}
        noOptionsText="No hay clientes con ese dato"
        loadingText="Buscando…"
        renderOption={(props, option) => {
          const { key, ...rest } = props as typeof props & { key?: string };
          return (
            <Box
              component="li"
              key={key || option.phoneNumber}
              {...rest}
              sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1 }}
            >
              <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: 13, fontWeight: 700 }}>
                {(option.firstName?.[0] || '?').toUpperCase()}
              </Avatar>
              <Box>
                <Typography sx={{ fontWeight: 600, fontSize: 14 }}>{option.phoneNumber}</Typography>
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                  {option.firstName || 'Sin nombre'}
                </Typography>
              </Box>
            </Box>
          );
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Clientes que reciben la prueba"
            placeholder="Busca por teléfono o por nombre…"
            InputLabelProps={{ ...params.InputLabelProps, shrink: true }}
            InputProps={{
              ...params.InputProps,
              endAdornment: (
                <>
                  {search.loading ? (
                    <CircularProgress
                      size={18}
                      aria-label="Buscando"
                    />
                  ) : null}
                  {params.InputProps.endAdornment}
                </>
              ),
            }}
          />
        )}
      />

      {selected.length === 1 && (
        <Alert
          severity="success"
          sx={alertSx}
        >
          {count
            ? `Se va a crear una lista de compras con ${count} productos: ${productSummary(products)}.`
            : 'Se enviará el link de la tienda sin lista armada (este circular no tiene ofertas).'}
        </Alert>
      )}
      {selected.length > 1 && (
        <Alert
          severity="success"
          sx={alertSx}
        >
          Se enviará a <strong>{numbersLabel(selected.length)}</strong>: cada uno con su lista y su
          link ({count} productos).
        </Alert>
      )}

      {error && (
        <Alert
          severity="error"
          sx={alertSx}
        >
          {error}
        </Alert>
      )}
    </Stack>
  );
}
