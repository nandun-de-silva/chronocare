export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-4 text-sm text-slate-500">
        © {new Date().getFullYear()} ChronoCare · CI6125 Group 02
      </div>
    </footer>
  );
}
