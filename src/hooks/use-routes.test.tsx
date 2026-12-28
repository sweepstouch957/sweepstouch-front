import type { UserRole } from '@/contexts/auth/user';
import { currentModule, menuModules } from '@/router/nav';
import { routes } from '@/router/routes';
import HubNav from '@/components/base/hub-nav';
import { render, screen } from '@testing-library/react';
import useMenu from './use-routes';

let path = '';
jest.mock('@/hooks/use-pathname', () => ({ usePathname: () => path }));

const t = (s: string) => s;
const menu = (role: UserRole) => useMenu(t, role);
const campaigns = (role: UserRole) =>
  menu(role)
    .flatMap((s) => s.subMenu || [])
    .find((m) => m.title === 'Campañas')!
    .subMenu!;

describe('menú de Campañas', () => {
  it('admin ve 6 opciones y siguen existiendo las 10 pantallas', () => {
    expect(campaigns('admin').map((i) => i.title)).toEqual([
      'Listado', 'Mensajes', 'Solicitudes', 'RCS', 'Promociones', 'Audiencia',
    ]);
    expect(menuModules(menu('admin')).find((m) => m.title === 'Campañas')!.pages).toHaveLength(10);
  });

  it('si el rol sólo ve una pantalla del grupo, sale con su nombre y su ruta', () => {
    const items = campaigns('campaign_manager');
    expect(items.map((i) => i.title)).toEqual(['Listado', 'Mensajes de confirmación', 'Solicitudes', 'Matriz RCS']);
    expect(items[3].route).toBe(routes.admin.management.campaings['rcs-matrix']);
  });

  it('un rol sin acceso a ninguna pantalla del grupo no ve el grupo', () => {
    expect(campaigns('marketing').map((i) => i.title)).toEqual(['Listado', 'Promociones']);
  });

  it('la segunda pantalla de un grupo marca su pestaña y ofrece a su hermana', () => {
    path = routes.admin.management.campaings.recapture;
    const items = menu('admin');
    expect(currentModule(path, menuModules(items))!.route).toBe(path);
    render(<HubNav menuItems={items} />);
    expect(screen.getAllByRole('tab')).toHaveLength(6);
    expect(screen.getByRole('tab', { name: 'Audiencia' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('link', { name: 'Recaptura de números' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Relleno audiencia' })).toHaveAttribute(
      'href',
      routes.admin.management.campaings['audience-experiment']
    );
  });
});
