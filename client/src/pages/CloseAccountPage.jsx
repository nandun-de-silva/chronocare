// Temporary home for the closure section until the profile page (CC-50) includes it.
import CloseAccountSection from '../components/CloseAccountSection.jsx';

export default function CloseAccountPage() {
  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-3xl font-bold">My account</h1>
      <CloseAccountSection />
    </section>
  );
}
