// CC-126: on wide screens the Log in and Register forms get a picture beside them; on phones and
// tablets only the form is shown. CC-132: the picture is a photo of the clinic reception in a
// rounded panel, with the page's line over a deep-teal band (white on #083F51 at 85% is 9:1+).
// The photo is decorative (alt=""): the line next to it says what matters.
import { PHOTOS } from '../../assets/photos/index.js';
import Logo from './Logo.jsx';

export default function AuthFrame({ children, line }) {
  return (
    <div className="mx-auto grid max-w-6xl items-stretch gap-12 lg:grid-cols-[1fr_minmax(0,28rem)]">
      <div className="relative hidden min-h-[36rem] overflow-hidden rounded-[2rem] shadow-2xl lg:block">
        <img
          src={PHOTOS.reception.src}
          alt=""
          className="cc-ken-burns absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute top-6 left-6 rounded-full bg-brand-900/80 px-4 py-2 backdrop-blur">
          <Logo size={24} tone="light" className="text-base text-white" />
        </div>
        <div className="cc-rise-in absolute right-6 bottom-6 left-6 rounded-3xl bg-brand-900/85 p-6 backdrop-blur">
          <p className="font-display text-3xl leading-tight text-white">{line}</p>
          <p className="mt-2 text-white/80">
            Book, change and get reminders for visits at every ChronoCare clinic.
          </p>
        </div>
      </div>
      <div className="w-full self-center">{children}</div>
    </div>
  );
}
