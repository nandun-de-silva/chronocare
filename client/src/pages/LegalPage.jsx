// The legal pages (CC-132): Privacy policy (CC-9 PRV-01: what is collected, why, who sees it, how
// long it is kept, how to use your rights), Terms of use and Accessibility. One layout for all
// three: tabs at the top, a contents list beside the sections, each section a white card.
// The facts come from the design documents: CC-30 security design (sections 4.9 and 6), CC-96
// backups (30 days) and the CC-16 decision to keep medical records 7 years after closure.
import { Link, NavLink } from 'react-router-dom';

import Reveal from '../components/ui/Reveal.jsx';

const UPDATED = '7 December 2026';

const PAGES = {
  privacy: {
    title: 'How we look after your data',
    tab: 'Privacy policy',
    noticeVersion: '1.0', // server/prisma/seed.js: change both together
    intro:
      'A plain-language summary of what ChronoCare stores, why, who can see it, how long we keep it and how to use your rights.',
    sections: [
      {
        id: 'collect',
        title: 'What we collect',
        list: [
          'Account: your full name, email address and password. The password is stored only as a secure hash, never as text.',
          'Patient details: mobile number, NIC or passport number, and (if you add them) date of birth, address, preferred clinic, visit type and contact method.',
          'Appointments: the doctor, clinic, time, reason for the visit, every status change and the notes your doctor writes after the visit.',
          'Security records: your sign-in sessions (IP address and browser) and a log of important actions such as log-ins and changes to accounts.',
        ],
      },
      {
        id: 'why',
        title: 'Why we use it',
        text: 'To book, change and remind you about appointments; to let your doctor prepare for and record your visit; to keep your account secure; and to make clinic reports that show numbers, not names. We never sell your data or use it for advertising.',
      },
      {
        id: 'who',
        title: 'Who can see it',
        table: [
          ['You', 'Your profile and all your appointments'],
          ['Your doctor', 'Your details and the notes of visits with them only'],
          ['Receptionist', 'Contact details and bookings, never consultation notes'],
          [
            'Administrator',
            'Accounts, schedules, reports and the security log; a visit note only with a recorded reason',
          ],
        ],
      },
      {
        id: 'protect',
        title: 'How we protect it',
        text: 'Every page uses HTTPS. Passwords are hashed. You stay signed in with a secure cookie that page scripts cannot read, and you are signed out after a period without activity. Accounts lock after repeated wrong passwords, administrators sign in with a second code, and the database is backed up every day in encrypted form.',
      },
      {
        id: 'keep',
        title: 'How long we keep it',
        list: [
          'Ended sign-in sessions and used or expired email links: deleted after 30 days.',
          'Encrypted daily backups: deleted after 30 days.',
          'Appointment records and consultation notes: kept for 7 years after your account is closed, because they are medical records.',
        ],
      },
      {
        id: 'rights',
        title: 'Your rights',
        text: 'Under Sri Lanka’s Personal Data Protection Act No. 9 of 2022 you can see and correct your details on your Profile page, ask what we hold about you, and ask us to close your account and erase what we are allowed to erase (Profile, then Close account).',
      },
      {
        id: 'cookies',
        title: 'Cookies',
        text: 'ChronoCare uses one essential cookie to keep you signed in. There are no tracking or advertising cookies, so there is no cookie banner.',
      },
      {
        id: 'contact',
        title: 'Contact us',
        text: 'For a question about your data, log in and send a support request, or contact your clinic (see Help and clinic contacts).',
      },
    ],
  },
  terms: {
    title: 'Terms of use',
    tab: 'Terms of use',
    intro: 'The simple rules for using ChronoCare to book and manage clinic appointments.',
    sections: [
      {
        id: 'account',
        title: 'Your account',
        text: 'Give your real name and contact details, keep your password to yourself and tell the clinic if you think someone else has used your account. One account is for one person.',
      },
      {
        id: 'booking',
        title: 'Booking',
        text: 'A time you choose is held for you for a short time while you confirm. Your booking is confirmed when you see the reference number. Please arrive a few minutes early for an in-person visit.',
      },
      {
        id: 'changes',
        title: 'Changing or cancelling',
        text: 'You can reschedule or cancel online up to 2 hours before the start time. After that, please call the clinic. The clinic may need to move or cancel a visit, for example if a doctor is unwell; we tell you by email and in your notifications.',
      },
      {
        id: 'medical',
        title: 'Not for emergencies',
        text: 'ChronoCare books appointments; it does not give medical advice. In an emergency call 1990 (Suwa Seriya ambulance) or go to the nearest hospital.',
      },
      {
        id: 'fair',
        title: 'Fair use',
        text: 'Do not try to break, overload or get around the security of the system, and do not book times you do not mean to use. Accounts that do this may be closed.',
      },
    ],
  },
  accessibility: {
    title: 'Accessibility',
    tab: 'Accessibility',
    intro: 'We want everyone to be able to book a visit, whatever device or support they use.',
    sections: [
      {
        id: 'standard',
        title: 'What we aim for',
        text: 'ChronoCare is built to meet WCAG 2.1 level AA: text contrast of at least 4.5:1, every action usable with a keyboard, a visible focus ring, labels on every form field and messages that screen readers announce.',
      },
      {
        id: 'devices',
        title: 'Any screen size',
        text: 'Every page works from a 360 px phone to a wide desktop screen without sideways scrolling, and buttons on phones are at least 44 px tall so they are easy to tap.',
      },
      {
        id: 'motion',
        title: 'Less motion',
        text: 'Sections slide in and photos move gently. If you turn on “reduce motion” in your device settings, ChronoCare shows everything at once and nothing moves.',
      },
      {
        id: 'help',
        title: 'Need help?',
        text: 'If something is hard to use, send a support request or call your clinic and the reception team can book for you.',
      },
    ],
  },
};

