// Shared page pieces (CC-120, style guide 5.6): the page title area, a card, and the empty,
// loading and error states. They only change how a page looks, never what it does.
import { AlertIcon, InboxIcon } from './Icons.jsx';

// The title area at the top of a page: the one h1 of the page, an optional line under it,
// and optional actions (buttons or links) on the right, under the title on phones.
export function PageHeader({ title, subtitle, actions, className = '' }) {
  return (
    <div
      className={`mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between ${className}`}
    >
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-slate-600">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

// A white card with a soft border and shadow. `as` lets a card be a section or an article.
export function Card({ as: Tag = 'div', className = '', children, ...rest }) {
  return (
    <Tag className={`cc-card ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

// Nothing to show yet: an icon and one helpful line, with an optional next step.
export function EmptyState({ message, action, icon: IconComponent = InboxIcon, className = '' }) {
  return (
    <div
      className={`flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center ${className}`}
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        <IconComponent size={24} />
      </span>
      <p className="text-slate-700">{message}</p>
      {action}
    </div>
  );
}

// Still loading. role="status" makes screen readers announce the text politely.
export function LoadingState({ message = 'Loading…', className = '' }) {
  return (
    <p role="status" className={`flex items-center gap-3 py-6 text-slate-700 ${className}`}>
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-brand-600 border-t-transparent motion-reduce:animate-none"
      />
      {message}
    </p>
  );
}

// Something went wrong. role="alert" is announced at once; the icon and text say the same.
export function ErrorState({ message, children, className = '' }) {
  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-red-800 ${className}`}
    >
      <AlertIcon size={20} className="mt-0.5 shrink-0" />
      <div>
        <p>{message}</p>
        {children}
      </div>
    </div>
  );
}
