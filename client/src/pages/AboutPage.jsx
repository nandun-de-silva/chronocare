// About ChronoCare (CC-132): what the system is for and who it helps, with the real number of
// clinics and specialisations from the public API (left out if a request fails).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../api/client';
import Reveal from '../components/ui/Reveal.jsx';
import { CalendarIcon, ClipboardIcon, UsersIcon } from '../components/ui/Icons.jsx';
import { PHOTOS } from '../assets/photos/index.js';

const AUDIENCES = [
  {
    icon: CalendarIcon,
    title: 'Patients',
    text: 'Find a doctor, see real free times, book, reschedule or cancel online and get reminders.',
  },
  {
    icon: UsersIcon,
    title: 'Reception teams',
    text: 'See the day at a glance, mark arrivals, book for patients who call and manage schedules.',
  },
  {
    icon: ClipboardIcon,
    title: 'Doctors and administrators',
    text: 'Doctors set their availability and record visits; administrators manage clinics, services, users and reports.',
  },
];

async function count(path, pick) {
  try {
    const res = await apiFetch(path);
    if (!res.ok) return null;
    const list = pick(await res.json());
    return Array.isArray(list) ? list.length : null;
  } catch {
    return null;
  }
}

export default function AboutPage() {
  const [numbers, setNumbers] = useState({ clinics: null, specialisations: null });

  useEffect(() => {
    let live = true;
    Promise.all([
      count('/faqs', (b) => b.data?.clinics),
      count('/specialisations', (b) => b.data),
    ]).then(([clinics, specialisations]) => live && setNumbers({ clinics, specialisations }));
    return () => {
      live = false;
    };
  }, []);

  const stats = [
    numbers.clinics ? [numbers.clinics, 'clinics'] : null,
    numbers.specialisations ? [numbers.specialisations, 'specialisations'] : null,
    ['24/7', 'online booking'],
  ].filter(Boolean);

  return (
    <div className="space-y-20">
      <section className="grid items-center gap-12 lg:grid-cols-2">
        <div>
          <p className="cc-eyebrow">About ChronoCare</p>
          <h1 className="cc-rise-in mt-4 text-4xl leading-tight font-medium text-brand-900 sm:text-5xl">
            One booking system for every ChronoCare clinic
          </h1>
          <p className="cc-rise-in mt-5 text-lg leading-relaxed text-slate-700">
            ChronoCare replaces phone queues and paper diaries with online booking for patients, a
            live day view for reception teams and simple schedules for doctors.
          </p>
          <dl className="mt-8 flex flex-wrap gap-10">
            {stats.map(([value, label]) => (
              <div key={label}>
                <dt className="sr-only">{label}</dt>
                <dd className="font-display text-5xl text-brand-900">{value}</dd>
                <dd className="text-sm text-slate-600">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="overflow-hidden rounded-[2rem] shadow-2xl">
          <img
            src={PHOTOS.waitingArea.src}
            alt={PHOTOS.waitingArea.alt}
            className="cc-ken-burns aspect-[4/3] w-full object-cover"
          />
        </div>
      </section>

      <section aria-labelledby="who-heading">
        <Reveal>
          <p className="cc-eyebrow">Who it is for</p>
          <h2 id="who-heading" className="mt-3 text-4xl font-medium text-brand-900">
            Built around the people in the clinic
          </h2>
        </Reveal>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {AUDIENCES.map(({ icon: Icon, title, text }, i) => (
            <Reveal
              as="li"
              key={title}
              delay={i * 120}
              className="cc-lift rounded-3xl border border-slate-200 bg-white p-6 shadow-card"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-100 text-brand-700">
                <Icon size={24} />
              </span>
              <h3 className="mt-4 font-display text-2xl text-slate-900">{title}</h3>
              <p className="mt-2 text-slate-700">{text}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      <Reveal
        as="section"
        aria-labelledby="team-heading"
        className="on-brand cc-zoom grid overflow-hidden rounded-[2rem] bg-brand-900 text-white lg:grid-cols-2"
      >
        <div className="p-8 sm:p-12">
          <h2 id="team-heading" className="text-4xl font-medium">
            Our doctors
          </h2>
          <p className="mt-4 text-white/85">
            Every doctor’s profile shows their specialisation, clinics, consultation types and next
            free time, so you can choose who you see.
          </p>
          <Link
            to="/doctors"
            className="cc-press mt-8 inline-flex min-h-11 items-center gap-3 rounded-full bg-mint-300 px-6 py-3 font-semibold text-brand-900 hover:bg-mint-400"
          >
            Meet our doctors <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="min-h-64 overflow-hidden">
          <img
            src={PHOTOS.doctorTeam.src}
            alt={PHOTOS.doctorTeam.alt}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>
      </Reveal>
    </div>
  );
}
