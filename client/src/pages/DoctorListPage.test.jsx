import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

import DoctorListPage from './DoctorListPage';
import DoctorCard from '../components/DoctorCard';
import { apiFetch } from '../api/client';
import { formatFee } from '../utils/format';

vi.mock('../api/client', () => ({
  apiFetch: vi.fn(),
}));

const doctors = [
  {
    id: 19,
    name: 'Akila Bandara',
    biography: 'Fictional doctor profile for development testing.',
    specialisation: {
      id: 4,
      name: 'Paediatrics',
    },
    clinics: [
      {
        id: 2,
        name: 'ChronoCare Kandy Medical Centre',
        address: '25 Sample Road',
        city: 'Kandy',
      },
    ],
    services: [
      {
        id: 7,
        name: 'Child Health Assessment',
        description: 'Development test service.',
        usualDuration: 30,
      },
    ],
    consultationTypes: [
      {
        id: 1,
        name: 'In-person',
        description: 'Consultation at a clinic.',
      },
      {
        id: 2,
        name: 'Video',
        description: 'Remote video consultation.',
      },
    ],
    fee: 2500,
  },
];

function renderDoctorList() {
  return render(
    <MemoryRouter initialEntries={['/doctors']}>
      <Routes>
        <Route path="/doctors" element={<DoctorListPage />} />
        <Route path="/doctors/:doctorId" element={<ProfileDestination />} />
      </Routes>
    </MemoryRouter>,
  );
}

function ProfileDestination() {
  const location = useLocation();

  return <p>Profile destination: {location.pathname}</p>;
}

beforeEach(() => {
  apiFetch.mockResolvedValue({
    ok: true,
    json: async () => ({
      success: true,
      data: doctors,
    }),
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('DoctorListPage', () => {
  it('has one page title', async () => {
    renderDoctorList();

    expect(screen.getByRole('heading', { level: 1, name: 'Find a doctor' })).toBeTruthy();

    await screen.findByRole('heading', { level: 3, name: 'Akila Bandara' });
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('fetches doctors from the public API', async () => {
    renderDoctorList();

    await screen.findByRole('heading', { level: 3, name: 'Akila Bandara' });

    expect(apiFetch).toHaveBeenCalledWith('/doctors', expect.objectContaining({ method: 'GET' }));
  });

  it('displays the real doctor information returned by the API', async () => {
    renderDoctorList();

    expect(await screen.findByText('Paediatrics')).toBeTruthy();
    expect(screen.getByText('ChronoCare Kandy Medical Centre')).toBeTruthy();
    expect(screen.getByText('In-person · Video')).toBeTruthy();
  });

  it('shows the fee in the LKR format', async () => {
    renderDoctorList();

    expect(formatFee(2500)).toBe('LKR 2,500.00');
    expect(await screen.findByText('LKR 2,500.00')).toBeTruthy();
  });

  it('shows a message when the API returns no doctors', async () => {
    apiFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: [],
      }),
    });

    renderDoctorList();

    expect(await screen.findByText('No doctors are currently available.')).toBeTruthy();
  });

  it('shows an error when the API request fails', async () => {
    apiFetch.mockResolvedValue({
      ok: false,
      json: async () => ({
        success: false,
        message: 'Unable to load doctors.',
      }),
    });

    renderDoctorList();

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText('Unable to load doctors.')).toBeTruthy();
  });

  it('shows a loading message while the API request is pending', () => {
    apiFetch.mockReturnValue(new Promise(() => {}));

    renderDoctorList();

    expect(screen.getByRole('status').textContent).toBe('Loading doctors...');
  });

  it('navigates to the selected doctor profile', async () => {
    renderDoctorList();

    const button = await screen.findByRole('button', {
      name: 'View profile of Akila Bandara',
    });

    fireEvent.click(button);

    expect(await screen.findByText('Profile destination: /doctors/19')).toBeTruthy();
  });
});

describe('DoctorCard', () => {
  it('calls onViewProfile with the selected doctor', () => {
    const onViewProfile = vi.fn();

    render(<DoctorCard doctor={doctors[0]} onViewProfile={onViewProfile} />);

    fireEvent.click(screen.getByRole('button', { name: 'View profile of Akila Bandara' }));

    expect(onViewProfile).toHaveBeenCalledWith(doctors[0]);
  });

  it('handles a doctor whose fee is unavailable', () => {
    render(<DoctorCard doctor={{ ...doctors[0], fee: null }} />);

    expect(screen.getByText('Fee not available')).toBeTruthy();
  });
});
