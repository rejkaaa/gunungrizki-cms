import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthContext";
import { getApiErrorMessage } from "@/lib/api";
import ContourArt from "@public/components/illustrations/ContourArt";
import brandLogo from "@public/assets/logonama_warna.png";
import styles from "./LoginPage.module.css";

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login(username, password);
      navigate("/");
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.page} data-ui="login">
      <section className={styles.brandPanel} aria-hidden="true">
        <ContourArt
          viewBox="0 0 1600 900"
          align="xMaxYMid slice"
          cx={1300}
          cy={430}
          count={28}
          step={34}
          r0={40}
          phase={0.9}
          sx={1.25}
          highlight={[9, 17]}
          className={styles.contours}
        />
      </section>

      <section className={styles.loginPanel} aria-label="Masuk ke CMS">
        <div className={styles.loginStack}>
          <img
            className={styles.logo}
            src={brandLogo}
            alt="BPR Gunung Rizki"
            width={198}
            height={33}
          />

          <form className={styles.card} onSubmit={handleSubmit}>
            <header className={styles.cardHeader}>
              <h1>Pengelola Konten</h1>
              <p>BPR Gunung Rizki</p>
            </header>

            {error && (
              <p className={styles.error} role="alert" aria-live="polite">
                {error}
              </p>
            )}

            <div className={styles.fields}>
              <div className={styles.field}>
                <label htmlFor="login-username">Username</label>
                <input
                  id="login-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="login-password">Kata sandi</label>
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button className={styles.submit} type="submit" disabled={submitting}>
              {submitting ? "Masuk..." : "Masuk"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
