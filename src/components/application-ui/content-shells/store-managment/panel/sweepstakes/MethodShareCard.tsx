'use client';

import { alpha, Box, Skeleton, Stack, Typography } from '@mui/material';
import { EmptyBlock, PanelCard, SectionHeader } from '../../panel-kit';
import { methodShares, num, type MethodCount } from './constants';

interface Props {
  byMethod: MethodCount[];
  loading: boolean;
}

/** Bloque "Por dónde se registran": cada vía con su porcentaje, de mayor a menor. */
export default function MethodShareCard({ byMethod, loading }: Props) {
  const shares = methodShares(byMethod);

  return (
    <PanelCard sx={{ flex: '1 1 340px', minWidth: 0 }}>
      <SectionHeader title="Por dónde se registran" />
      {loading ? (
        <Box sx={{ px: 2.25, py: 2 }}>
          <Skeleton
            variant="rounded"
            height={150}
          />
        </Box>
      ) : shares.length === 0 ? (
        <EmptyBlock
          title="Sin registros en este período"
          hint="Aquí verás si entran por la tablet, el código QR o la página web."
        />
      ) : (
        <Stack
          component="ul"
          gap={1.5}
          sx={{ listStyle: 'none', m: 0, px: 2.25, py: 2 }}
        >
          {shares.map((share) => (
            <Box
              component="li"
              key={share.method}
            >
              <Stack
                direction="row"
                alignItems="baseline"
                justifyContent="space-between"
                gap={1}
              >
                <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{share.label}</Typography>
                <Typography sx={{ fontSize: 12, color: 'text.secondary', ml: 'auto' }}>
                  {num(share.count)}
                </Typography>
                <Typography
                  sx={{
                    fontSize: 13.5,
                    fontWeight: 700,
                    fontVariantNumeric: 'tabular-nums',
                    minWidth: 38,
                    textAlign: 'right',
                  }}
                >
                  {share.pct}%
                </Typography>
              </Stack>
              <Box
                aria-hidden
                sx={{
                  height: 8,
                  mt: 0.75,
                  borderRadius: 999,
                  overflow: 'hidden',
                  bgcolor: (t) => alpha(t.palette.text.primary, 0.06),
                }}
              >
                <Box
                  sx={{
                    width: `${share.pct}%`,
                    height: '100%',
                    borderRadius: 999,
                    bgcolor: 'primary.main',
                  }}
                />
              </Box>
            </Box>
          ))}
        </Stack>
      )}
    </PanelCard>
  );
}
