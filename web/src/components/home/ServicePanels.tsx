"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, type CSSProperties } from "react";
import ContourArt from "@/components/illustrations/ContourArt";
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
          {g.image ? (
            <Image
              src={g.image}
              alt=""
              fill
              sizes="(max-width: 860px) 100vw, 40vw"
              className={s.bgImage}
              style={{ objectPosition: `${g.imageFocalX ?? 50}% ${g.imageFocalY ?? 50}%` }}
            />
          ) : (
            <ContourArt
              className={s.pa}
              viewBox="0 0 1600 900"
              align="xMidYMid slice"
              cx={800}
              cy={450}
              count={20}
              step={30}
              r0={36}
              phase={0.9 + k * 1.7}
              sx={1.25}
              highlight={[5, 13]}
            />
          )}
          <span className={`${s.panelTint} ${g.image ? s.imageTint : ""}`} aria-hidden="true" />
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
