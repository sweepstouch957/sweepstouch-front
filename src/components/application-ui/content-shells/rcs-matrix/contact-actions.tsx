'use client';

import { contactLinks } from '@/services/rcs-matrix.service';
import ContentCopyRounded from '@mui/icons-material/ContentCopyRounded';
import PhoneRounded from '@mui/icons-material/PhoneRounded';
import SmsRounded from '@mui/icons-material/SmsRounded';
import WhatsApp from '@mui/icons-material/WhatsApp';
import { Box } from '@mui/material';
import React from 'react';
import toast from 'react-hot-toast';

/** Botón de contacto, con icono y nombre a la vista. */
function ContactTile({
  icon,
  label,
  ariaLabel,
  href,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  ariaLabel: string;
  href?: string;
  onClick?: () => void;
}) {
  return (
    <Box
      component={href ? 'a' : 'button'}
      type={href ? undefined : 'button'}
      href={href}
      target={href ? '_blank' : undefined}
      rel={href ? 'noopener' : undefined}
      onClick={onClick}
      aria-label={ariaLabel}
      sx={{
        font: 'inherit',
        cursor: 'pointer',
        py: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 0.5,
        fontSize: 12,
        fontWeight: 600,
        textDecoration: 'none',
        borderRadius: '12px',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        color: 'text.primary',
        '&:hover': { borderColor: 'text.disabled', bgcolor: 'action.hover' },
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
      }}
    >
      {icon}
      {label}
    </Box>
  );
}

const iconSx = { fontSize: 20, color: 'primary.main' } as const;

/**
 * Las cuatro formas de hablarle a la persona: WhatsApp, llamada, mensaje de texto
 * y copiar su número. Es lo que más se usa de la pantalla. Sin teléfono no pinta nada.
 */
export function ContactActions({ phone }: { phone: string }) {
  const links = phone ? contactLinks(phone) : null;
  if (!links) return null;

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 0.75 }}>
      <ContactTile
        icon={<WhatsApp sx={{ fontSize: 20, color: 'success.main' }} />}
        label="WhatsApp"
        ariaLabel="Escribirle por WhatsApp"
        href={links.whatsapp}
      />
      <ContactTile
        icon={<PhoneRounded sx={iconSx} />}
        label="Llamar"
        ariaLabel="Llamarle por teléfono"
        href={links.call}
      />
      <ContactTile
        icon={<SmsRounded sx={iconSx} />}
        label="Mensaje"
        ariaLabel="Enviarle un mensaje de texto"
        href={links.sms}
      />
      <ContactTile
        icon={<ContentCopyRounded sx={iconSx} />}
        label="Copiar"
        ariaLabel="Copiar su número de teléfono"
        onClick={() => {
          navigator.clipboard?.writeText(phone);
          toast.success('Número copiado');
        }}
      />
    </Box>
  );
}
