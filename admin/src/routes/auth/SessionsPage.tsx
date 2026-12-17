import { useEffect, useState } from "react";
import { Monitor, Smartphone } from "lucide-react";
import { api, revokeSession, type SessionItem } from "@/lib/api";
import styles from "./SessionsPage.module.css";

function describeDevice(userAgent: string | null) {
  if (!userAgent) return { label: "Unknown device", mobile: false };
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /OPR\/|Opera/.test(userAgent)
      ? "Opera"
      : /Chrome\//.test(userAgent)
        ? "Chrome"
        : /Firefox\//.test(userAgent)
          ? "Firefox"
          : /Safari\//.test(userAgent)
            ? "Safari"
            : null;
  const os = /Windows/.test(userAgent)
    ? "Windows"
    : /Android/.test(userAgent)
      ? "Android"
      : /iPhone|iPad|iOS/.test(userAgent)
        ? "iOS"
        : /Mac OS X|Macintosh/.test(userAgent)
          ? "macOS"
          : /Linux/.test(userAgent)
            ? "Linux"
            : null;
  const label = [browser, os].filter(Boolean).join(" · ");
  return {
    label: label || "Unknown device",
    mobile: /Android|iPhone|iPad|Mobile/.test(userAgent),
  };
}

export function SessionsPage() {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  async function loadSessions() {
    try {
      const res = await api.get<SessionItem[]>("/auth/sessions");
      setSessions(res.data);
    } finally {
      setLoading(false);
    }
  }

  async function cabut(id: string) {
    if (confirmId !== id) {
      setConfirmId(id);
      return;
    }
    await revokeSession(id);
    setConfirmId(null);
    setSessions((prev) => prev.filter((session) => session.id !== id));
  }

  useEffect(() => {
    loadSessions();
  }, []);

  return (
    <div className={styles.page}>
      <section className={styles.workspace}>
        <div>
          <h1 className={styles.heading}>Active sessions</h1>
          <p className={styles.summary}>
            Kelola perangkat yang sedang menggunakan akun Anda.
          </p>
        </div>

        <p className={styles.note}>
          Mencabut sesi akan langsung mengeluarkan perangkat itu dari CMS. Jika Anda mencabut sesi perangkat ini, Anda akan diminta masuk lagi.
        </p>

        {loading ? (
          <p className={styles.state}>Loading sessions...</p>
        ) : sessions.length === 0 ? (
          <p className={styles.state}>No active sessions.</p>
        ) : (
          <ul className={styles.list}>
            {[...sessions].sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent)).map((session) => {
              const device = describeDevice(session.userAgent);
              const DeviceIcon = device.mobile ? Smartphone : Monitor;
              const confirming = confirmId === session.id;
              return (
                <li key={session.id} className={styles.card}>
                  <span className={styles.icon} aria-hidden="true">
                    <DeviceIcon size={20} />
                  </span>
                  <div className={styles.info}>
                    <p className={styles.device}>
                      {device.label}
                      {session.isCurrent && <span className={styles.current}>Perangkat ini</span>}
                    </p>
                    <p className={styles.meta}>
                      IP {session.ipAddress ?? "-"} · Signed in{" "}
                      {new Date(session.createdAt).toLocaleString("id-ID")}
                    </p>
                    {session.userAgent && (
                      <p className={styles.raw} title={session.userAgent}>
                        {session.userAgent}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => cabut(session.id)}
                    onBlur={() => setConfirmId((id) => (id === session.id ? null : id))}
                    className={`${styles.revoke} ${confirming ? styles.revokeConfirm : ""}`}
                  >
                    {confirming ? "Click again to revoke" : "Revoke session"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
