import s from "@/components/artikel/Arsip.module.css";

/** Kerangka pemuatan yang serasi dengan tata letak bento. */
export default function Loading() {
  return (
    <div className={s.page} aria-busy="true" aria-label="Memuat artikel">
      <div className={s.in}>
        <div className={s.hd}>
          <div className={`${s.sk} ${s.skTitle}`} />
          <div className={s.side}><div className={`${s.sk} ${s.skLine}`} /></div>
        </div>
      </div>
      <div className={`${s.in} ${s.content}`}>
        <div className={s.bento}>
          <div className={`${s.sk} ${s.skCard} ${s.vf}`} />
          <div className={`${s.sk} ${s.skCard} ${s.vs}`} />
          <div className={`${s.sk} ${s.skCard} ${s.vs}`} />
        </div>
      </div>
    </div>
  );
}
