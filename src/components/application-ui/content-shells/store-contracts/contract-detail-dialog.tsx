'use client';

import {
  formatDate,
  formatMoney,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/utils/billingFormatters';
import {
  Field,
  FieldGrid,
  kitButton,
  PANEL,
  panelDivider,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { StoreContract } from '@/services/store.service';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import {
  alpha,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  IconButton,
  Tooltip,
  Typography,
  type Theme,
} from '@mui/material';
import type { ReactNode } from 'react';
import { contractTotal, sourceLabel, statusMeta, tabletsCost, tabletTypeLabel } from './constants';

const TITLE_ID = 'contract-detail-title';

/** Un grupo de datos del contrato: su nombre en una franja tenue y la rejilla debajo. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box component="section">
      <Typography
        component="h3"
        sx={{
          m: 0,
          px: 2.25,
          py: 1,
          fontSize: 13,
          fontWeight: 700,
          bgcolor: (t: Theme) => alpha(t.palette.text.primary, 0.03),
          borderBlock: (t: Theme) => `1px solid ${panelDivider(t)}`,
        }}
      >
        {title}
      </Typography>
      {children}
    </Box>
  );
}

type Props = {
  contract: StoreContract;
  onClose: () => void;
};

/** Todo lo que dice un contrato, sólo para leer. Se monta sólo abierto. */
export default function ContractDetailDialog({ contract, onClose }: Props) {
  const status = statusMeta(contract.status);
  const tablets = tabletsCost(contract);

  return (
    <Dialog
      open
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby={TITLE_ID}
      PaperProps={{ sx: { borderRadius: `${PANEL.radiusCard}px`, backgroundImage: 'none' } }}
    >
      {/* Un Box y no DialogTitle: ése se queda con el id y el nombre del diálogo
          sería toda la cabecera, botón de cerrar incluido. */}
      <Box sx={{ px: 2.25, py: 1.75, display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            id={TITLE_ID}
            component="h2"
            sx={{ m: 0, fontSize: 16, fontWeight: 700, lineHeight: 1.3, overflowWrap: 'anywhere' }}
          >
            {contract.storeName}
          </Typography>
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>Detalle del contrato</Typography>
        </Box>
        <StatusPill
          label={status.label}
          tone={status.tone}
        />
        <Tooltip title="Cerrar">
          <IconButton
            size="small"
            aria-label="Cerrar"
            onClick={onClose}
          >
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      <DialogContent sx={{ p: 0 }}>
        <Section title="Tienda">
          <FieldGrid min={170}>
            <Field
              label="Dirección"
              value={contract.address}
              span={2}
            />
            <Field
              label="Teléfono"
              value={contract.phone}
            />
            <Field
              label="Correo"
              value={contract.email}
            />
          </FieldGrid>
        </Section>

        <Section title="Equipo">
          <FieldGrid min={170}>
            <Field
              label="Cajas registradoras"
              value={contract.cashRegisters}
            />
            <Field
              label="Tipo de tableta"
              value={tabletTypeLabel(contract.tabletType)}
            />
            {contract.tabletType !== 'none' && (
              <Field
                label="Cantidad de tabletas"
                value={contract.tabletCount}
              />
            )}
            <Field
              label="Impresoras"
              value={contract.hasPrinters ? contract.printerCount : 'No lleva'}
            />
          </FieldGrid>
        </Section>

        <Section title="Costos">
          <FieldGrid min={170}>
            <Field
              label="Instalación"
              value={formatMoney(contract.installationCost)}
            />
            {tablets > 0 && (
              <Field
                label={`Tabletas (${contract.tabletCount} × ${formatMoney(contract.tabletCostEach)})`}
                value={formatMoney(tablets)}
              />
            )}
            <Field label="Total">
              <Typography sx={{ fontSize: 16, fontWeight: 700, color: 'primary.main' }}>
                {formatMoney(contractTotal(contract))}
              </Typography>
            </Field>
          </FieldGrid>
        </Section>

        {contract.notes && (
          <Section title="Notas">
            <Typography
              sx={{ px: 2.25, py: 1.75, fontSize: 13.5, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}
            >
              {contract.notes}
            </Typography>
          </Section>
        )}

        <Section title="Registro">
          <FieldGrid min={170}>
            {contract.createdBy?.name && (
              <Field
                label="Lo registró"
                value={`${contract.createdBy.name} (${contract.createdBy.email})`}
                span={2}
              />
            )}
            <Field
              label="Origen"
              value={sourceLabel(contract.source)}
            />
            <Field
              label="Fecha de registro"
              value={formatDate(contract.createdAt)}
            />
            <Field
              label="Último cambio"
              value={formatDate(contract.updatedAt)}
            />
          </FieldGrid>
        </Section>
      </DialogContent>

      <DialogActions
        sx={{ px: 2.25, py: 1.5, borderTop: (t: Theme) => `1px solid ${panelDivider(t)}` }}
      >
        <Button
          onClick={onClose}
          sx={kitButton.outline}
        >
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
