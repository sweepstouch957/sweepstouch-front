'use client';

import { copyToClipboard } from '@/utils/ui/store.page';
import ContentCopyRounded from '@mui/icons-material/ContentCopyRounded';
import PlaceRounded from '@mui/icons-material/PlaceRounded';
import QrCode2Rounded from '@mui/icons-material/QrCode2Rounded';
import RocketLaunchRounded from '@mui/icons-material/RocketLaunchRounded';
import { Button } from '@mui/material';
import Link from 'next/link';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { linktreeUrl, optinUrl } from 'src/utils/sweepstouch-urls';
import { kitButton } from '../../panel-kit';
import { SectionActions } from '../../SectionFrame';
import StoreQrDialog from './StoreQrDialog';

const iconSx = { fontSize: 17 };

/**
 * Atajos del perfil, en la cabecera de la sección: lo que soporte y ventas
 * piden a diario (dónde queda, el link que se le manda a la tienda, su QR).
 * Merchant y Kiosko viven en la barra de arriba: acá no se repiten.
 */
export default function ProfileActions({
  name,
  address,
  slug,
}: {
  name: string;
  address: string;
  slug: string;
}) {
  const [qrOpen, setQrOpen] = useState(false);
  const linktree = linktreeUrl(slug);
  const optin = optinUrl(slug);

  return (
    <SectionActions>
      {address && (
        <Button
          sx={kitButton.outline}
          startIcon={<PlaceRounded sx={iconSx} />}
          onClick={() =>
            window.open(
              `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
              '_blank',
              'noopener'
            )
          }
        >
          Ver en el mapa
        </Button>
      )}
      {linktree && (
        <Button
          sx={kitButton.outline}
          startIcon={<ContentCopyRounded sx={iconSx} />}
          onClick={async () => {
            await copyToClipboard(linktree);
            toast.success('Link del linktree copiado');
          }}
        >
          Copiar link del linktree
        </Button>
      )}
      {optin && (
        <Button
          sx={kitButton.outline}
          startIcon={<QrCode2Rounded sx={iconSx} />}
          onClick={() => setQrOpen(true)}
        >
          QR del sorteo
        </Button>
      )}
      <Button
        component={Link}
        href={`/admin/management/work-stores?q=${encodeURIComponent(name)}`}
        sx={kitButton.outline}
        startIcon={<RocketLaunchRounded sx={iconSx} />}
      >
        Impulsar tienda
      </Button>
      {qrOpen && (
        <StoreQrDialog
          open
          onClose={() => setQrOpen(false)}
          href={optin}
        />
      )}
    </SectionActions>
  );
}
