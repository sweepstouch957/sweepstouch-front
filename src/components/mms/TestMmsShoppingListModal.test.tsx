import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import TestMmsShoppingListModal from './TestMmsShoppingListModal';

const customer = { _id: 'cu1', firstName: 'Carolina', phoneNumber: '+12015550101', countryCode: '+1', stores: [] };
const createShoppingList = jest.fn();
const sendMessageToMany = jest.fn();

jest.mock('@/hooks/useMmsTest', () => {
  const { useState } = jest.requireActual('react');
  return {
    useCustomerSearch: () => {
      const [search, setSearch] = useState('');
      return { customers: [customer], loading: false, search, setSearch, reset: jest.fn() };
    },
    useMmsSend: () => ({
      creatingList: false,
      sending: false,
      generatingText: false,
      listResult: { qrCode: 'SL-ABC123', link: 'https://link/largo', shortLink: 'https://swtrcs.com/s/x', totalItems: 2 },
      smsText: 'Carolina, save $5 and earn points this week!',
      setSmsText: jest.fn(),
      error: '',
      createShoppingList,
      sendMessageToMany,
      reset: jest.fn(),
    }),
  };
});

const products = [
  { name: 'Pollo entero', price: '$1.99' },
  { name: 'Arroz', price: '$3.49' },
];

beforeEach(() => {
  jest.clearAllMocks();
  createShoppingList.mockResolvedValue(true);
  sendMessageToMany.mockResolvedValue({ sent: 1, failed: [] });
});

it('prepara el mensaje con el cliente elegido y lo envía con la imagen del circular', async () => {
  const user = userEvent.setup();
  const onClose = jest.fn();
  renderWithProviders(
    <TestMmsShoppingListModal
      open
      onClose={onClose}
      storeId="s1"
      storeSlug="fine-fare"
      storeName="Fine Fare"
      products={products}
      headline="Ofertas"
      circularId="c1"
      circularFileUrl="https://cdn/flyer.png"
      storeInfobipSenderId="18335550100"
    />
  );

  expect(screen.getByRole('button', { name: 'Preparar el mensaje' })).toBeDisabled();
  await user.type(screen.getByRole('combobox', { name: 'Clientes que reciben la prueba' }), '201');
  await user.click(await screen.findByRole('option', { name: /\+12015550101/ }));
  await user.click(screen.getByRole('button', { name: 'Preparar el mensaje' }));

  expect(createShoppingList).toHaveBeenCalledWith(customer, products, 'prercs');
  expect(await screen.findByText('Carolina, save $5 and earn points this week!')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Enviar a +12015550101' }));

  expect(sendMessageToMany).toHaveBeenCalledWith([customer], products, 'https://cdn/flyer.png', null, 'prercs');
  expect(await screen.findByRole('heading', { name: 'Prueba enviada' })).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Cerrar' }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
});

it('con un circular en PDF no deja enviar hasta subir la imagen', async () => {
  const user = userEvent.setup();
  renderWithProviders(
    <TestMmsShoppingListModal
      open
      onClose={jest.fn()}
      storeId="s1"
      storeSlug="fine-fare"
      storeName="Fine Fare"
      products={products}
      headline="Ofertas"
      circularFileUrl="https://cdn/flyer.pdf"
    />
  );

  await user.type(screen.getByRole('combobox', { name: 'Clientes que reciben la prueba' }), '201');
  await user.click(await screen.findByRole('option', { name: /\+12015550101/ }));
  await user.click(screen.getByRole('button', { name: 'Preparar el mensaje' }));

  expect(await screen.findByText(/El circular es un PDF/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Enviar a +12015550101' })).toBeDisabled();
});
