'use client';

import { StatusPill } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { MenuItem, Stack, TextField, Typography } from '@mui/material';
import { productCount } from '../hooks';
import { fmtShortDate } from '../shared';
import { SOURCE_STATUS, type MessageSource } from './constants';

/** Selector «Productos de»: cada opción dice si es flyer o circular, fechas y cuántos productos. */
export default function SourceSelect({
  sources,
  value,
  onChange,
}: {
  sources: MessageSource[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <TextField
      select
      size="small"
      label="Productos de"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      sx={{
        flex: 1,
        minWidth: 0,
        width: '100%',
        '& .MuiOutlinedInput-root': { borderRadius: '12px' },
      }}
    >
      {sources.map(({ c, kind }) => {
        const st = SOURCE_STATUS[c.status];
        return (
          <MenuItem
            key={c._id}
            value={c._id}
          >
            <Stack
              direction="row"
              alignItems="center"
              gap={1}
              sx={{ minWidth: 0, width: '100%' }}
            >
              <StatusPill label={kind} />
              <Typography
                noWrap
                sx={{ fontSize: 13.5, fontWeight: 600, flex: 1, minWidth: 0 }}
              >
                {c.title || 'Sin título'}
              </Typography>
              <Typography
                sx={{
                  fontSize: 12,
                  color: 'text.secondary',
                  whiteSpace: 'nowrap',
                  display: { xs: 'none', sm: 'block' },
                }}
              >
                {fmtShortDate(c.startDate)} → {fmtShortDate(c.endDate)} · {productCount(c)}{' '}
                productos
              </Typography>
              {st && (
                <StatusPill
                  label={st.label}
                  tone={st.tone}
                />
              )}
            </Stack>
          </MenuItem>
        );
      })}
    </TextField>
  );
}
