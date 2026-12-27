'use client';

import {
  ShowMoreButton,
  useShowMore,
} from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import {
  EmptyBlock,
  kitButton,
  PageHeader,
  PanelCard,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { useConfirm } from '@/components/base/confirm';
import { usePrizes } from '@/hooks/fetching/sweepstakes/usePrizes';
import { routes } from '@/router/routes';
import { prizesClient, type Prize } from '@/services/sweepstakes.service';
import { textHas } from '@/utils/text';
import {
  Alert,
  Box,
  Button,
  Skeleton,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  type Theme,
} from '@mui/material';
import NextLink from 'next/link';
import { useState } from 'react';
import toast from 'react-hot-toast';
import ImageDialog from './image-dialog';
import PrizeCards from './prize-cards';
import { prizeKey, type PrizeRowsProps } from './prize-row-parts';
import PrizesTable from './prizes-table';

const matches = (prize: Prize, search: string) =>
  textHas(prize.name, search) || textHas(prize.description, search);

const countLabel = (n: number) => `${n} ${n === 1 ? 'premio' : 'premios'}`;

/** Filas del premio; las primeras 10 y «Ver más». Con otra búsqueda vuelve a empezar. */
function PrizeRows({ prizes, ...handlers }: PrizeRowsProps) {
  const isWide = useMediaQuery((t: Theme) => t.breakpoints.up('md'));
  const Rows = isWide ? PrizesTable : PrizeCards;
  const { visible, hidden, showMore } = useShowMore(prizes);
  return (
    <>
      <Rows
        prizes={visible}
        {...handlers}
      />
      <ShowMoreButton
        hidden={hidden}
        onClick={showMore}
      />
    </>
  );
}

/** Pantalla Premios: buscar, ver la foto en grande, eliminar y crear. */
export default function PrizesList() {
  const confirm = useConfirm();
  const { data, isPending, isError, refetch } = usePrizes();
  const [search, setSearch] = useState('');
  const [viewing, setViewing] = useState<Prize | null>(null);

  const prizes = data ?? [];
  const query = search.trim();
  const found = query ? prizes.filter((prize) => matches(prize, query)) : prizes;

  const askDelete = (prize: Prize) =>
    void confirm({
      title: '¿Eliminar este premio?',
      description: 'Se borra para siempre y no se puede recuperar.',
      details: [['Premio', prize.name]],
      confirmLabel: 'Sí, eliminar',
      cancelLabel: 'No, conservar',
      severity: 'error',
      action: async () => {
        await prizesClient.deletePrize(prize._id!);
        toast.success('Premio eliminado');
        void refetch();
      },
    });

  return (
    <Stack gap={2}>
      <PageHeader
        eyebrow="Sorteos"
        title="Premios"
        description="Los premios que puedes elegir al crear un sorteo."
        actions={
          <Button
            component={NextLink}
            href={routes.admin.management.prizes.create}
            sx={kitButton.primary}
          >
            Nuevo premio
          </Button>
        }
      />

      <PanelCard aria-label="Lista de premios">
        <Box
          sx={{
            px: 2,
            py: 1.75,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1.25,
            borderBottom: (t: Theme) => `1px solid ${panelDivider(t)}`,
          }}
        >
          <TextField
            type="search"
            size="small"
            label="Buscar premio"
            placeholder="Nombre o descripción"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flex: '1 1 240px', maxWidth: 420 }}
          />
          {data && (
            <Typography
              role="status"
              sx={{ fontSize: 13, color: 'text.secondary' }}
            >
              {query
                ? `${found.length} de ${countLabel(prizes.length)}`
                : countLabel(prizes.length)}
            </Typography>
          )}
          {query && (
            <Button
              color="inherit"
              onClick={() => setSearch('')}
              sx={{ fontSize: 13, textTransform: 'none', color: 'text.secondary' }}
            >
              Quitar búsqueda
            </Button>
          )}
        </Box>

        {isPending ? (
          <Stack
            gap={1}
            sx={{ p: 2 }}
            aria-busy
            aria-label="Cargando premios"
          >
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton
                key={i}
                variant="rounded"
                height={60}
              />
            ))}
          </Stack>
        ) : isError ? (
          <Alert
            severity="error"
            sx={{ m: 2, fontSize: 13 }}
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => void refetch()}
              >
                Reintentar
              </Button>
            }
          >
            No se pudieron cargar los premios. Inténtalo de nuevo.
          </Alert>
        ) : found.length === 0 ? (
          <EmptyBlock
            title={query ? 'Ningún premio coincide' : 'Todavía no hay premios'}
            hint={
              query
                ? 'Prueba con menos letras o con otra palabra.'
                : 'Usa «Nuevo premio» para crear el primero.'
            }
          />
        ) : (
          <PrizeRows
            key={query}
            prizes={found}
            onPreview={setViewing}
            onDelete={askDelete}
          />
        )}
      </PanelCard>

      {viewing?.image && (
        <ImageDialog
          key={prizeKey(viewing)}
          title={viewing.name}
          src={viewing.image}
          onClose={() => setViewing(null)}
        />
      )}
    </Stack>
  );
}
