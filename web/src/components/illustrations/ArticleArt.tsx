import { ringPath } from "./ContourArt";

type Art = {
  g: [string, string];
  sun: [number, number, number, string];
  L: [number, number, number, string][];
  rc: string;
  rp: [number, number, number];
};

const ART: Art[] = [
  { g: ["#F3DCA6", "#FAF0D8"], sun: [290, 85, 36, "#E8A63A"], L: [[165, 14, 0.5, "#7DAA8B"], [200, 16, 1.9, "#4A8266"], [240, 13, 3.1, "#265C43"]], rc: "#C7923A", rp: [290, 85, 0.9] },
  { g: ["#CBE4EA", "#EAF5F3"], sun: [105, 78, 28, "#F7F4E8"], L: [[185, 13, 2.2, "#86BBC3"], [218, 15, 0.8, "#418BA2"], [256, 12, 4, "#1F5F79"]], rc: "#3A8AA0", rp: [105, 78, 2.6] },
  { g: ["#F7D2B4", "#FCEBDC"], sun: [85, 92, 32, "#E0653A"], L: [[175, 15, 3.4, "#E3A07B"], [210, 15, 1.2, "#C4693F"], [248, 13, 2.5, "#8B3F20"]], rc: "#C4693F", rp: [85, 92, 4.3] },
  { g: ["#D5DDF0", "#EEF1F9"], sun: [300, 70, 24, "#F9F6EA"], L: [[190, 14, 1, "#8E9FCB"], [222, 15, 2.7, "#566FA8"], [258, 12, 0.3, "#2E4577"]], rc: "#566FA8", rp: [300, 70, 1.7] },
  { g: ["#DDEBD3", "#F2F7EA"], sun: [200, 60, 26, "#EBC24F"], L: [[178, 13, 2, "#9CC48C"], [212, 15, 3.6, "#5E9A63"], [250, 12, 1.4, "#2F6E3F"]], rc: "#5E9A63", rp: [200, 60, 3.2] },
];

function ridge(y: number, a: number, p: number) {
  let d = `M0 300L0 ${y}`;
  for (let x = 0; x <= 400; x += 10) {
    d += `L${x} ${(y + a * Math.sin(x / 58 + p) + a * 0.5 * Math.sin(x / 23 + p * 2)).toFixed(1)}`;
  }
  return `${d}L400 300Z`;
}

/** Ilustrasi perbukitan pengganti gambar sampul artikel yang tidak ada di CMS. */
export default function ArticleArt({ index, uid }: { index: number; uid: string }) {
  const a = ART[index % ART.length];
  const gid = `ag-${uid}`;
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a.g[0]} />
          <stop offset="1" stopColor={a.g[1]} />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${gid})`} />
      <g opacity={0.5} fill="none" stroke={a.rc} strokeWidth={1}>
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={ringPath(a.rp[0], a.rp[1], 20 + i * 22, a.rp[2] + i * 0.33, 1.2)} />
        ))}
      </g>
      <circle cx={a.sun[0]} cy={a.sun[1]} r={a.sun[2]} fill={a.sun[3]} />
      {a.L.map(([y, amp, p, fill], i) => (
        <path key={i} d={ridge(y, amp, p)} fill={fill} />
      ))}
    </svg>
  );
}
