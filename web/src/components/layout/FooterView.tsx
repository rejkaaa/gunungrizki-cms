import type { ReactNode } from "react";
import ThemeToggle from "./ThemeToggle";
import { formatPhone, type OfficeInfo, type SocialKind } from "@/lib/footer-data";
import s from "./FooterView.module.css";

const LPS_URL = "https://apps.lps.go.id/BankPesertaLPSRate";

const ICON: Record<SocialKind, ReactNode> = {
  facebook: <path d="M14.5 20.5v-8h2.6l.4-3h-3V7.7c0-.9.3-1.4 1.5-1.4h1.6V3.6c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.1H8.5v3H11v8" />,
  instagram: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4.5" />
      <circle cx="12" cy="12" r="3.6" />
      <circle cx="16.8" cy="7.2" r=".6" fill="currentColor" />
    </>
  ),
  youtube: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="3.5" />
      <path d="M10.2 9.6v4.8l4.2-2.4z" />
    </>
  ),
};

/** Footer tampilan baru. `logo` = logo putih (slot dari Footer.tsx). */
export default function FooterView({
  office,
  logo,
  privacyHref,
}: {
  office: OfficeInfo;
  logo: ReactNode;
  privacyHref?: string;
}) {
  return (
    <footer className={s.ft}>
      <div className={s.fi}>
        <div className={s.fg}>
          <div>
            <div className={s.fl}>{logo}</div>
            <div className={s.fn}>
              <p>BPR Gunung Rizki berizin dan diawasi oleh Otoritas Jasa Keuangan</p>
              <p>BPR Gunung Rizki merupakan peserta penjaminan LPS. Maksimum nilai simpanan yang dijamin LPS per Nasabah per Bank adalah Rp2 miliar.</p>
              <p>
                Untuk cek Tingkat Bunga Penjaminan LPS, klik{" "}
                <a href={LPS_URL} target="_blank" rel="noopener noreferrer">di sini</a>
              </p>
            </div>
          </div>
          <dl className={s.fc}>
            <div>
              <dt>Kantor Pusat</dt>
              <dd>
                <address>
                  <a href="https://maps.app.goo.gl/dDJgfA2jtVGy3NgHA" target="_blank" rel="noopener noreferrer">
                    {office.address}
                  </a>
                </address>
              </dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd><a href={`mailto:${office.email}`}>{office.email}</a></dd>
            </div>
            <div>
              <dt>WhatsApp</dt>
              <dd>
                <a href={`https://wa.me/${office.whatsapp}`} target="_blank" rel="noopener noreferrer">
                  {formatPhone(office.whatsapp)}
                </a>
              </dd>
            </div>
            <div>
              <dt>Media sosial</dt>
              <dd className={s.fs}>
                {office.socials.map((so) => (
                  <a key={so.kind} href={so.href} target="_blank" rel="noopener noreferrer" aria-label={so.label}>
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      {ICON[so.kind]}
                    </svg>
                  </a>
                ))}
              </dd>
            </div>
          </dl>
        </div>
        <div className={s.cp}>
          <span>© All rights reserved. • {office.legalName} (d/h. {office.formerName})</span>
          {privacyHref && <a className={s.pv} href={privacyHref}>Kebijakan Privasi</a>}
          <ThemeToggle />
        </div>
      </div>
    </footer>
  );
}
