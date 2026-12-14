// Tests for Find a doctor (CC-42, UC-08). The API is a fake (apiFetch is mocked).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import DoctorListPage from './DoctorListPage';
import DoctorCard from '../components/DoctorCard';
import { apiFetch } from '../api/client';
import { formatDate, formatFee, formatSlot } from '../utils/format';

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }));

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

const LISTS = {
  '/specialisations': {
    data: [
      { id: 1, name: 'Cardiology' },
      { id: 2, name: 'Dermatology' },
    ],
  },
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
  '/services?limit=100': { data: [{ id: 3, name: 'Heart Assessment' }] },
};

const KAVINDU = {
  id: 5,
  name: 'Kavindu Perera',
  specialisation: { id: 1, name: 'Cardiology' },
  clinics: [
    { id: 1, name: 'Colombo Central' },
    { id: 2, name: 'Kandy Medical Centre' },
  ],
  consultationTypes: [
    { id: 1, name: 'In-person' },
    { id: 2, name: 'Video' },
  ],
  fee: '2500.00',
  // 04:00 UTC is 9:30 am in Sri Lanka
  nextAvailableSlot: {
    id: 101,
    startsAt: '2026-11-17T04:00:00.000Z',
    endsAt: '2026-11-17T04:30:00.000Z',
    clinic: { id: 1, name: 'Colombo Central' },
  },
};
const NETHMI = {
  id: 6,
  name: 'Nethmi Silva',
  specialisation: { id: 1, name: 'Cardiology' },
  clinics: [{ id: 1, name: 'Colombo Central' }],
  consultationTypes: [{ id: 1, name: 'In-person' }],
  fee: null,
  nextAvailableSlot: null,
};

const page = (doctors, overrides = {}) => ({
  data: doctors,
  pagination: { page: 1, limit: 10, totalItems: doctors.length, totalPages: 1, ...overrides },
});

// Answers the drop-down lists, and /doctors with whatever doctorsAnswer says.
function api(doctorsAnswer) {
  apiFetch.mockImplementation(async (path) => {
    if (path.startsWith('/doctors')) return doctorsAnswer(path);
    return reply(200, LISTS[path]);
  });
}

const doctorCalls = () =>
  apiFetch.mock.calls.map(([p]) => p).filter((p) => p.startsWith('/doctors'));
const lastDoctorCall = () => new URLSearchParams(doctorCalls().at(-1).split('?')[1]);

