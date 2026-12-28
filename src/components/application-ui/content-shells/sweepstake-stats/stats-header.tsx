'use client';

import {
  kitButton,
  PageHeader,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { Sweepstakes } from '@/services/sweepstakes.service';
import { Box, Button } from '@mui/material';
import Link from 'next/link';
import { routes } from 'src/router/routes';
import { datesText, statusInfo } from './constants';

type Props = {
  sweepstakeId: string;
  sweepstake?: Sweepstakes;
  loading: boolean;
  exporting: boolean;
  onExport: () => void;
};

/** Volver a la lista, nombre del sorteo, cómo va, y lo que se puede hacer con él. */
export function StatsHeader({ sweepstakeId, sweepstake, loading, exporting, onExport }: Props) {
  const status = statusInfo(sweepstake?.status);

  return (
    <Box>
      <Button
        component={Link}
        href={routes.admin.management.sweepstakes.listing}
        color="inherit"
        sx={{
          ml: -1,
          px: 1,
          minWidth: 0,
          fontSize: 13,
          fontWeight: 600,
          textTransform: 'none',
          color: 'text.secondary',
        }}
      >
        ‹ Sorteos
      </Button>
      <PageHeader
        eyebrow="Sorteos"
        title={sweepstake?.name ?? (loading ? 'Cargando sorteo…' : 'Resultados del sorteo')}
        description={
          <Box
            component="span"
            sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}
          >
            {sweepstake && (
              <>
                <StatusPill
                  label={status.label}
                  tone={status.tone}
                  // El punto es un <div>, que no puede ir dentro del párrafo de la cabecera.
                  dot={false}
                />
                {datesText(sweepstake.startDate, sweepstake.endDate)}.
              </>
            )}{' '}
            Mira cuánta gente se registró y en qué tiendas.
          </Box>
        }
        actions={
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            <Button
              component={Link}
              href={`/admin/management/sweepstakes/${sweepstakeId}/checklist`}
              sx={kitButton.outline}
            >
              Editar sorteo
            </Button>
            <Button
              component="a"
              href={`/sweepstakes/${sweepstakeId}/draw`}
              target="_blank"
              rel="noopener noreferrer"
              sx={kitButton.outline}
            >
              Elegir ganador
            </Button>
            <Button
              onClick={onExport}
              disabled={exporting}
              sx={kitButton.primary}
            >
              {exporting ? 'Descargando…' : 'Descargar en Excel'}
            </Button>
          </Box>
        }
      />
    </Box>
  );
}