const tabClass = ({ isActive }) =>
  `inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors duration-200 ${
    isActive ? 'bg-brand-900 text-white' : 'text-brand-700 hover:bg-white'
  }`;

function Section({ section, index }) {
  return (
    <Reveal
      as="section"
      id={section.id}
      aria-labelledby={`${section.id}-heading`}
      className="scroll-mt-28 rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8"
    >
      <h2 id={`${section.id}-heading`} className="text-2xl font-medium text-brand-900">
        {index + 1}. {section.title}
      </h2>
      {section.text && <p className="mt-3 leading-relaxed text-slate-700">{section.text}</p>}
      {section.list && (
        <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-slate-700">
          {section.list.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      {section.table && (
        <div className="mt-4 overflow-x-auto">
          <table className="cc-table">
            <thead>
              <tr>
                <th scope="col">Who</th>
                <th scope="col">What they can see</th>
              </tr>
            </thead>
            <tbody>
              {section.table.map(([who, what]) => (
                <tr key={who}>
                  <th scope="row" className="font-semibold text-slate-900">
                    {who}
                  </th>
                  <td>{what}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Reveal>
  );
}

export default function LegalPage({ page }) {
  const content = PAGES[page] ?? PAGES.privacy;
  return (
    <div className="space-y-10">
      <header className="max-w-3xl">
        <nav
          aria-label="Legal pages"
          className="inline-flex flex-wrap gap-1 rounded-full bg-mint-100 p-1"
        >
          <NavLink to="/privacy" className={tabClass}>
            Privacy policy
          </NavLink>
          <NavLink to="/terms" className={tabClass}>
            Terms of use
          </NavLink>
          <NavLink to="/accessibility" className={tabClass}>
            Accessibility
          </NavLink>
        </nav>
        <h1 className="cc-rise-in mt-6 text-4xl font-medium leading-tight text-brand-900 sm:text-5xl">
          {content.title}
        </h1>
        <p className="cc-rise-in mt-4 text-lg text-slate-700">{content.intro}</p>
        <p className="mt-2 text-sm text-slate-600">
          Last updated {UPDATED}.
          {content.noticeVersion &&
            ` The privacy notice you accept when you register (version ${content.noticeVersion}) is the short form of this page.`}
        </p>
      </header>

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <nav
          aria-label="On this page"
          className="rounded-3xl bg-white p-4 shadow-card lg:sticky lg:top-28 lg:w-64 lg:shrink-0"
        >
          <p className="cc-eyebrow px-3 pb-2">On this page</p>
          <ol className="space-y-1">
            {content.sections.map((s, i) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="flex min-h-11 items-center rounded-xl px-3 text-slate-700 transition-colors duration-200 hover:bg-mint-100 hover:text-brand-900"
                >
                  {i + 1}. {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="min-w-0 flex-1 space-y-5">
          {content.sections.map((s, i) => (
            <Section key={s.id} section={s} index={i} />
          ))}
          <p className="text-sm text-slate-600">
            Questions? See{' '}
            <Link to="/help" className="text-brand-700 underline">
              Help and clinic contacts
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
