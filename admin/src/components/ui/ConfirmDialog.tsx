import { createContext, useCallback, useContext, useState } from "react";
import { AlertTriangle } from "lucide-react";

type Opsi = {
  judul: string;
  pesan: string;
  teksSetuju?: string;
  berbahaya?: boolean;
};

type Resolver = (setuju: boolean) => void;

const ConfirmContext = createContext<((opsi: Opsi) => Promise<boolean>) | null>(
  null,
);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [opsi, setOpsi] = useState<Opsi | null>(null);
  const [resolver, setResolver] = useState<{ fn: Resolver } | null>(null);

  const confirm = useCallback((o: Opsi) => {
    setOpsi(o);
    return new Promise<boolean>((resolve) => {
      setResolver({ fn: resolve });
    });
  }, []);

  function tutup(setuju: boolean) {
    resolver?.fn(setuju);
    setOpsi(null);
    setResolver(null);
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}

      {opsi && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => tutup(false)}
        >
          <div
            className="w-full max-w-md rounded-lg bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex gap-4">
              {opsi.berbahaya && (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50">
                  <AlertTriangle size={20} className="text-red-600" />
                </div>
              )}

              <div>
                <h2 className="font-semibold text-slate-800">{opsi.judul}</h2>
                <p className="mt-1 text-sm text-slate-600">{opsi.pesan}</p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => tutup(false)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                onClick={() => tutup(true)}
                autoFocus
                className={`rounded-md px-4 py-2 text-sm font-medium text-white ${
                  opsi.berbahaya
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-brand-600 hover:bg-brand-700"
                }`}
              >
                {opsi.teksSetuju ?? "Lanjutkan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);

  if (!ctx) {
    throw new Error("useConfirm harus dipakai di dalam ConfirmProvider");
  }

  return ctx;
}
