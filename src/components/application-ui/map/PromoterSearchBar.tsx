'use client';

import {
  FilterPill,
  StatusPill,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import type { NearbyPromoter } from '@/services/promotor.service';
import { cloudinaryThumb } from '@/utils/cloudinary';
import { Autocomplete, Avatar, Box, Stack, TextField, Typography } from '@mui/material';
import { memo, useMemo } from 'react';

interface Props {
  promoters: NearbyPromoter[];
  value: NearbyPromoter | null;
  onlineOnly: boolean;
  onlineCount: number;
  onChange: (promoter: NearbyPromoter | null) => void;
  onToggleOnlineOnly: () => void;
}

const fullName = (promoter: NearbyPromoter) =>
  `${promoter.firstName} ${promoter.lastName ?? ''}`.trim();

/** "En línea · a 2.3 millas" */
function statusLine(promoter: NearbyPromoter) {
  const status = promoter.isOnline ? 'En línea' : 'Sin conexión';
  return promoter.distanceMiles === undefined
    ? status
    : `${status} · a ${promoter.distanceMiles} millas`;
}

/** Busca una promotora para ubicarla en el mapa y deja ver sólo las que están en línea. */
export const PromoterSearchBar = memo(function PromoterSearchBar({
  promoters,
  value,
  onlineOnly,
  onlineCount,
  onChange,
  onToggleOnlineOnly,
}: Props) {
  // Sin ubicación no hay a dónde llevar el mapa: esas no se ofrecen.
  const options = useMemo(
    () => promoters.filter((promoter) => promoter.lastLocation?.coordinates?.length === 2),
    [promoters]
  );

  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      alignItems="center"
      gap={1}
    >
      <Autocomplete
        options={options}
        value={value}
        onChange={(_, promoter) => onChange(promoter)}
        getOptionLabel={fullName}
        isOptionEqualToValue={(a, b) => a._id === b._id}
        clearOnEscape
        noOptionsText="Ninguna promotora con ubicación"
        clearText="Borrar"
        openText="Abrir la lista"
        closeText="Cerrar la lista"
        sx={{ flex: '1 1 220px', minWidth: 0 }}
        renderInput={(params) => (
          <TextField
            {...params}
            size="small"
            placeholder="Buscar promotora en el mapa…"
            inputProps={{ ...params.inputProps, 'aria-label': 'Buscar promotora en el mapa' }}
            sx={{
              '& .MuiOutlinedInput-root': {
                minHeight: 40,
                borderRadius: '12px',
                bgcolor: 'background.paper',
                fontSize: 13.5,
              },
            }}
          />
        )}
        // MUI manda su `key` (el nombre) dentro de las props: se cambia por el id, que no se repite.
        renderOption={({ key: _labelKey, ...optionProps }, promoter) => (
          <Box
            component="li"
            key={promoter._id}
            {...optionProps}
          >
            <Stack
              direction="row"
              alignItems="center"
              gap={1.25}
              sx={{ width: '100%', minWidth: 0 }}
            >
              <Avatar
                src={cloudinaryThumb(promoter.profileImage, 34, 34)}
                alt=""
                sx={{ width: 32, height: 32, fontSize: 14 }}
              >
                {promoter.firstName?.charAt(0)}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{ fontSize: 13.5, fontWeight: 600 }}
                  noWrap
                >
                  {fullName(promoter)}
                </Typography>
                <Typography
                  sx={{
                    fontSize: 12,
                    color: promoter.isOnline ? 'success.dark' : 'text.secondary',
                  }}
                  noWrap
                >
                  {statusLine(promoter)}
                </Typography>
              </Box>
            </Stack>
          </Box>
        )}
      />

      <FilterPill
        label="Sólo en línea"
        active={onlineOnly}
        onClick={onToggleOnlineOnly}
      />

      {onlineCount > 0 && (
        <StatusPill
          label={`${onlineCount} en línea`}
          tone="success"
        />
      )}
    </Stack>
  );
});
