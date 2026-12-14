// Tests for the audit log page (CC-57, UC-07). The API is a fake (apiFetch is mocked).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import AuditLogPage from './AuditLogPage';
import { actionLabel } from './audit-labels';
import { apiFetch } from '../../api/client';

vi.mock('../../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });
const ENTRY = {
  id: '9',
  createdAt: '2026-11-24T04:00:00.000Z',
  user: 'admin@example.com',
  action: 'ROLE_CHANGED',
  recordType: 'User',
  recordId: '42',
  ipAddress: '203.0.113.10',
};
const PAGE = { entries: [ENTRY], actions: ['ROLE_CHANGED'], total: 1, page: 1, pageSize: 20 };

const show = () =>
  render(
    <MemoryRouter>
      <AuditLogPage />
    </MemoryRouter>,
  );

beforeEach(() => {
  apiFetch.mockReset();
  apiFetch.mockResolvedValue(reply(200, PAGE));
});
afterEach(cleanup);

describe('AuditLogPage', () => {
  it('turns action codes into words', () => {
    expect(actionLabel('LOGIN_FAILED')).toBe('Login failed');
    expect(actionLabel('NOTE_VIEWED:COMPLAINT')).toBe('Note viewed complaint');
  });

  it('shows entries and has no edit or delete control', async () => {
    show();
    expect((await screen.findAllByText('admin@example.com')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('User #42').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /edit|delete/i })).toBeNull();
  });

  it.each([
    ['results=20', 'Patient search (20 matches)'],
    ['results=1', 'Patient search (1 match)'],
    ['results=0', 'Patient search (0 matches)'],
  ])('CC-112 shows a patient search stored as %s as "%s"', async (recordId, text) => {
    const entry = { ...ENTRY, action: 'PATIENT_SEARCH', recordType: 'Patient', recordId };
    apiFetch.mockResolvedValue(reply(200, { ...PAGE, entries: [entry] }));
    show();
    expect((await screen.findAllByText(text)).length).toBeGreaterThan(0);
    expect(screen.queryByText(/results=/)).toBeNull();
  });

  it('CC-112 keeps the record number of every other action', async () => {
    const entry = { ...ENTRY, action: 'PATIENT_RECORD_VIEWED', recordType: 'Patient' };
    apiFetch.mockResolvedValue(reply(200, { ...PAGE, entries: [entry] }));
    show();
    expect((await screen.findAllByText('Patient #42')).length).toBeGreaterThan(0);
  });

  it('sends the chosen action to the API', async () => {
    show();
    await screen.findByRole('option', { name: 'Role changed' });
    fireEvent.change(screen.getByLabelText('Action'), { target: { value: 'ROLE_CHANGED' } });
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/admin/audit-log?page=1&action=ROLE_CHANGED'),
    );
  });

  it('says so when nothing matches', async () => {
    apiFetch.mockResolvedValue(reply(200, { ...PAGE, entries: [], total: 0 }));
    show();
    expect(await screen.findByText('No entries match these filters.')).toBeTruthy();
  });
});
