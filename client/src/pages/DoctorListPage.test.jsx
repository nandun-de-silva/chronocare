import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import DoctorListPage from './DoctorListPage';
import DoctorCard from '../components/DoctorCard';
import { sampleDoctors } from '../data/sampleDoctors';
import { formatFee } from '../utils/format';

afterEach(cleanup);

describe('DoctorListPage', () => {
  it('has one page title', () => {
    render(<DoctorListPage />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Find a doctor' })).toBeTruthy();
  });

  it('shows one card for each doctor in the sample data', () => {
    render(<DoctorListPage />);
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(sampleDoctors.length);
    for (const doctor of sampleDoctors) {
      expect(screen.getByRole('heading', { level: 3, name: doctor.name })).toBeTruthy();
    }
  });

  it('shows the fee in the LKR format from the style guide', () => {
    render(<DoctorListPage />);
    expect(formatFee(2500)).toBe('LKR 2,500.00');
    expect(screen.getByText('LKR 2,500.00')).toBeTruthy();
  });

  it('gives every View profile button a name that says which doctor it is for', () => {
    render(<DoctorListPage />);
    expect(screen.getAllByRole('button', { name: /^View profile of / })).toHaveLength(
      sampleDoctors.length,
    );
  });

  it('says so when there are no doctors', () => {
    render(<DoctorListPage doctors={[]} />);
    expect(screen.getByRole('status').textContent).toBe('No doctors to show yet.');
    expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0);
  });
});

describe('DoctorCard', () => {
  it('calls onViewProfile with the doctor when View profile is selected', () => {
    const onViewProfile = vi.fn();
    render(<DoctorCard doctor={sampleDoctors[0]} onViewProfile={onViewProfile} />);
    fireEvent.click(screen.getByRole('button', { name: 'View profile of Dr. Nimal Perera' }));
    expect(onViewProfile).toHaveBeenCalledWith(sampleDoctors[0]);
  });
});
