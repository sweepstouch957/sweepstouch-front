'use client';

import DialogFrame from '@/components/application-ui/content-shells/campaign-requests/dialog-frame';
import { kitButton } from '@/components/application-ui/content-shells/store-managment/panel-kit';
import { Box, Button } from '@mui/material';

/** Una imagen en grande. Se monta sólo abierta. */
export default function ImageDialog({
  title,
  src,
  onClose,
}: {
  title: string;
  src: string;
  onClose: () => void;
}) {
  return (
    <DialogFrame
      title={title}
      onClose={onClose}
      maxWidth="md"
      actions={
        <Button
          component="a"
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          sx={kitButton.outline}
        >
          Abrir en otra pestaña
        </Button>
      }
    >
      <Box
        component="img"
        src={src}
        alt={title}
        sx={{ display: 'block', width: '100%', maxHeight: '70vh', objectFit: 'contain', p: 2 }}
      />
    </DialogFrame>
  );
}
