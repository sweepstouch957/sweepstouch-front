import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import { canAccessSection, findSection, groupsForRole } from './sections';
import { StoreContentRouter } from './StoreContentRouter';

const ids = (role?: any) => groupsForRole(role).flatMap((g) => g.items.map((s) => s.id));

describe('secciones y permisos', () => {
  it('admin ve todo, incluidas Clientes y Cajeras', () => {
    expect(ids('admin')).toEqual(expect.arrayContaining(['customers', 'cajeras', 'billing']));
  });

  it('campaign_manager ve Clientes pero no Cajeras', () => {
    expect(ids('campaign_manager')).toContain('customers');
    expect(ids('campaign_manager')).not.toContain('cajeras');
  });

  it('un rol sin permiso no entra a Clientes aunque escriba la URL', () => {
    expect(canAccessSection(findSection('customers')!, 'design')).toBe(false);
    expect(canAccessSection(findSection('customers')!, undefined)).toBe(false);
  });

  it('una sección desconocida no existe', () => {
    expect(findSection('sms-provider')).toBeUndefined();
  });

  it('los links viejos de secciones que se juntaron abren la sección nueva', () => {
    expect(findSection('quickbooks')?.id).toBe('billing');
    expect(findSection('referral-rewards')?.id).toBe('welcome-coupons');
  });
});

describe('StoreContentRouter: nunca una pantalla vacía', () => {
  const base = {
    action: null,
    createBlocked: false,
    storeId: 's1',
    store: { _id: 's1', name: 'Tienda', active: true } as any,
    isLoading: false,
    error: null,
    onRetry: jest.fn(),
    onGoToSection: jest.fn(),
    onCampaignCreated: jest.fn(),
    campaignActions: {
      create: jest.fn(),
      createRcs: jest.fn(),
      quick: jest.fn(),
      mmsGenerator: jest.fn(),
    },
  };

  it('si la tienda no carga ofrece reintentar y reintenta sin recargar la página', async () => {
    const onRetry = jest.fn();
    renderWithProviders(
      <StoreContentRouter
        {...base}
        section={findSection('general-info')}
        canAccess
        store={undefined}
        error={new Error('x')}
        onRetry={onRetry}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('?tag= inexistente explica y lleva al perfil', async () => {
    const onGoToSection = jest.fn();
    renderWithProviders(
      <StoreContentRouter
        {...base}
        section={undefined}
        canAccess={false}
        onGoToSection={onGoToSection}
      />
    );
    expect(screen.getByText('Esta sección no existe')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ir al perfil de la tienda' }));
    expect(onGoToSection).toHaveBeenCalledWith('general-info');
  });

  it('sin permiso muestra "sin acceso" en vez del panel', () => {
    renderWithProviders(
      <StoreContentRouter
        {...base}
        section={findSection('customers')}
        canAccess={false}
      />
    );
    expect(screen.getByText('Tu usuario no tiene acceso a Clientes')).toBeInTheDocument();
  });

  it('crear campaña en tienda inactiva queda bloqueado', () => {
    renderWithProviders(
      <StoreContentRouter
        {...base}
        section={findSection('campaigns')}
        canAccess
        action="create"
        createBlocked
      />
    );
    expect(screen.getByText('Tienda inactiva')).toBeInTheDocument();
  });
});
