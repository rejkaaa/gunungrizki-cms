"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import ContourArt from "./ContourArt";
import type { ServiceGroup } from "@/lib/home-data";
import s from "./ServicePanels.module.css";

const Arrow = () => (
  <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 10h12M11 5l5 5-5 5" />
  </svg>
);

export default function ServicePanels({ groups }: { groups: readonly ServiceGroup[] }) {
  const [active, setActive] = useState(0);
  return (
    <div className={s.pns}>
      {groups.map((g, k) => (
        <Link
          key={g.key}
          href={g.href}
          className={`${s.pn} ${k === active ? s.on : ""}`}
          style={
            { "--rz-bg1": g.palette.bg, "--rz-ln": g.palette.line, "--rz-hl": g.palette.hl } as CSSProperties
          }
          onMouseEnter={() => setActive(k)}
          onFocus={() => setActive(k)}
        >
          <ContourArt
            className={s.pa}
            viewBox="0 0 600 600"
            align="xMaxYMax slice"
            cx={470} cy={470} count={26} step={26} r0={20}
            phase={g.phase} highlight={[8, 16]}
          />
          <p className={s.pd}>{g.description}</p>
          <div className={s.pt}>
            <h3>{g.name}</h3>
            <span className={s.ar}><Arrow /></span>
          </div>
        </Link>
      ))}
    </div>
  );
}
