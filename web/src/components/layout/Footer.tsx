export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-slate-600">
        <p className="font-semibold text-slate-800">
          PT BPR Gunung Rizki Pusaka Utama
        </p>
        <p className="mt-1">
          Terdaftar dan diawasi oleh Otoritas Jasa Keuangan
        </p>
        <p className="mt-6 text-xs text-slate-400">
          &copy; {new Date().getFullYear()} BPR Gunung Rizki Pusaka Utama
        </p>
      </div>
    </footer>
  );
}
