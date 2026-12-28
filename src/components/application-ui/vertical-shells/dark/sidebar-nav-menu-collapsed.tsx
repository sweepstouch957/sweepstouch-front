import { Box, List, ListItemIcon } from '@mui/material';
import React, { FC, useState } from 'react';
import { RouterLink } from 'src/components/base/router-link';
import { usePathname } from 'src/hooks/use-pathname';
import { MenuItem } from 'src/router/menuItem';
import { bestRoute, itemRoutes, matchRoute } from 'src/router/nav';
import { ListItemButtonWrapper } from './sidebar-nav-menu-wrappers';

interface NavItemProps {
  item: MenuItem;
}

const NavItem: React.FC<NavItemProps> = ({ item }) => {
  const { icon, route, subMenu } = item;
  const pathname = usePathname();
  // "/admin" (Inicio) sólo cuenta exacto: si no, estaría encendido en todo el panel.
  const isActive = route === '/admin' ? pathname === route : matchRoute(pathname, route);
  const isSubMenuActive = !!bestRoute(pathname, (subMenu || []).flatMap(itemRoutes));

  const [open, setOpen] = useState(isSubMenuActive);

  const handleToggle = () => {
    if (subMenu) {
      setOpen(!open);
    }
  };

  return (
    <Box px={2}>
      <ListItemButtonWrapper
        sx={{
          pl: 1.7,
          mb: 0.5,
        }}
        selected={isActive || isSubMenuActive}
        onClick={handleToggle}
        //@ts-ignore
        component={route ? RouterLink : 'a'}
        href={route ? route : undefined}
      >
        {icon && <ListItemIcon>{icon}</ListItemIcon>}
      </ListItemButtonWrapper>
    </Box>
  );
};

interface SidebarNavMenuCollapsedProps {
  menuItems?: MenuItem[];
}

export const SidebarNavMenuCollapsed: FC<SidebarNavMenuCollapsedProps> = ({ menuItems = [] }) => {
  return (
    <Box>
      {menuItems.map((menuItem) => (
        <div key={menuItem.title}>
          <List component="nav">
            {menuItem.subMenu?.map((subItem) => (
              <NavItem
                key={subItem.title}
                item={subItem}
              />
            ))}
          </List>
        </div>
      ))}
    </Box>
  );
};
