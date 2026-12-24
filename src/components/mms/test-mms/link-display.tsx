'use client';

import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import { alpha, Box, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { useRef, useState } from 'react';

function CopyButton({ text, what }: { text: string; what: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  const title = copied ? 'Copiado' : `Copiar ${what}`;
  return (
    <Tooltip title={title}>
      <IconButton
        size="small"
        aria-label={title}
        onClick={copy}
      >
        {copied ? (
          <CheckRoundedIcon sx={{ fontSize: 16, color: 'success.main' }} />
        ) : (
          <ContentCopyRoundedIcon sx={{ fontSize: 16 }} />
        )}
      </IconButton>
    </Tooltip>
  );
}

function LinkRow({ label, link, strong = false }: { label: string; link: string; strong?: boolean }) {
  return (
    <Box
      sx={{
        px: 1.5,
        py: 1,
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        borderRadius: '10px',
        bgcolor: (t) => alpha(t.palette.text.primary, 0.04),
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 11.5, fontWeight: 600, color: 'text.secondary' }}>{label}</Typography>
        <Typography
          sx={{
            fontFamily: 'ui-monospace, Menlo, monospace',
            fontSize: strong ? 13 : 11.5,
            fontWeight: strong ? 700 : 400,
            color: strong ? 'text.primary' : 'text.secondary',
            wordBreak: 'break-all',
          }}
        >
          {link}
        </Typography>
      </Box>
      <CopyButton
        text={link}
        what={label.toLowerCase()}
      />
    </Box>
  );
}

/** Un link del mensaje: la versión corta (la que va en el SMS) y debajo la completa. */
export default function LinkDisplay({
  label,
  link,
  shortLink,
}: {
  label: string;
  link: string;
  shortLink?: string;
}) {
  return (
    <Stack gap={0.75}>
      {shortLink && (
        <LinkRow
          strong
          label={label}
          link={shortLink}
        />
      )}
      <LinkRow
        label={shortLink ? `${label}, completo` : label}
        link={link}
      />
    </Stack>
  );
}
