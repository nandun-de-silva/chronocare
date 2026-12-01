// Tests for My profile (CC-50, UC-10; CC-5 FR-PPROF-02 to 07). The API is a fake.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import ProfilePage from './ProfilePage';
import { apiFetch } from '../api/client';
import { AuthContext } from '../auth/auth-context';

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

const PROFILE = {
  fullName: 'Kasun Silva',
  email: 'kasun@example.com',
  nicNumber: '199012345678',
  passportNumber: null,
  mobileNumber: '0771234567',
  address: 'Fictional test address 12, Colombo',
  preferredClinicId: 1,
  preferredConsultationTypeId: null,
  preferredContactMethod: 'EMAIL',
  remindersEnabled: true,
  emailCopyEnabled: false,
};

const LISTS = {
  '/clinics': {
    data: [
      { id: 1, name: 'Colombo Central' },
      { id: 2, name: 'Kandy Medical Centre' },
    ],
  },
  '/consultation-types': {
    data: [
      { id: 1, name: 'In-person' },
      { id: 2, name: 'Video' },
    ],
  },
  '/users/me/close-account': { requestedAt: null },
};

// patchReply decides what PATCH /users/me answers.
function mockApi(patchReply = (body) => reply(200, { profile: { ...PROFILE, ...body } })) {
  apiFetch.mockImplementation(async (path, options = {}) => {
    if (path === '/users/me' && options.method === 'PATCH') return patchReply(options.body);
    if (path === '/users/me') return reply(200, PROFILE);
    return reply(200, LISTS[path]);
  });
}

const refresh = vi.fn();

