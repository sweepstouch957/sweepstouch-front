'use client';

import { rowActionSx } from '@/components/application-ui/content-shells/store-managment/panel/billing/billing-ui';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { Button, ListItemText, Menu, MenuItem } from '@mui/material';
import NextLink from 'next/link';
import { useId, useState } from 'react';

export type RowMenuItem = {
  label: string;
  /** Para qué sirve, o por qué no se puede usar. */
  hint?: string;
  disabled?: boolean;
} & ({ onClick: () => void } | { href: string; newTab?: boolean });

/** Botón de texto que abre las opciones de una fila, cada una con su explicación. */
export default function RowMenu({
  label,
  ariaLabel,
  items,
}: {
  label: string;
  ariaLabel: string;
  items: RowMenuItem[];
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const menuId = useId();
  const close = () => setAnchor(null);

  return (
    <>
      <Button
        color="inherit"
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        aria-controls={anchor ? menuId : undefined}
        endIcon={<ExpandMoreRoundedIcon fontSize="small" />}
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{ ...rowActionSx, color: 'text.secondary' }}
      >
        {label}
      </Button>
      <Menu
        id={menuId}
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={close}
        slotProps={{ paper: { sx: { maxWidth: 330, borderRadius: '12px' } } }}
      >
        {items.map((item) => (
          <MenuItem
            key={item.label}
            disabled={item.disabled}
            onClick={() => {
              close();
              if ('onClick' in item) item.onClick();
            }}
            {...('href' in item && {
              component: item.newTab ? 'a' : NextLink,
              href: item.href,
              ...(item.newTab && { target: '_blank', rel: 'noopener noreferrer' }),
            })}
          >
            <ListItemText
              primary={item.label}
              secondary={item.hint}
              primaryTypographyProps={{ sx: { fontSize: 13.5, fontWeight: 600 } }}
              secondaryTypographyProps={{ sx: { fontSize: 12, whiteSpace: 'normal' } }}
            />
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
