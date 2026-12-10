import { useEffect, useState } from "react";
import { api, revokeSession, type SessionItem } from "@/lib/api";

export function SessionsPage() {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadSessions() {
    try {
      const res = await api.get<SessionItem[]>("/auth/sessions");
      setSessions(res.data);
    } finally {
      setLoading(false);
    }
  }

  async function cabut(id: string) {
    await revokeSession(id);
    setSessions((prev) => prev.filter((session) => session.id !== id));
  }

  useEffect(() => {
    loadSessions();
  }, []);

  if (loading) {
    return <p className="p-6">Loading sessions...</p>;
  }

  return (
    <section className="p-6">
      <h1 className="text-2xl font-bold text-slate-800">Active sessions</h1>

      <p className="mt-2 text-sm text-slate-500">
        Kelola perangkat yang sedang menggunakan akun Anda.
      </p>

      <div className="mt-6 space-y-3">
        {sessions.length === 0 ? (
          <p className="text-slate-500">No active sessions.</p>
        ) : (
          sessions.map((session) => (
            <div
              key={session.id}
              className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4"
            >
              <div>
                <p className="font-medium text-slate-800">
                  {session.userAgent ?? "Unknown device"}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  IP: {session.ipAddress ?? "-"}
                </p>

                <p className="text-sm text-slate-500">
                  Signed in: {new Date(session.createdAt).toLocaleString("id-ID")}
                </p>
              </div>

              <button
                type="button"
                onClick={() => cabut(session.id)}
                className="rounded-md border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                Revoke session
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
