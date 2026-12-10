import type { Metadata } from "next";
import ContourArt from "@/components/illustrations/ContourArt";
import ArsipBrowser from "@/components/laporan/ArsipBrowser";
import s from "@/components/laporan/Laporan.module.css";
import { getPublishedDocumentArchive } from "@/lib/api";
import { pageMetadata } from "@/lib/site-settings";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Laporan",
    description:
      "Laporan tahunan, laporan keuangan, dan publikasi tata kelola BPR Gunung Rizki Pusaka Utama.",
    path: "/laporan",
  });
}

export default async function LaporanPage() {
  const archive = await getPublishedDocumentArchive();

  return (
    <>
      <section className={s.hero}>
        <ContourArt
          className={s.art}
          viewBox="0 0 1600 900"
          align="xMaxYMid slice"
          cx={1300} cy={430} count={28} step={34} r0={40}
          phase={2.2} sx={1.25} highlight={[9, 17]}
        />
        <div className={s.in}>
          <div className={s.ht}>
            <p className={s.kicker}>Transparansi</p>
            <h1>Laporan &amp; publikasi</h1>
            <p className={s.lead}>Publikasi laporan keuangan dan tata kelola perusahaan.</p>
          </div>
        </div>
      </section>

      <div className={s.sheet}>
        <div className={s.in}>
          <ArsipBrowser initial={archive} />
        </div>
      </div>
    </>
  );
}
