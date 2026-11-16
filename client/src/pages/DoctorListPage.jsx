import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { apiFetch } from '../api/client';
import DoctorCard from '../components/DoctorCard';

export default function DoctorListPage() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();

    async function loadDoctors() {
      try {
        setLoading(true);
        setError('');

        const response = await apiFetch('/doctors', {
          method: 'GET',
          signal: controller.signal,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Unable to load doctors.');
        }

        if (!Array.isArray(result.data)) {
          throw new Error('The server returned an invalid doctor list.');
        }

        setDoctors(result.data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Something went wrong while loading doctors.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDoctors();

    return () => controller.abort();
  }, []);

  function handleViewProfile(doctor) {
    navigate(`/doctors/${doctor.id}`);
  }

  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">Find a doctor</h1>

      <p className="mt-2 text-base text-slate-600">
        Choose a doctor to see their details and available appointments.
      </p>

      <h2 className="sr-only">Doctors</h2>

      {loading && (
        <p role="status" className="mt-6 text-base text-slate-700">
          Loading doctors...
        </p>
      )}

      {!loading && error && (
        <div role="alert" className="mt-6 rounded-lg border border-red-300 bg-red-50 p-4">
          <p className="text-base text-red-800">{error}</p>
          <p className="mt-1 text-sm text-red-700">Please refresh the page and try again.</p>
        </div>
      )}

      {!loading && !error && doctors.length === 0 && (
        <p role="status" className="mt-6 text-base text-slate-900">
          No doctors are currently available.
        </p>
      )}

      {!loading && !error && doctors.length > 0 && (
        <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {doctors.map((doctor) => (
            <li key={doctor.id}>
              <DoctorCard doctor={doctor} onViewProfile={handleViewProfile} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
