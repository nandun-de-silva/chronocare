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

// tone="light" is for the deep-teal dashboard hero (white at 85% on #083F51 is 9:1+).
export function WelcomeLine({ user, tone = 'dark' }) {
  if (!user) return null;
  const light = tone === 'light';
  return (
    <p className={`flex items-center gap-2 ${light ? 'text-white/85' : 'text-slate-600'}`}>
      <UserIcon size={18} className={`shrink-0 ${light ? 'text-mint-300' : 'text-brand-700'}`} />
      <span>
        Signed in as{' '}
        <span className={`font-semibold ${light ? 'text-white' : 'text-slate-900'}`}>
          {user.fullName}
        </span>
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
          className="cc-lift min-w-36 rounded-3xl border border-slate-200 bg-white px-5 py-4 shadow-card"
        >
          <dt className="text-sm text-slate-600">{item.label}</dt>
          <dd
            className={
              item.small ? 'mt-1 font-semibold' : 'mt-1 font-display text-4xl text-brand-900'
            }
          >
            {item.value}
          </dd>
          {item.extra && <dd className="mt-1 text-sm">{item.extra}</dd>}
        </div>
      ))}
    </dl>
  );
}

// The top of a main dashboard (CC-120 PR 3, CC-132): a deep-teal band with the page's h1 and the
// welcome line on the left and the illustration in a white card on the right (hidden on phones).
// Anything passed as children (a note, links) sits in a white strip under the band, so it keeps
// its normal dark-on-white colours.
export function DashboardHero({ title, user, children }) {
  return (
    <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-card">
      <div className="hero-deep on-brand flex items-center justify-between gap-6 px-6 py-8 sm:px-10">
        <div className="min-w-0 space-y-3">
          <h1 className="cc-rise-in text-3xl font-medium tracking-tight text-white sm:text-4xl">
            {title}
          </h1>
          <WelcomeLine user={user} tone="light" />
        </div>
        <div className="cc-float hidden shrink-0 rounded-3xl bg-white p-3 shadow-2xl sm:block">
          <DashboardIllustration className="h-auto w-36 lg:w-44" />
        </div>
      </div>
      {children && <div className="space-y-2 px-6 py-4 sm:px-10">{children}</div>}
    </div>
  );
}
