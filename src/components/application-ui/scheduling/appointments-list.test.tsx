import { ConfirmProvider } from '@/components/base/confirm';
import { api } from '@/libs/axios';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from 'src/test-utils/render';
import AppointmentsList from './appointments-list';

jest.mock('@/libs/axios', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));
jest.mock('@/hooks/use-auth', () => ({
  useAuth: () => ({
    user: { _id: 'u1', email: 'ana@sweepstouch.com', firstName: 'Ana', lastName: 'Ríos' },
  }),
}));

const http = api as jest.Mocked<typeof api>;

const slots = [
  { _id: 's1', date: '2999-03-01', time: '09:00', available: true },
  { _id: 's2', date: '2999-03-01', time: '11:00', available: false },
];
const appointments = [
  {
    _id: 'a1',
    slotId: slots[1],
    leadId: 'lead-1',
    storeName: 'La Bodega',
    contactName: 'Ana Pérez',
    status: 'scheduled',
    meetingLink: 'https://meet.example/abc',
    createdAt: '2026-01-01T10:00:00.000Z',
  },
];
const storeRequests = [
  {
    _id: 'lead-2',
    storeName: 'Super Uno',
    contactName: 'Luis Gómez',
    status: 'pending',
    demoDate: '2999-02-03',
    demoTimeSlot: '09:30',
    createdAt: '2026-01-02T10:00:00.000Z',
  },
];

const renderAgenda = () =>
  renderWithProviders(
    <ConfirmProvider>
      <AppointmentsList />
    </ConfirmProvider>
  );

beforeEach(() => {
  jest.clearAllMocks();
  http.get.mockImplementation(async (url: string) => {
    if (url === '/scheduling/slots') return { data: { data: slots } };
    if (url === '/scheduling/appointments') return { data: { data: appointments } };
    return { data: storeRequests };
  });
});

describe('Citas y agenda', () => {
  it('muestra el resumen y la lista en español, y filtra por confirmar', async () => {
    renderAgenda();

    expect(screen.getByRole('heading', { name: 'Citas y agenda' })).toBeInTheDocument();
    const row = await screen.findByRole('button', { name: 'Ver detalles de la cita con Super Uno' });
    expect(within(row).getByText('3 de febrero de 2999 · 9:30 AM')).toBeInTheDocument();
    expect(within(row).getByText('Por confirmar')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /La Bodega/ })).toHaveTextContent('Agendada');

    await userEvent.click(screen.getByRole('button', { name: 'Por confirmar' }));
    expect(screen.queryByRole('button', { name: /La Bodega/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Confirmadas' }));
    expect(screen.queryByRole('button', { name: /Super Uno/ })).not.toBeInTheDocument();
  });

  it('abre el detalle y cambia la fecha de una solicitud', async () => {
    http.patch.mockResolvedValue({
      data: { data: { ...storeRequests[0], demoDate: '2999-02-10', demoTimeSlot: '15:00' } },
    });
    renderAgenda();

    await userEvent.click(await screen.findByRole('button', { name: /Super Uno/ }));
    expect(await screen.findByText('Solicitud de tienda'.toUpperCase())).toBeInTheDocument();
    expect(screen.getByText('Esta cita todavía no tiene enlace de videollamada.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Cambiar fecha y hora' }));
    fireEvent.change(screen.getByLabelText('Nueva fecha'), { target: { value: '2999-02-10' } });
    fireEvent.change(screen.getByLabelText('Nueva hora'), { target: { value: '15:00' } });
    await userEvent.click(screen.getByRole('button', { name: 'Guardar nueva fecha' }));

    await waitFor(() =>
      expect(http.patch).toHaveBeenCalledWith('/store/request/lead-2', {
        demoDate: '2999-02-10',
        demoTimeSlot: '15:00',
      })
    );
    // El panel queda con la fecha nueva sin cerrarlo.
    expect(await screen.findByText('3:00 PM')).toBeInTheDocument();
  });

  it('la cita con videollamada ofrece entrar; el cambio va al servicio de agenda', async () => {
    http.patch.mockResolvedValue({ data: { data: { ...appointments[0] } } });
    renderAgenda();

    await userEvent.click(await screen.findByRole('button', { name: /La Bodega/ }));
    expect(await screen.findByRole('link', { name: 'Entrar a la videollamada' })).toHaveAttribute(
      'href',
      'https://meet.example/abc'
    );

    await userEvent.click(screen.getByRole('button', { name: 'Cambiar fecha y hora' }));
    // Con el formulario abierto el único botón principal es el de guardar.
    expect(screen.queryByRole('link', { name: 'Entrar a la videollamada' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Nueva fecha'), { target: { value: '2999-04-01' } });
    fireEvent.change(screen.getByLabelText('Nueva hora'), { target: { value: '10:30' } });
    await userEvent.click(screen.getByRole('button', { name: 'Guardar nueva fecha' }));

    await waitFor(() =>
      expect(http.patch).toHaveBeenCalledWith('/scheduling/appointments/a1/reschedule', {
        date: '2999-04-01',
        time: '10:30',
        scheduledAt: '2999-04-01T10:30:00',
      })
    );
  });

  it('«Agregar horario» pide día y hora y lo guarda a nombre de quien tiene la sesión', async () => {
    http.post.mockResolvedValue({ data: { data: { _id: 's9' } } });
    renderAgenda();

    await userEvent.click(screen.getByRole('button', { name: 'Agregar horario' }));
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Agregar horario' })
    );
    expect(await screen.findByText('Elige la hora')).toBeInTheDocument();
    expect(http.post).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Día'), { target: { value: '2020-01-01' } });
    fireEvent.change(screen.getByLabelText('Hora de inicio'), { target: { value: '09:00' } });
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Agregar horario' })
    );
    expect(await screen.findByText(/Ese día ya pasó/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Día'), { target: { value: '2999-03-02' } });
    expect(screen.getByText('Quedas disponible de 9:00 AM a 10:00 AM.')).toBeInTheDocument();
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Agregar horario' })
    );

    await waitFor(() =>
      expect(http.post).toHaveBeenCalledWith('/scheduling/slots', {
        date: '2999-03-02',
        time: '09:00',
        agentId: 'u1',
        agentEmail: 'ana@sweepstouch.com',
        agentName: 'Ana Ríos',
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('«Mis horarios» lista sólo los libres y quitar uno pide confirmación', async () => {
    http.delete.mockResolvedValue({ data: { message: 'ok' } });
    renderAgenda();

    await userEvent.click(screen.getByRole('button', { name: 'Mis horarios' }));
    expect(await screen.findByText('9:00 AM a 10:00 AM')).toBeInTheDocument();
    expect(screen.queryByText('11:00 AM a 12:00 PM')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Quitar' }));
    expect(await screen.findByText('¿Quitar este horario?')).toBeInTheDocument();
    expect(http.delete).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Sí, quitar' }));
    await waitFor(() => expect(http.delete).toHaveBeenCalledWith('/scheduling/slots/s1'));
  });
});