function renderPage() {
  return render(
    <AuthContext.Provider value={{ user: { role: 'PATIENT' }, refresh }}>
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

const patchCalls = () =>
  apiFetch.mock.calls.filter(([path, opts]) => path === '/users/me' && opts?.method === 'PATCH');

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe('ProfilePage', () => {
  it('TC-PPROF-02 shows the patient’s own details and preferences (FR-PPROF-02)', async () => {
    mockApi();
    renderPage();

    expect((await screen.findByLabelText('Full name (required)')).value).toBe('Kasun Silva');
    expect(screen.getByLabelText('Mobile number (required)').value).toBe('0771234567');
    expect(screen.getByLabelText('Address (optional)').value).toBe(
      'Fictional test address 12, Colombo',
    );
    expect(screen.getByLabelText('Preferred clinic').value).toBe('1');
    expect(screen.getByLabelText('Preferred consultation type').value).toBe('');
    expect(screen.getByLabelText('Preferred contact method').value).toBe('EMAIL');
    expect(screen.getByLabelText('Appointment reminder 24 hours before').checked).toBe(true);
    expect(screen.getByLabelText('Email copies of my notifications').checked).toBe(false);
  });

  it('TC-PPROF-07 shows email and NIC read-only, with how to change them (FR-PPROF-07)', async () => {
    mockApi();
    renderPage();

    const email = await screen.findByLabelText('Email address');
    const nic = screen.getByLabelText('NIC number');
    expect(email.value).toBe('kasun@example.com');
    expect(email.readOnly).toBe(true);
    expect(nic.value).toBe('199012345678');
    expect(nic.readOnly).toBe(true);
    expect(screen.getByText(/Email changes need verification/)).toBeTruthy();
    expect(screen.getByText(/Ask the clinic to correct it/)).toBeTruthy();
  });

  it('TC-PPROF-03 TC-PPROF-04 TC-PPROF-06 saves the changes, never sending email or NIC, and confirms (FR-PPROF-03, 04, 06)', async () => {
    mockApi();
    renderPage();

    fireEvent.change(await screen.findByLabelText('Full name (required)'), {
      target: { name: 'fullName', value: 'Kasun Perera' },
    });
    fireEvent.change(screen.getByLabelText('Preferred consultation type'), {
      target: { name: 'preferredConsultationTypeId', value: '2' },
    });
    fireEvent.click(screen.getByLabelText('Email copies of my notifications'));
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText(/Your profile changes were saved/)).toBeTruthy();
    const body = patchCalls()[0][1].body;
    expect(body).toMatchObject({
      fullName: 'Kasun Perera',
      preferredClinicId: 1,
      preferredConsultationTypeId: 2,
      emailCopyEnabled: true,
    });
    expect(body).not.toHaveProperty('email');
    expect(body).not.toHaveProperty('nicNumber');
    expect(refresh).toHaveBeenCalled(); // the header name is reloaded
  });

  it('sends null for "No preference"', async () => {
    mockApi();
    renderPage();

    fireEvent.change(await screen.findByLabelText('Preferred clinic'), {
      target: { name: 'preferredClinicId', value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(patchCalls()).toHaveLength(1));
    expect(patchCalls()[0][1].body.preferredClinicId).toBeNull();
  });

  it('TC-PPROF-05 shows the message under each wrong field (FR-PPROF-05)', async () => {
    mockApi(() =>
      reply(400, {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Please correct the highlighted fields.',
          fields: { mobileNumber: ['Enter a mobile number like 0771234567'] },
        },
      }),
    );
    renderPage();

    fireEvent.change(await screen.findByLabelText('Mobile number (required)'), {
      target: { name: 'mobileNumber', value: '123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText(/Enter a mobile number like 0771234567/)).toBeTruthy();
    expect(screen.getByLabelText('Mobile number (required)').getAttribute('aria-invalid')).toBe(
      'true',
    );
    expect(screen.queryByText(/Your profile changes were saved/)).toBeNull();
  });

  it('keeps what was typed when saving fails (UC-10 7a)', async () => {
    mockApi(() => Promise.reject(new TypeError('Failed to fetch')));
    renderPage();

    fireEvent.change(await screen.findByLabelText('Full name (required)'), {
      target: { name: 'fullName', value: 'Kasun Perera' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText(/Your changes were not saved/)).toBeTruthy();
    expect(screen.getByLabelText('Full name (required)').value).toBe('Kasun Perera');
  });

  it('Cancel puts back the saved profile (UC-10 5a)', async () => {
    mockApi();
    renderPage();

    const name = await screen.findByLabelText('Full name (required)');
    fireEvent.change(name, { target: { name: 'fullName', value: 'Someone Else' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(name.value).toBe('Kasun Silva');
    expect(patchCalls()).toHaveLength(0);
  });

  it('links to change password and includes account closure', async () => {
    mockApi();
    renderPage();

    expect(await screen.findByRole('link', { name: 'Change password' })).toBeTruthy();
    await waitFor(() =>
      expect(apiFetch.mock.calls.some(([path]) => path === '/users/me/close-account')).toBe(true),
    );
  });

  // Review of PR #69: the saved clinic (9) was deactivated, so it is not in the list any more.
  it('clears a preference that is no longer available, says why, and still saves', async () => {
    apiFetch.mockImplementation(async (path, options = {}) => {
      if (path === '/users/me' && options.method === 'PATCH') {
        return reply(200, { profile: { ...PROFILE, ...options.body } });
      }
      if (path === '/users/me') return reply(200, { ...PROFILE, preferredClinicId: 9 });
      return reply(200, LISTS[path]);
    });
    renderPage();

    const clinic = await screen.findByLabelText('Preferred clinic');
    expect(clinic.value).toBe('');
    expect(screen.getByText(/Your previous clinic is no longer available/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Mobile number/), {
      target: { name: 'mobileNumber', value: '0777654321' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText(/Your profile changes were saved/)).toBeTruthy();
    expect(patchCalls()[0][1].body).toMatchObject({
      mobileNumber: '0777654321',
      preferredClinicId: null,
    });
  });

  it('keeps the saved preference when the clinic list could not be loaded', async () => {
    apiFetch.mockImplementation(async (path) => {
      if (path === '/users/me') return reply(200, { ...PROFILE, preferredClinicId: 9 });
      if (path === '/clinics') return reply(500, {});
      return reply(200, LISTS[path]);
    });
    renderPage();

    await screen.findByLabelText('Preferred clinic');
    expect(screen.queryByText(/Your previous clinic is no longer available/)).toBeNull();
  });

  it('says so when the profile cannot be loaded', async () => {
    apiFetch.mockRejectedValue(new TypeError('Failed to fetch'));
    renderPage();

    expect((await screen.findByRole('alert')).textContent).toMatch(/could not be loaded/);
  });
});
