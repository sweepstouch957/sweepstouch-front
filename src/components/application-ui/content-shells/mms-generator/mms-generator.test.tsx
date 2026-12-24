import { ConfirmProvider } from '@/components/base/confirm';
import { circularService } from '@/services/circular.service';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import MmsGenerator from './mms-generator';

jest.mock('@/hooks/use-customization', () => ({ useCustomization: () => ({ stretch: false }) }));
jest.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));
jest.mock('@/components/products/ProductSearchDialog', () => () => null);
jest.mock('@/components/mms/TestMmsShoppingListModal', () => () => null);
jest.mock('@/services/ai.service', () => ({ aiComplete: jest.fn(), generateRecipeImage: jest.fn() }));
jest.mock('@/services/circular.service', () => ({
  circularService: {
    upload: jest.fn(),
    extractProducts: jest.fn(),
    saveProducts: jest.fn(),
    generateMms: jest.fn(),
    getByStore: jest.fn(),
    getProducts: jest.fn(),
  },
}));
jest.mock('@/hooks/useStores', () => {
  const { useState } = jest.requireActual('react');
  const stores = [
    { _id: 's1', name: 'Fine Fare', slug: 'fine-fare', address: '12 Main St', customerCount: 3400, image: 'no-image.jpg' },
  ];
  return {
    useStores: () => {
      const [selectedStore, setSelectedStore] = useState(null);
      return { stores, loading: false, selectedStore, setSelectedStore };
    },
  };
});

const circulars = circularService as jest.Mocked<typeof circularService>;

const existing = {
  _id: 'c9',
  title: 'Ofertas de diciembre',
  storeSlug: 'fine-fare',
  status: 'active',
  fileUrl: 'flyer.png',
  startDate: '2026-12-24T12:00:00',
  endDate: '2026-12-30T12:00:00',
};
const products = [
  { _id: 'p1', name: 'Pollo entero', price: '$1.99', unit: 'lb', category: 'meat', isHero: true, savings: '25%' },
  { _id: 'p2', name: 'Arroz', price: '$3.49', category: 'pantry', savings: '15%' },
];

const renderScreen = () =>
  renderWithProviders(
    <ConfirmProvider>
      <MmsGenerator />
    </ConfirmProvider>
  );

async function pickStore(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByRole('combobox', { name: 'Tienda' }), 'Fine');
  await user.click(await screen.findByRole('option', { name: /Fine Fare/ }));
}

beforeEach(() => {
  jest.clearAllMocks();
  // Pantalla ancha: los productos van en tabla.
  window.matchMedia = ((query: string) => ({
    matches: true,
    media: query,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    addListener: jest.fn(),
    removeListener: jest.fn(),
  })) as any;
  circulars.getByStore.mockResolvedValue({ storeSlug: 'fine-fare', items: [] });
});

it('arranca en el paso 1 pidiendo la tienda, con los demás pasos cerrados', () => {
  renderScreen();

  expect(screen.getByRole('heading', { level: 1, name: 'Generador de MMS' })).toBeInTheDocument();
  expect(screen.getByText('Elige una tienda para empezar')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Paso 1: Tienda y flyer' })).toHaveAttribute('aria-current', 'step');
  expect(screen.getByRole('button', { name: 'Paso 2: Productos' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Paso 4: Prueba y envío' })).toBeDisabled();
  expect(screen.getByText('Aquí verás el mensaje')).toBeInTheDocument();
});

it('con la tienda elegida deja subir el flyer, pero no leerlo hasta que esté subido', async () => {
  const user = userEvent.setup();
  renderScreen();

  await pickStore(user);

  expect(circulars.getByStore).toHaveBeenCalledWith('fine-fare');
  expect(await screen.findByText('Toca para elegir el flyer o arrástralo aquí')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Subir flyer' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Leer 6 productos' })).toBeDisabled();
});

it('usa el circular que la tienda ya tenía y genera el MMS sólo después de confirmar', async () => {
  const user = userEvent.setup();
  circulars.getByStore.mockResolvedValue({ storeSlug: 'fine-fare', items: [existing] } as any);
  circulars.getProducts.mockResolvedValue({ products, headline: 'Ofertas de la semana' });
  circulars.saveProducts.mockResolvedValue({});
  circulars.generateMms.mockResolvedValue({ generated: 120, skipped: 2 });
  renderScreen();

  await pickStore(user);
  const choice = await screen.findByRole('dialog', { name: 'Esta tienda ya tiene un circular' });
  await user.click(within(choice).getByRole('button', { name: 'Usar ese circular' }));

  // Salta al paso 2 con los productos del circular.
  expect(await screen.findByDisplayValue('Pollo entero')).toBeInTheDocument();
  expect(screen.getByDisplayValue('Ofertas de la semana')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Paso 2: Productos' })).toHaveAttribute('aria-current', 'step');

  await user.click(screen.getByRole('button', { name: 'Paso 4: Prueba y envío' }));
  const generate = screen.getByRole('button', { name: 'Generar MMS para todos' });
  expect(generate).toBeDisabled();

  await user.type(screen.getByLabelText('Código de la campaña'), 'vip0615');
  await user.click(generate);

  const confirm = await screen.findByRole('dialog', { name: /Generar el MMS de todos los clientes/ });
  expect(circulars.generateMms).not.toHaveBeenCalled();
  await user.click(within(confirm).getByRole('button', { name: 'Sí, generar' }));

  await waitFor(() => expect(circulars.generateMms).toHaveBeenCalledWith('c9', 'fine-fare', 'VIP0615'));
  expect(circulars.saveProducts).toHaveBeenCalledWith('c9', products, 'Ofertas de la semana', []);
  expect(await screen.findByText(/se generaron 120 MMS/)).toBeInTheDocument();
});
