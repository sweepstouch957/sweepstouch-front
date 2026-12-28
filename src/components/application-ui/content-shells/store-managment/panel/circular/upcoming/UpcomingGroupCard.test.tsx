/** «Próximo»: todo se lee y se corrige en la tarjeta, sin abrir producto por producto. */
import type { StoreProduct, UpcomingGroup } from '@/services/circular';
import { fireEvent, render, screen } from '@testing-library/react';
import UpcomingGroupCard from './UpcomingGroupCard';

jest.mock('./RegularPricePicker', () => ({ __esModule: true, default: () => null }));

const product = {
  _id: 'p1',
  name: 'Whole Pompano Fish',
  price: '$4.99',
  pending: { from: '2030-12-24', price: '$4.99/lb', originalPrice: '$5.99' },
} as StoreProduct;
const group = { key: 'g', day: '2030-12-24', from: '2030-12-24', circular: null, items: [product] };

it('muestra oferta y regular a la vista y guarda el regular al salir del campo', () => {
  const onPatch = jest.fn();
  const noop = jest.fn();
  render(
    <UpcomingGroupCard
      group={group as unknown as UpcomingGroup}
      artBusy={false}
      agentsBusy={false}
      onEdit={noop}
      onRephoto={noop}
      onPatch={onPatch}
      onPublishProduct={noop}
      onCancelProduct={noop}
      onPublishGroup={noop}
      onOpenArt={noop}
      onOpenAgents={noop}
      onAdd={noop}
    />
  );
  expect(screen.getByDisplayValue('$4.99/lb')).toBeInTheDocument();
  const regular = screen.getByLabelText('Precio regular de Whole Pompano Fish');
  expect(regular).toHaveValue('$5.99');
  fireEvent.change(regular, { target: { value: '$6.99' } });
  fireEvent.blur(regular);
  expect(onPatch).toHaveBeenCalledWith('p1', { originalPrice: '$6.99' }, expect.any(Function));
});
