import { Box, Button, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import DocumentControls from './document-controls';
import s from './quote-document.module.css';

export default function DocumentFrame({
  title,
  number,
  children,
  contract = false,
}: {
  title: string;
  number: string;
  children: ReactNode;
  contract?: boolean;
}) {
  return (
    <Box
      component="section"
      aria-label={`Vista previa de ${title}`}
    >
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&family=Anton&display=swap"
      />
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mb: 1 }}
      >
        Vista previa · {number}
      </Typography>
      <div className={s.viewport}>
        <article className={`${s.paper} ${contract ? s.contract : ''}`}>{children}</article>
      </div>
      {title !== 'factura' && (
        <DocumentControls kind={title === 'contrato' ? 'contract' : 'technical-sheet'} />
      )}
    </Box>
  );
}
