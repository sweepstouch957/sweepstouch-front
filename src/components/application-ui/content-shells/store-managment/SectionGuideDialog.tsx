'use client';

import { useScreenHelp } from '@/slices/screen-help';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import type { FC } from 'react';
import { tint } from 'src/theme/semantic';
import { SECTION_GUIDES } from './section-guides';

interface Props {
  open: boolean;
  sectionId?: string;
  sectionLabel?: string;
  onClose: () => void;
}

/** "¿Cómo se usa?": la guía de la sección a la vista, paso a paso y en letra grande. */
export const SectionGuideDialog: FC<Props> = ({ open, sectionId, sectionLabel, onClose }) => {
  const theme = useTheme();
  const botReady = useScreenHelp((s) => s.botReady);
  const askBot = useScreenHelp((s) => s.askBot);
  const guide = sectionId ? SECTION_GUIDES[sectionId] : undefined;

  const ask = () => {
    onClose();
    askBot(`Explícame paso a paso y con palabras sencillas cómo se usa "${sectionLabel}".`);
  };

  return (
    <Dialog
      open={open && !!guide}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle sx={{ pb: 1 }}>¿Cómo se usa {sectionLabel}?</DialogTitle>
      {guide && (
        <DialogContent>
          <Typography sx={{ fontSize: 15.5, lineHeight: 1.6, mb: 2 }}>{guide.what}</Typography>
          <Stack
            component="ol"
            gap={1.25}
            sx={{ m: 0, p: 0, listStyle: 'none' }}
          >
            {guide.steps.map((step, i) => (
              <Stack
                key={step}
                component="li"
                direction="row"
                gap={1.5}
              >
                <Box
                  aria-hidden
                  sx={{
                    width: 26,
                    height: 26,
                    flexShrink: 0,
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 13,
                    fontWeight: 800,
                    color: 'primary.main',
                    bgcolor: tint(theme, 'primary', 0.12),
                  }}
                >
                  {i + 1}
                </Box>
                <Typography sx={{ fontSize: 15, lineHeight: 1.55 }}>{step}</Typography>
              </Stack>
            ))}
          </Stack>
          {guide.tip && (
            <Stack
              direction="row"
              gap={1.25}
              sx={{ mt: 2.25, p: 1.5, borderRadius: 2, bgcolor: tint(theme, 'warning', 0.1) }}
            >
              <LightbulbOutlinedIcon sx={{ fontSize: 20, color: 'warning.main', mt: '1px' }} />
              <Typography sx={{ fontSize: 14.5, lineHeight: 1.5 }}>{guide.tip}</Typography>
            </Stack>
          )}
        </DialogContent>
      )}
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        {botReady && (
          <Button
            onClick={ask}
            size="small"
          >
            Preguntarle a Sweepstouch Bot
          </Button>
        )}
        <Button
          onClick={onClose}
          variant="contained"
          size="small"
        >
          Entendido
        </Button>
      </DialogActions>
    </Dialog>
  );
};
