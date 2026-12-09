"use client";

import { useState } from "react";

type Props = {
  daily: number[]; prevDaily: number[]; asOfDay: number; days: number; target: number;
  curLabel: string; prevLabel: string; color: string; unit: string; productLabel: string; scope: string;
};

const nf = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 });
const compact = (n: number) => Math.abs(n) >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : Math.abs(n) >= 1e3 ? `${+(n / 1e3).toFixed(1)}K` : `${Math.round(n)}`;
const niceMax = (v: number) => { const p = 10 ** Math.floor(Math.log10(Math.max(v, 1))); const s = [1, 2, 2.5, 5, 10].find((x) => x * p >= v * 1.05) ?? 10; return s * p; };
const signed = (n: number | null) => n === null ? "—" : `${n >= 0 ? "+" : ""}${(n * 100).toFixed(1)}%`;

const W = 640, H = 310, L = 54, R = 14, T = 14, B = 44;

function Axes({ max, days, ticks = 5 }: { max: number; days: number; ticks?: number }) {
  const x = (d: number) => L + (d - 0.5) / days * (W - L - R);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  return <>
    {Array.from({ length: ticks + 1 }, (_, i) => max * i / ticks).map((v) => <g key={v}>
      <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#e3e8f1" /><text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#6b7a93">{compact(v)}</text></g>)}
    {Array.from({ length: days }, (_, i) => i + 1).map((d) => (d === 1 || d % 5 === 0 || d === days) && <text key={d} x={x(d)} y={H - 24} textAnchor="middle" fontSize="11" fill="#6b7a93">{d}</text>)}
    <text x={(L + W - R) / 2} y={H - 5} textAnchor="middle" fontSize="11" fill="#6b7a93">วันที่ของเดือน</text>
  </>;
}

export default function MonthCompare({ daily, prevDaily, asOfDay, days, target, curLabel, prevLabel, color, unit, productLabel, scope }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const prevDays = prevDaily.length;
  const maxDays = Math.max(days, prevDays);
  const cur = daily.slice(0, asOfDay);
  const cum = (a: number[]) => a.reduce<number[]>((o, v) => [...o, (o.at(-1) ?? 0) + v], []);
  const curCum = cum(cur), prevCum = cum(prevDaily);
  const mtd = curCum.at(-1) ?? 0, prevSame = prevCum[Math.min(asOfDay, prevDays) - 1] ?? 0;
  const projection = asOfDay ? mtd / asOfDay * days : 0;
  const prevTotal = prevCum.at(-1) ?? 0;
  const wins = cur.filter((v, i) => v > (prevDaily[i] ?? 0)).length;
  const left = days - asOfDay;
  const needDay = left > 0 ? Math.max(0, prevTotal - mtd) / left : 0;
  const ma7 = prevDaily.map((_, i) => { const s = prevDaily.slice(Math.max(0, i - 6), i + 1); return s.reduce((a, b) => a + b, 0) / s.length; });

  const x1 = (d: number) => L + (d - 0.5) / maxDays * (W - L - R);
  const max1 = niceMax(Math.max(prevTotal, projection, target, mtd));
  const y1 = (v: number) => T + (1 - v / max1) * (H - T - B);
  const path = (pts: [number, number][]) => pts.map(([d, v], i) => `${i ? "L" : "M"}${x1(d).toFixed(1)},${y1(v).toFixed(1)}`).join("");
  const max2 = niceMax(Math.max(...daily.slice(0, asOfDay), ...prevDaily, 1));
  const y2 = (v: number) => T + (1 - v / max2) * (H - T - B);
  const colW = (W - L - R) / maxDays;
  const barW = Math.max(2, colW * 0.38);
  const h = hover ?? asOfDay;

  return <section className="panel month-compare" aria-label={`เทียบรายวันกับ${prevLabel}`}>
    <div className="section-head"><div><span>{productLabel} • {curLabel} vs {prevLabel}</span><h2>เทียบยอดรายวันกับเดือนก่อน</h2><p>{scope} • หน่วย {unit}</p></div></div>
    <div className="mc-tiles">
      <div><small>สะสม 1–{asOfDay} {curLabel}</small><strong>{nf.format(mtd)}</strong><span className={mtd >= prevSame ? "mc-up" : "mc-down"}>{prevLabel} 1–{asOfDay}: {nf.format(prevSame)} ({signed(prevSame ? mtd / prevSame - 1 : null)})</span></div>
      <div><small>Run Rate สิ้นเดือน</small><strong>{nf.format(projection)}</strong><span className={projection >= prevTotal ? "mc-up" : "mc-down"}>{prevLabel} เต็มเดือน: {nf.format(prevTotal)} ({signed(prevTotal ? projection / prevTotal - 1 : null)})</span></div>
      <div><small>วันที่ชนะ{prevLabel} (วันเดียวกัน)</small><strong>{wins}/{asOfDay} วัน</strong><span>ยอดดีกว่าเดือนก่อนในวันที่เดียวกัน</span></div>
      <div><small>ต้องทำ/วัน เพื่อเท่า{prevLabel}</small><strong>{left > 0 ? nf.format(needDay) : "—"}</strong><span>{left > 0 ? `ในอีก ${left} วัน (ตอนนี้ ${nf.format(mtd / Math.max(asOfDay, 1))}/วัน)` : "ครบเดือนแล้ว"}</span></div>
    </div>
    <div className="mc-charts">
      <figure>
        <figcaption>ยอดสะสมรายวัน ({curLabel} vs {prevLabel})</figcaption>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="ยอดสะสมรายวันเทียบเดือนก่อน">
          <Axes max={max1} days={maxDays} />
          <path d={`${path(prevCum.map((v, i) => [i + 1, v]))}L${x1(prevDays)},${y1(0)}L${x1(1)},${y1(0)}Z`} fill="#c9d3e8" fillOpacity=".45" />
          <path d={path(prevCum.map((v, i) => [i + 1, v]))} fill="none" stroke="#9fb0d0" strokeWidth="2" />
          {target > 0 && <path d={path([[1, target / days], [days, target]])} fill="none" stroke="#16a34a" strokeWidth="1.6" strokeDasharray="2 4" />}
          {asOfDay < days && <path d={path([[asOfDay, mtd], [days, projection]])} fill="none" stroke={color} strokeWidth="2" strokeDasharray="6 4" />}
          <path d={path(curCum.map((v, i) => [i + 1, v]))} fill="none" stroke={color} strokeWidth="3" />
          {curCum.map((v, i) => <circle key={i} cx={x1(i + 1)} cy={y1(v)} r="3.4" fill={color} stroke="#fff"><title>{`วันที่ ${i + 1}: ${curLabel} ${nf.format(v)} · ${prevLabel} ${nf.format(prevCum[i] ?? 0)}`}</title></circle>)}
        </svg>
        <p className="mc-legend"><i style={{ background: color }} />{curLabel} (สะสม) <i className="mc-dash" style={{ borderColor: color }} />Projection (Run Rate) <i style={{ background: "#c9d3e8" }} />{prevLabel} (สะสม){target > 0 && <><i className="mc-dot" />Target เฉลี่ยรายวัน</>}</p>
      </figure>
      <figure>
        <figcaption>ยอดรายวัน เทียบวันที่เดียวกัน</figcaption>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="ยอดรายวันเทียบเดือนก่อน" onMouseLeave={() => setHover(null)}>
          <Axes max={max2} days={maxDays} />
          {Array.from({ length: maxDays }, (_, i) => i + 1).map((d) => <g key={d}>
            {d <= prevDays && <rect x={x1(d) - barW - 0.5} width={barW} y={y2(prevDaily[d - 1])} height={y2(0) - y2(prevDaily[d - 1])} fill="#c4cde3" opacity={h === d ? 1 : 0.85} />}
            {d <= asOfDay && <rect x={x1(d) + 0.5} width={barW} y={y2(cur[d - 1])} height={y2(0) - y2(cur[d - 1])} fill={color} opacity={h === d ? 1 : 0.9} />}
            <rect x={x1(d) - colW / 2} width={colW} y={T} height={H - T - B} fill={h === d && hover !== null ? "#0b1f3a" : "transparent"} opacity=".06" onMouseEnter={() => setHover(d)} onTouchStart={() => setHover(d)}>
              <title>{`วันที่ ${d}: ${d <= asOfDay ? `${curLabel} ${nf.format(cur[d - 1])}` : curLabel + " —"} · ${prevLabel} ${nf.format(prevDaily[d - 1] ?? 0)}`}</title></rect>
          </g>)}
          <path d={ma7.map((v, i) => `${i ? "L" : "M"}${x1(i + 1).toFixed(1)},${y2(v).toFixed(1)}`).join("")} fill="none" stroke="#7c3aed" strokeWidth="2.4" />
        </svg>
        <p className="mc-legend"><i style={{ background: "#7c3aed" }} />{prevLabel} เฉลี่ย 7 วัน <i style={{ background: color }} />{curLabel} <i style={{ background: "#c4cde3" }} />{prevLabel}</p>
        <p className="mc-read">วันที่ {h}: <b style={{ color }}>{curLabel} {h <= asOfDay ? nf.format(cur[h - 1]) : "—"}</b> · {prevLabel} {nf.format(prevDaily[h - 1] ?? 0)} · เฉลี่ย 7 วัน {nf.format(ma7[h - 1] ?? 0)}</p>
      </figure>
    </div>
    <p className="analysis-footnote">เทียบวันที่เดียวกันของเดือน (วันที่ 1 กับวันที่ 1) • Projection = ยอดเฉลี่ยต่อวันที่ผ่านมา × จำนวนวันของเดือน • ข้อมูลตามสาขาและ Product ที่เลือกด้านบน</p>
  </section>;
}
