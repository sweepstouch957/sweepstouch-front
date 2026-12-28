'use client';

import {
  PANEL,
  panelDivider,
} from '@/components/application-ui/content-shells/store-managment/panel-kit';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import {
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  IconButton,
  Tooltip,
  Typography,
  useMediaQuery,
  type DialogProps,
  type Theme,
} from '@mui/material';
import { useId, type FormEventHandler, type ReactNode } from 'react';

type Props = {
  title: string;
  /** Una línea que dice para qué es el diálogo. */
  hint?: ReactNode;
  /** Botones de abajo. El que confirma va último. */
  actions: ReactNode;
  onClose: () => void;
  /** Con esto el diálogo es un formulario: Enter también lo envía. */
  onSubmit?: FormEventHandler;
  /** Mientras se guarda o se envía no se puede cerrar. */
  busy?: boolean;
  maxWidth?: DialogProps['maxWidth'];
  children: ReactNode;
};

/**
 * Marco de los diálogos de Solicitudes: título, para qué sirve, cerrar arriba y los
 * botones abajo. En el teléfono ocupa toda la pantalla. Se monta sólo abierto.
 */
export default function DialogFrame({
  title,
  hint,
  actions,
  onClose,
  onSubmit,
  busy = false,
  maxWidth = 'sm',
  children,
}: Props) {
  const titleId = useId();
  const isPhone = useMediaQuery((t: Theme) => t.breakpoints.down('sm'));
  const close = busy ? undefined : onClose;

  return (
    <Dialog
      open
      onClose={close}
      maxWidth={maxWidth}
      fullWidth
      fullScreen={isPhone}
      aria-labelledby={titleId}
      PaperProps={{
        ...(onSubmit && { component: 'form', onSubmit, noValidate: true }),
        sx: { borderRadius: isPhone ? 0 : `${PANEL.radiusCard}px`, backgroundImage: 'none' },
      }}
    >
      {/* Un Box y no DialogTitle: ése se queda con el id y el nombre del diálogo
          sería toda la cabecera, botón de cerrar incluido. */}
      <Box sx={{ px: 2.25, py: 1.75, display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            id={titleId}
            component="h2"
            sx={{ m: 0, fontSize: 16, fontWeight: 700, lineHeight: 1.3 }}
          >
            {title}
          </Typography>
          {hint && (
            <Typography sx={{ mt: 0.25, fontSize: 12.5, color: 'text.secondary', lineHeight: 1.5 }}>
              {hint}
            </Typography>
          )}
        </Box>
        <Tooltip title="Cerrar">
          <span>
            <IconButton
              size="small"
              aria-label="Cerrar"
              disabled={busy}
              onClick={onClose}
            >
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </Box>

      <DialogContent
        sx={{ p: 0, borderTop: (t: Theme) => `1px solid ${panelDivider(t)}` }}
      >
        {children}
      </DialogContent>

      <DialogActions
        sx={{
          px: 2.25,
          py: 1.5,
          gap: 1,
          flexWrap: 'wrap',
          borderTop: (t: Theme) => `1px solid ${panelDivider(t)}`,
          '& > :not(style) ~ :not(style)': { ml: 0 },
        }}
      >
        {actions}
      </DialogActions>
    </Dialog>
  );
}
