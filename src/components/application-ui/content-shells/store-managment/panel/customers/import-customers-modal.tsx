import { ExcelCustomerDropzone, type ParsedCustomer } from '@/components/shared/ExcelCustomerDropzone';
import CloseIcon from '@mui/icons-material/Close';
import {
  Alert,
  alpha,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  Typography,
  useTheme,
} from '@mui/material';
import type { FC } from 'react';
import { useState } from 'react';
import { useImportCustomers } from './use-import-customers';

interface ImportCustomersModalProps {
  onClose: () => void;
  storeId: string;
}

const n = (v: number) => v.toLocaleString('es-US');

function ResultTile({ value, label, role }: { value: number; label: string; role: 'success' | 'info' | 'error' }) {
  const theme = useTheme();
  return (
    <Box
      flex={1}
      sx={{
        bgcolor: alpha(theme.palette[role].main, 0.1),
        color: `${role}.dark`,
        p: 2,
        borderRadius: 2,
        textAlign: 'center',
      }}
    >
      <Typography sx={{ fontSize: 20, fontWeight: 700, lineHeight: 1.2 }}>{n(value)}</Typography>
      <Typography variant="body2"
fontWeight={500}>
        {label}
      </Typography>
    </Box>
  );
}

/**
 * Importa clientes desde Excel/CSV. El archivo se envía por lotes: si uno falla a medio
 * camino se muestra lo que sí entró y cuántas filas faltaron. Se monta sólo mientras está abierto.
 */
export const ImportCustomersModal: FC<ImportCustomersModalProps> = ({ onClose, storeId }) => {
  const [parsedCustomers, setParsedCustomers] = useState<ParsedCustomer[] | null>(null);
  const { importCustomers, progress, results, loading, reset } = useImportCustomers(storeId);

  const handleAnother = () => {
    reset();
    setParsedCustomers(null);
  };

  return (
    <Dialog open
onClose={loading ? undefined : onClose}
maxWidth="sm"
fullWidth>
      <DialogTitle sx={{ m: 0, p: 2 }}>
        Importar clientes
        <IconButton
          aria-label="Cerrar"
          onClick={onClose}
          sx={{ position: 'absolute', right: 8, top: 8, color: 'text.disabled' }}
          disabled={loading}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <Divider />

      <DialogContent sx={{ minHeight: 300 }}>
        {!results ? (
          <Box>
            <ExcelCustomerDropzone
              onExtracted={(data) => setParsedCustomers(data.length > 0 ? data : null)}
              isLoading={loading}
            />
            {loading && (
              <Box mt={3}>
                <LinearProgress variant="determinate"
value={progress}
sx={{ height: 6, borderRadius: 3 }} />
                <Typography variant="caption"
color="text.secondary"
display="block"
textAlign="right"
mt={0.5}>
                  Importando… {progress}%
                </Typography>
              </Box>
            )}
          </Box>
        ) : (
          <Box>
            <Typography variant="subtitle1"
fontWeight={600}
gutterBottom>
              Resumen de la importación
            </Typography>

            {results.interrupted && (
              <Alert severity="error"
sx={{ mb: 2 }}>
                <strong>La importación se cortó a la mitad.</strong> Se enviaron las primeras{' '}
                {n(results.interrupted.sent)} filas (ya están guardadas) y faltaron{' '}
                {n(results.interrupted.pending)}. Motivo: {results.interrupted.reason}. Puedes volver
                a importar el mismo archivo: los que ya entraron no se duplican.
              </Alert>
            )}

            <Box display="flex"
gap={2}
mb={3}>
              <ResultTile value={results.inserted}
label="Nuevos"
role="success" />
              <ResultTile value={results.updated}
label="Actualizados"
role="info" />
              <ResultTile value={results.failed}
label="Fallidos"
role="error" />
            </Box>

            {results.errors.length > 0 && (
              <>
                <Typography variant="subtitle2"
color="error"
gutterBottom>
                  Detalle de errores ({n(results.errors.length)} filas fallidas)
                </Typography>
                <Box
                  sx={{
                    width: '100%',
                    bgcolor: 'background.paper',
                    maxHeight: 200,
                    overflow: 'auto',
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 1,
                    p: 1,
                  }}
                >
                  <List dense
disablePadding>
                    {results.errors.map((err, index) => (
                      <ListItem key={`${err.row}-${index}`}
divider={index < results.errors.length - 1}>
                        <ListItemText
                          primary={`Fila ${err.row}: ${err.reason}`}
                          primaryTypographyProps={{ color: 'error', variant: 'body2' }}
                        />
                      </ListItem>
                    ))}
                  </List>
                </Box>
              </>
            )}
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose}
disabled={loading}
color="inherit">
          {results ? 'Cerrar' : 'Cancelar'}
        </Button>
        {results ? (
          <Button onClick={handleAnother}
variant="outlined"
color="primary">
            Importar otro archivo
          </Button>
        ) : (
          <Button
            onClick={() => parsedCustomers && importCustomers(parsedCustomers)}
            variant="contained"
            color="primary"
            disabled={!parsedCustomers?.length || loading}
          >
            {parsedCustomers?.length ? `Importar ${n(parsedCustomers.length)} clientes` : 'Importar clientes'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};
