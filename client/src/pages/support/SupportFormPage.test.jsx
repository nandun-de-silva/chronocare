// Tests for the Contact support form (CC-44, UC-23). The API is a fake (apiFetch is mocked).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

import SupportFormPage from './SupportFormPage';
import { apiFetch } from '../../api/client';

vi.mock('../../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

function Sent() {
  return <p>sent {useLocation().state.sentReference}</p>;
}

function renderForm() {
  render(
    <MemoryRouter initialEntries={['/support/new']}>
      <Routes>
        <Route path="/support/new" element={<SupportFormPage />} />
        <Route path="/support/:id" element={<Sent />} />
      </Routes>
    </MemoryRouter>,
  );
}

let postReply;

beforeEach(() => {
  apiFetch.mockReset();
  postReply = reply(201, { data: { id: 42, reference: 'SR-2026-00042' } });
  apiFetch.mockImplementation(async (path) => {
    if (path === '/clinics') return reply(200, { data: [{ id: 1, name: 'Colombo Central' }] });
    if (path === '/support/appointment-options') return reply(200, { data: [] });
    return postReply;
  });
});

afterEach(cleanup);

function fill() {
  fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Parking' } });
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Is there parking?' } });
}

describe('SupportFormPage', () => {
  it('shows the no medical details note', () => {
    renderForm();
    expect(screen.getByText(/do not include medical details/i)).toBeTruthy();
  });

  it('sends the request and opens it with the reference', async () => {
    renderForm();
    await screen.findByRole('option', { name: 'Colombo Central' });
    fill();
    fireEvent.change(screen.getByLabelText('Clinic (optional)'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));

    await screen.findByText('sent SR-2026-00042');
    expect(apiFetch).toHaveBeenCalledWith('/support/requests', {
      method: 'POST',
      body: { type: 'INQUIRY', subject: 'Parking', description: 'Is there parking?', clinicId: 1 },
    });
  });

  it('shows a server validation message next to the field and keeps the text', async () => {
    postReply = reply(400, {
      error: { code: 'VALIDATION_ERROR', fields: { subject: ['Enter a subject.'] } },
    });
    renderForm();
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Keep me' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));

    await screen.findByText(/Enter a subject/);
    await waitFor(() => expect(screen.getByLabelText('Message').value).toBe('Keep me'));
  });
});