function renderAt(path = '/doctors') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/doctors" element={<DoctorListPage />} />
        <Route path="/doctors/:id" element={<p>Profile page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

// Braces matter: a function returned from beforeEach is run as clean-up after the test.
beforeEach(() => {
  apiFetch.mockReset();
});
afterEach(cleanup);

describe('DoctorListPage', () => {
  it('has one page title', async () => {
    api(() => reply(200, page([KAVINDU])));
    renderAt();
    await screen.findByRole('heading', { level: 3, name: 'Dr. Kavindu Perera' });
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Find a doctor' })).toBeTruthy();
  });

  it('shows the doctors from the API: name, clinics, types, fee and next free time', async () => {
    api(() => reply(200, page([KAVINDU, NETHMI])));
    renderAt();

    await screen.findByRole('heading', { level: 3, name: 'Dr. Kavindu Perera' });
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(2);
    expect(screen.getByText('Colombo Central, Kandy Medical Centre')).toBeTruthy();
    expect(screen.getByText('In-person · Video')).toBeTruthy();
    expect(screen.getByText('LKR 2,500.00')).toBeTruthy();
    expect(screen.getByText('Tue 17/11/2026, 9:30 am')).toBeTruthy();
    expect(screen.getByText('No free times at the moment')).toBeTruthy();
    expect(screen.getByText('Fee not set')).toBeTruthy();
    expect(screen.getByText('2 doctors')).toBeTruthy();
  });

  it('gives every View profile button a name that says which doctor it is for', async () => {
    api(() => reply(200, page([KAVINDU, NETHMI])));
    renderAt();
    await screen.findByRole('button', { name: 'View profile of Dr. Kavindu Perera' });
    expect(screen.getAllByRole('button', { name: /^View profile of / })).toHaveLength(2);
  });

  it('TC-SRCH-11 opens the doctor profile when View profile is selected (FR-SRCH-11)', async () => {
    api(() => reply(200, page([KAVINDU])));
    renderAt();
    fireEvent.click(
      await screen.findByRole('button', { name: 'View profile of Dr. Kavindu Perera' }),
    );
    expect(await screen.findByText('Profile page')).toBeTruthy();
  });

  it('fills the drop-downs from the API lists', async () => {
    api(() => reply(200, page([KAVINDU])));
    renderAt();
    await screen.findByRole('heading', { level: 3, name: 'Dr. Kavindu Perera' });
    await waitFor(() => expect(screen.getByRole('option', { name: 'Dermatology' })).toBeTruthy());
    expect(screen.getByRole('option', { name: 'Kandy Medical Centre' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Video' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Heart Assessment' })).toBeTruthy();
  });

  it('shows a loading message, then an error message when the API fails', async () => {
    api(() => reply(500, {}));
    renderAt();
    expect(screen.getByText('Loading doctors…')).toBeTruthy();
    expect((await screen.findByRole('alert')).textContent).toContain('could not be loaded');
  });

  it('says so when there are no doctors and no filters', async () => {
    api(() => reply(200, page([])));
    renderAt();
    expect(await screen.findByText('No doctors to show yet.')).toBeTruthy();
  });
});

describe('searching', () => {
  it('Show results sends every filled-in filter, and shows them as chips', async () => {
    api(() => reply(200, page([KAVINDU])));
    renderAt();
    await screen.findByRole('heading', { level: 3, name: 'Dr. Kavindu Perera' });
    await waitFor(() => expect(screen.getByRole('option', { name: 'Dermatology' })).toBeTruthy());

    fireEvent.change(screen.getByLabelText('Doctor name'), { target: { value: ' perera ' } });
    fireEvent.change(screen.getByLabelText('Specialisation'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Clinic'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Consultation type'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Available from'), { target: { value: '2026-11-20' } });
    fireEvent.click(screen.getByRole('button', { name: 'Show results' }));

    await waitFor(() => expect(lastDoctorCall().get('name')).toBe('perera'));
    const query = lastDoctorCall();
    expect(query.get('specialisationId')).toBe('1');
    expect(query.get('clinicId')).toBe('2');
    expect(query.get('consultationTypeId')).toBe('2');
    expect(query.get('availableFrom')).toBe('2026-11-20');
    expect(query.has('serviceId')).toBe(false); // empty filters are not sent
    expect(screen.getByRole('button', { name: 'Remove filter: Name: perera' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove filter: Cardiology' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove filter: From 20/11/2026' })).toBeTruthy();
  });

  it('opens already filtered from the address, for example from the dashboard', async () => {
    api(() => reply(200, page([KAVINDU])));
    renderAt('/doctors?serviceId=3&clinicId=1');
    await screen.findByRole('heading', { level: 3, name: 'Dr. Kavindu Perera' });
    expect(lastDoctorCall().get('serviceId')).toBe('3');
    expect(lastDoctorCall().get('clinicId')).toBe('1');
    expect(screen.getByText('1 doctor match all your filters')).toBeTruthy();
  });

  it('removing one chip searches again without that filter', async () => {
    api(() => reply(200, page([KAVINDU])));
    renderAt('/doctors?name=perera&clinicId=1');
    await screen.findByRole('heading', { level: 3, name: 'Dr. Kavindu Perera' });

    fireEvent.click(screen.getByRole('button', { name: 'Remove filter: Name: perera' }));

    await waitFor(() => expect(lastDoctorCall().has('name')).toBe(false));
    expect(lastDoctorCall().get('clinicId')).toBe('1');
  });

  it('does not search when the end date is before the start date (UC-08 5b)', async () => {
    api(() => reply(200, page([KAVINDU])));
    renderAt();
    await screen.findByRole('heading', { level: 3, name: 'Dr. Kavindu Perera' });
    const callsBefore = doctorCalls().length;

    fireEvent.change(screen.getByLabelText('Available from'), { target: { value: '2026-11-20' } });
    fireEvent.change(screen.getByLabelText('Available to'), { target: { value: '2026-11-19' } });
    fireEvent.click(screen.getByRole('button', { name: 'Show results' }));

    expect(screen.getByText(/The end date must be on or after the start date/)).toBeTruthy();
    expect(screen.getByLabelText('Available to').getAttribute('aria-invalid')).toBe('true');
    expect(doctorCalls()).toHaveLength(callsBefore);
  });

  it('no results: says so, keeps the chips, and Clear all filters starts again (FR-SRCH-10)', async () => {
    api((path) =>
      path.includes('clinicId=2') ? reply(200, page([])) : reply(200, page([KAVINDU])),
    );
    renderAt('/doctors?clinicId=2');

    expect(await screen.findByText('No doctors match all your filters')).toBeTruthy();
    expect(screen.getByText('Try removing a filter or choosing more dates.')).toBeTruthy();
    // The clinic name appears once the drop-down lists have loaded.
    expect(
      await screen.findByRole('button', { name: 'Remove filter: Kandy Medical Centre' }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Choose more dates' })).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: 'Clear all filters' })[0]);

    await screen.findByRole('heading', { level: 3, name: 'Dr. Kavindu Perera' });
    expect(lastDoctorCall().has('clinicId')).toBe(false);
    expect(screen.queryByLabelText('Active filters')).toBeNull();
  });

  it('Choose more dates moves to the Available from field', async () => {
    api(() => reply(200, page([])));
    renderAt('/doctors?availableFrom=2026-11-20');
    fireEvent.click(await screen.findByRole('button', { name: 'Choose more dates' }));
    await waitFor(() => expect(document.activeElement.id).toBe('availableFrom'));
  });
});

describe('pages', () => {
  it('shows Showing 1–10 of 25, and Next asks for page 2', async () => {
    api((path) => {
      const p = new URLSearchParams(path.split('?')[1]).get('page');
      return reply(
        200,
        page([p === '2' ? NETHMI : KAVINDU], { page: Number(p), totalItems: 25, totalPages: 3 }),
      );
    });
    renderAt();

    await screen.findByRole('heading', { level: 3, name: 'Dr. Kavindu Perera' });
    expect(screen.getByText('Showing 1–10 of 25')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Previous' }).disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));

    await screen.findByRole('heading', { level: 3, name: 'Dr. Nethmi Silva' });
    expect(lastDoctorCall().get('page')).toBe('2');
    expect(screen.getByText('Showing 11–20 of 25')).toBeTruthy();
  });

  it('the last page has Next switched off', async () => {
    api(() => reply(200, page([KAVINDU], { page: 3, totalItems: 25, totalPages: 3 })));
    renderAt('/doctors?page=3');
    await screen.findByRole('heading', { level: 3, name: 'Dr. Kavindu Perera' });
    expect(screen.getByRole('button', { name: 'Next' }).disabled).toBe(true);
  });
});

describe('DoctorCard', () => {
  it('TC-SRCH-11 calls onViewProfile with the doctor when View profile is selected', () => {
    const doctor = {
      id: 1,
      name: 'Dr. Nimal Perera',
      specialisation: 'Cardiology',
      clinics: ['Kandy Clinic'],
      consultationTypes: ['In-person'],
      fee: 3500,
      nextAvailable: null,
    };
    const onViewProfile = vi.fn();
    render(<DoctorCard doctor={doctor} onViewProfile={onViewProfile} />);
    fireEvent.click(screen.getByRole('button', { name: 'View profile of Dr. Nimal Perera' }));
    expect(onViewProfile).toHaveBeenCalledWith(doctor);
  });
});

describe('formats (style guide section 6)', () => {
  it('fees: LKR with a thousands separator, from a number or the API text', () => {
    expect(formatFee(2500)).toBe('LKR 2,500.00');
    expect(formatFee('2500.00')).toBe('LKR 2,500.00');
  });

  it('dates: DD/MM/YYYY', () => {
    expect(formatDate('2026-11-12')).toBe('12/11/2026');
  });

  it('time slots: Sri Lanka time, 12-hour with am/pm', () => {
    expect(formatSlot('2026-11-10T04:00:00.000Z')).toBe('Tue 10/11/2026, 9:30 am');
    expect(formatSlot('2026-11-12T10:30:00.000Z')).toBe('Thu 12/11/2026, 4:00 pm');
    // 20:00 UTC on the 10th is already the next morning in Sri Lanka
    expect(formatSlot('2026-11-10T20:00:00.000Z')).toBe('Wed 11/11/2026, 1:30 am');
  });
});
