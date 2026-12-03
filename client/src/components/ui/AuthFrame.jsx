// CC-126: on wide screens the Log in and Register forms get a drawing beside them; on phones and
// tablets only the form is shown, exactly as before. The drawing is decorative (aria-hidden).
import { BookingPhoneIllustration } from './Illustration.jsx';

export default function AuthFrame({ children, line }) {
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-12 lg:grid-cols-[1fr_minmax(0,28rem)]">
      <div className="hidden lg:block">
        <BookingPhoneIllustration className="h-auto w-full max-w-sm" />
        <p className="mt-6 max-w-sm font-display text-2xl text-brand-900">{line}</p>
      </div>
      <div className="w-full">{children}</div>
    </div>
  );
}
