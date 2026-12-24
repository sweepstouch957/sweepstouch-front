'use client';

import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { Box, ButtonBase, Collapse, Typography, useTheme } from '@mui/material';
import { useId, useState, type ReactNode } from 'react';
import { PanelCard, panelDivider } from '../../panel-kit';

/**
 * Bloque plegable del final: lo que se usa de vez en cuando y no es parte del
 * directorio ni de la limpieza. No monta nada hasta que se abre (tampoco consulta);
 * una vez abierto se queda montado, para no perder lo que se estaba escribiendo.
 */
export default function MoreTools({ hint, children }: { hint: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  const bodyId = useId();
  const toggle = () => {
    setOpened(true);
    setOpen((o) => !o);
  };

  return (
    <PanelCard aria-label="Más herramientas">
      <ButtonBase
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={toggle}
        sx={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 2.25,
          py: 1.5,
          textAlign: 'left',
          fontFamily: 'inherit',
          '&.Mui-focusVisible': { bgcolor: 'action.hover' },
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            component="span"
            sx={{ display: 'block', fontSize: 14.5, fontWeight: 700 }}
          >
            Más herramientas
          </Typography>
          <Typography
            component="span"
            sx={{ display: 'block', fontSize: 12.5, color: 'text.secondary' }}
          >
            {hint}
          </Typography>
        </Box>
        <ExpandMoreRoundedIcon
          sx={{
            color: 'text.secondary',
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform .15s',
            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
          }}
        />
      </ButtonBase>
      <Collapse in={open}>
        <div id={bodyId}>{opened && children}</div>
      </Collapse>
    </PanelCard>
  );
}

/** Una herramienta dentro del bloque: título, para qué sirve y su contenido. */
export function ToolSection({
  title,
  hint,
  action,
  children,
}: {
  title: string;
  hint: ReactNode;
  /** Botón a la derecha del título, cuando la herramienta es sólo eso. */
  action?: ReactNode;
  children?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <Box
      component="section"
      aria-label={title}
      sx={{ px: 2.25, py: 1.75, borderTop: `1px solid ${panelDivider(theme)}` }}
    >
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
        <Box sx={{ flex: '999 1 280px', minWidth: 0 }}>
          <Typography
            component="h3"
            sx={{ m: 0, fontSize: 13.5, fontWeight: 700 }}
          >
            {title}
          </Typography>
          <Typography sx={{ mt: 0.25, fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>
            {hint}
          </Typography>
        </Box>
        {action}
      </Box>
      {children && <Box sx={{ mt: 1.5 }}>{children}</Box>}
    </Box>
  );
}
