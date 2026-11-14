import DoctorCard from '../components/DoctorCard';
import { sampleDoctors } from '../data/sampleDoctors';

// First step of doctor search. The doctors prop lets Sprint 3 pass in real data
// (and filtered results) without changing this page.
export default function DoctorListPage({ doctors = sampleDoctors }) {
  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">Find a doctor</h1>
      <p className="mt-2 text-base text-slate-600">Choose a doctor to see their details.</p>

      <h2 className="sr-only">Doctors</h2>
      {doctors.length === 0 ? (
        <p role="status" className="mt-6 text-base text-slate-900">
          No doctors to show yet.
        </p>
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {doctors.map((doctor) => (
            <li key={doctor.id}>
              <DoctorCard doctor={doctor} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
