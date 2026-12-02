// Dashboard pieces (CC-120, style guide 5.6): a welcome line with the person's name and role, and
// the key numbers as cards. A <dl> keeps each number with its label for screen readers.
import { UserIcon } from './Icons.jsx';
import DashboardIllustration from './Illustration.jsx';

const ROLE_LABEL = {
  PATIENT: 'Patient',
  DOCTOR: 'Doctor',
  RECEPTIONIST: 'Receptionist',
  ADMIN: 'Administrator',
};

export function WelcomeLine({ user }) {
  if (!user) return null;
  return (
    <p className="flex items-center gap-2 text-slate-600">
      <UserIcon size={18} className="shrink-0 text-brand-700" />
      <span>
        Signed in as <span className="font-semibold text-slate-900">{user.fullName}</span>
        {ROLE_LABEL[user.role] ? ` · ${ROLE_LABEL[user.role]}` : ''}
      </span>
    </p>
  );
}

// items: [{ label, value, extra?, small? }]. `extra` is an optional line or link under the number;
// `small` shows a value that is a sentence or link at normal size instead of a big number.
export function StatCards({ label, items }) {
  return (
    <dl aria-label={label} className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
      {items.map((item) => (
        <div
          key={item.label}
          className="min-w-32 rounded-2xl border border-slate-200 border-l-4 border-l-brand-600 bg-white px-4 py-3 shadow-card"
        >
          <dt className="text-sm text-slate-600">{item.label}</dt>
          <dd className={item.small ? 'mt-1 font-semibold' : 'text-2xl font-bold text-slate-900'}>
            {item.value}
          </dd>
          {item.extra && <dd className="mt-1 text-sm">{item.extra}</dd>}
        </div>
      ))}
    </dl>
  );
}

// The top of a main dashboard (CC-120 PR 3): a soft brand-light panel with the page's h1 and
// welcome line on the left and the illustration on the right (hidden on phones to save room).
export function DashboardHero({ title, user, children }) {
  return (
    <div className="flex items-center justify-between gap-6 rounded-2xl border border-brand-100 bg-brand-50 px-5 py-6 sm:px-8">
      <div className="min-w-0 space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        <WelcomeLine user={user} />
        {children}
      </div>
      <DashboardIllustration className="hidden h-auto w-44 shrink-0 sm:block lg:w-52" />
    </div>
  );
}
