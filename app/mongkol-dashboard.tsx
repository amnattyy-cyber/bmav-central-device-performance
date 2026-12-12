"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toBlob } from "html-to-image";
import mongkolFallback from "./mongkol-data.json";
import type { MongkolData } from "./mongkol-data";
import { loadMongkolGoogleSheetData } from "./mongkol-google-sheet";

const fallbackData = mongkolFallback as MongkolData;
const money = (value: number) => new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 }).format(value);
const percent = (value: number) => `${(value * 100).toFixed(1)}%`;
const indyPercent = (value: number) => value === 0 ? "0%" : percent(value);
const shortShop = (name: string) => name
  .replace("True Shop Station ", "Station ")
  .replace("True Shop at ", "")
  .replace("True Shop ", "")
  .replace("True Kiosk ", "Kiosk ");

export default function MongkolDashboard() {
  const [data, setData] = useState<MongkolData>(fallbackData);
  const [syncSource, setSyncSource] = useState<"sheet" | "fallback">("fallback");
  const [mode, setMode] = useState<"area" | "indy" | "nosale">("area");
  const [captureMode, setCaptureMode] = useState(false);
  const [nameQuery, setNameQuery] = useState("");
  const [shopFilter, setShopFilter] = useState("all");
  const [saving, setSaving] = useState(false);
  const panel = useRef<HTMLElement>(null);
  // บันทึกภาพความละเอียดสูง (กว้าง 1400px × 3 เท่า) ของมุมที่เปิดอยู่ ตารางแสดงครบทุกแถว
  const capture = async () => {
    const node = panel.current;
    if (!node) return;
    setSaving(true);
    node.classList.add("mongkol-capturing");
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 200));
      await document.fonts.ready;
      const height = node.scrollHeight;
      const blob = await toBlob(node, {
        width: 1400, height, pixelRatio: Math.max(1.5, Math.min(3, 16000 / height)), backgroundColor: "#ffffff",
        style: { margin: "0" }, filter: (el) => !(el instanceof HTMLElement && el.dataset.noCapture !== undefined),
      });
      if (!blob) throw new Error("empty image");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `BMAV-Mongkol-${mode}-${data.meta.asOf}.png`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    } catch (error) {
      console.error(error);
      window.alert("บันทึกภาพไม่สำเร็จ ลองกรองรายชื่อให้สั้นลงแล้วกดใหม่");
    } finally {
      node.classList.remove("mongkol-capturing");
      setSaving(false);
    }
  };
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const sync = async () => {
      try {
        const nextData = await loadMongkolGoogleSheetData(fallbackData, controller.signal);
        if (active) {
          setData(nextData);
          setSyncSource("sheet");
        }
      } catch (error) {
        if (active && !(error instanceof DOMException && error.name === "AbortError")) {
          console.warn("Mongkol Google Sheet sync unavailable; using bundled data.", error);
          setSyncSource("fallback");
        }
      }
    };
    // ปิด Google Sheet sync ไว้ก่อน (ชีตยังเป็นข้อมูล ต.ค.) · ใช้ข้อมูลจาก Lucky Number by Employee ที่อัปเดตใน mongkol-data.json
    const USE_SHEET = false;
    if (USE_SHEET) void sync();
    const interval = window.setInterval(() => { if (USE_SHEET) void sync(); }, 5 * 60 * 1000);
    const onVisibility = () => { if (USE_SHEET && document.visibilityState === "visible") void sync(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
  const indyShops = useMemo(() => Array.from(new Map(data.indies.map((indy) => [indy.shopCode, indy.shopName] as const)).entries())
    .map(([shopCode, shopName]) => ({ shopCode, shopName }))
    .sort((a, b) => a.shopName.localeCompare(b.shopName, "th")), [data.indies]);
  const filteredIndies = useMemo(() => {
    const query = nameQuery.trim().toLocaleLowerCase();
    return data.indies.filter((indy) => (shopFilter === "all" || indy.shopCode === shopFilter)
      && [indy.firstName, indy.lastName, indy.employeeType, indy.shopCode, indy.shopName, indy.shopType]
        .some((value) => value.toLocaleLowerCase().includes(query)));
  }, [data.indies, nameQuery, shopFilter]);
  const noSaleList = useMemo(() => filteredIndies.filter((indy) => !indy.actual)
    .sort((x, y) => x.shopName.localeCompare(y.shopName, "th") || y.target - x.target || x.firstName.localeCompare(y.firstName, "th")), [filteredIndies]);
  const noSaleByShop = useMemo(() => {
    const m = new Map<string, number>();
    noSaleList.forEach((indy) => m.set(indy.shopName, (m.get(indy.shopName) ?? 0) + 1));
    return [...m.entries()].sort((x, y) => y[1] - x[1]);
  }, [noSaleList]);
  const totals = data.areas.reduce((total, area) => ({
    target: total.target + area.target,
    actual: total.actual + area.actual,
    forecast: total.forecast + area.rrEndMonth,
    noSale: total.noSale + area.noSaleCount,
    indyCount: total.indyCount + area.indyCount,
  }), { target: 0, actual: 0, forecast: 0, noSale: 0, indyCount: 0 });
  const dayCount = data.indies[0]?.daily.length ?? 6;
  const asOfDate = new Date(`${data.meta.asOf}T00:00:00+07:00`);
  const asOfDisplay = Number.isNaN(asOfDate.valueOf()) ? "—" : asOfDate.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const dataAsOfLabel = data.meta.actualLabel?.match(/(\d{1,2}\s+[A-Za-z]{3,})$/)?.[1] ?? asOfDisplay;
  const backHref = typeof window !== "undefined" && window.location.pathname.includes("bmav-central-device-performance")
    ? "/bmav-central-device-performance/#/"
    : "/";

  return <main className={`mongkol-page${captureMode ? " mongkol-capture-mode" : ""}`}>
    <section ref={panel} className="panel mongkol-panel" aria-label="Performance เบอร์มงคล">
      <div className="section-head mongkol-heading">
        <div><span>{data.meta.month.toUpperCase()} • SPECIAL NUMBER PERFORMANCE</span><h1>Performance เบอร์มงคล</h1><p>{data.meta.area} • Data as of {dataAsOfLabel} • {syncSource === "sheet" ? "Google Sheet Live • อัปเดตทุก 5 นาที" : "ข้อมูลจาก Lucky Number by Employee (Lucky Number FLAG = Y)"}</p></div>
        <div className="mongkol-actions" data-no-capture>
          <button type="button" className="mongkol-save" onClick={capture} disabled={saving}>{saving ? "กำลังบันทึก…" : "📸 บันทึกภาพ (ความละเอียดสูง)"}</button>
          <a href={backHref}>กลับ Dashboard หลัก</a>
        </div>
      </div>
      <div className="mongkol-kpis">
        <article><span>Target เดือน</span><strong>{money(totals.target)} QTY</strong></article>
        <article><span>Actual ถึง {dayCount} {({ January: "ม.ค.", February: "ก.พ.", March: "มี.ค.", April: "เม.ย.", May: "พ.ค.", June: "มิ.ย.", July: "ก.ค.", August: "ส.ค.", September: "ก.ย.", October: "ต.ค.", November: "พ.ย.", December: "ธ.ค." } as Record<string, string>)[data.meta.month.split(" ")[0]] ?? ""}</span><strong>{money(totals.actual)} QTY</strong></article>
        <article><span>%ACH</span><strong>{percent(totals.target ? totals.actual / totals.target : 0)}</strong></article>
        <article><span>Forecast สิ้นเดือน</span><strong>{money(totals.forecast)} QTY</strong></article>
        <article><span>No Sale</span><strong>{money(totals.noSale)} / {money(totals.indyCount)}</strong><small>Indy</small></article>
      </div>
      <div className="mongkol-toolbar">
        <div className="mongkol-tabs" role="group" aria-label="เลือกมุมมองเบอร์มงคล">
          <button type="button" className={mode === "area" ? "active" : ""} onClick={() => setMode("area")}>มุม AREA</button>
          <button type="button" className={mode === "indy" ? "active" : ""} onClick={() => setMode("indy")}>ราย Indy</button>
          <button type="button" className={mode === "nosale" ? "active" : ""} onClick={() => setMode("nosale")}>No Sale ({data.indySummary.noSale})</button>
        </div>
        <small>{mode === "area" ? `${data.areas.length} สาขา • สรุปยอดรายสาขา` : mode === "nosale" ? `${noSaleList.length} คนที่ยังไม่มียอด` : `${filteredIndies.length} รายชื่อ`}</small>
        {mode === "area" && <button type="button" data-no-capture className="capture-toggle mongkol-capture-toggle" aria-pressed={captureMode} onClick={() => setCaptureMode((value) => !value)}>{captureMode ? "กลับหน้าปกติ" : "Capture ครบทุกสาขา"}</button>}
      </div>
      {mode === "nosale" && <div className="mongkol-indy-directory">
        <div className="mongkol-indy-directory-head"><h2>รายชื่อ No Sale เบอร์มงคล • ยังไม่มียอด {data.meta.actualLabel || `1–${dayCount}`}</h2><div className="mongkol-indy-directory-controls" data-no-capture><label><span>เลือกสาขา</span><select aria-label="เลือกสาขา" value={shopFilter} onChange={(event) => setShopFilter(event.target.value)}><option value="all">ทุกสาขา</option>{indyShops.map((shop) => <option key={shop.shopCode} value={shop.shopCode}>{shop.shopName}</option>)}</select></label><label><span className="sr-only">ค้นหา</span><input aria-label="ค้นหา" placeholder="ค้นหาชื่อหรือสาขา" value={nameQuery} onChange={(event) => setNameQuery(event.target.value)} /></label></div></div>
        <div className="mongkol-nosale-chips">{noSaleByShop.map(([shop, n]) => <span key={shop}>{shortShop(shop)} <b>{n}</b></span>)}</div>
        <div className="table-wrap mongkol-indy-name-wrap"><table className="mongkol-indy-name-table"><thead><tr>
          <th>#</th><th>ชื่อ</th><th>นามสกุล</th><th>ตำแหน่ง</th><th>สาขา</th><th>Shop Type</th><th>Target</th><th>Actual<br />{data.meta.actualLabel}</th>
        </tr></thead><tbody>
          {noSaleList.map((indy, index) => <tr key={`ns-${indy.firstName}-${indy.lastName}-${indy.shopCode}-${index}`}>
            <td>{index + 1}</td><td>{indy.firstName}</td><td>{indy.lastName}</td><td>{indy.employeeType}</td><td>{shortShop(indy.shopName)}</td><td>{indy.shopType}</td><td>{money(indy.target)}</td><td><strong>0</strong></td>
          </tr>)}
          {!noSaleList.length && <tr><td colSpan={8}>ไม่มีรายชื่อ No Sale</td></tr>}
        </tbody></table></div>
      </div>}
      {mode === "nosale" ? null : mode === "area" ? <div className="table-wrap mongkol-table-wrap"><table className="mongkol-table"><thead><tr><th>Rank</th><th>สาขา</th><th>Target</th><th>Actual MTD</th><th>%ACH</th><th>RR สิ้นเดือน</th><th>Indy</th><th>No Sale</th></tr></thead><tbody>
        {[...data.areas].sort((a, b) => b.achievement - a.achievement || b.actual - a.actual || a.branch.localeCompare(b.branch, "th")).map((area, index) => <tr key={area.branch}><td>{String(index + 1).padStart(2, "0")}</td><td><strong>{shortShop(area.branch)}</strong></td><td>{money(area.target)} QTY</td><td><b>{money(area.actual)} QTY</b></td><td><strong>{percent(area.achievement)}</strong></td><td>{money(area.rrEndMonth)} QTY</td><td>{area.indyCount}</td><td>{area.noSaleCount}</td></tr>)}
      </tbody><tfoot><tr><th colSpan={2}>รวม {data.meta.area}</th><td>{money(totals.target)} QTY</td><td>{money(totals.actual)} QTY</td><td>{percent(totals.target ? totals.actual / totals.target : 0)}</td><td>{money(totals.forecast)} QTY</td><td>{totals.indyCount}</td><td>{totals.noSale}</td></tr></tfoot></table><p className="mongkol-privacy-note">ตาราง AREA สรุปยอดรายสาขา รวม Target {money(totals.target)} QTY จากข้อมูลราย Indy ครบ {data.areas.length} สาขา</p></div> : <>
      <div className="mongkol-indy-summary">
        <article className="indy-total"><span>Indy ทั้งหมด</span><strong>{data.indySummary.count}</strong><small>Target รวม {money(totals.target)} QTY • Actual {money(totals.actual)} QTY</small></article>
        <article className="indy-no-sale"><span>No Sale</span><strong>{data.indySummary.noSale}</strong><small>Indy ที่ยังไม่มียอด</small></article>
        <article className="indy-risk"><span>At Risk</span><strong>{data.indySummary.atRisk}</strong><small>มียอด แต่ Forecast ต่ำกว่า 85% ของ Target</small></article>
        <article className="indy-watch"><span>Watch</span><strong>{data.indySummary.watch}</strong><small>Forecast 85–99.9% ของ Target</small></article>
        <article className="indy-track"><span>On Track</span><strong>{data.indySummary.onTrack}</strong><small>Forecast ถึง Target</small></article>
      </div>
      <div className="mongkol-indy-directory">
        <div className="mongkol-indy-directory-head"><h2>ราย Indy • ข้อมูล {data.meta.actualLabel || `1–${dayCount}`}</h2><div className="mongkol-indy-directory-controls" data-no-capture><label><span>เลือกสาขา</span><select aria-label="เลือกสาขา" value={shopFilter} onChange={(event) => setShopFilter(event.target.value)}><option value="all">ทุกสาขา</option>{indyShops.map((shop) => <option key={shop.shopCode} value={shop.shopCode}>{shop.shopName}</option>)}</select></label><label><span className="sr-only">ค้นหา Indy</span><input aria-label="ค้นหา Indy" placeholder="ค้นหาชื่อหรือสาขา" value={nameQuery} onChange={(event) => setNameQuery(event.target.value)} /></label></div></div>
        <div className="table-wrap mongkol-indy-name-wrap"><table className="mongkol-indy-name-table"><thead><tr>
          <th>name_eng</th><th>sname_eng</th><th>emp_type_2</th><th>shop_code</th><th>Shop Name</th><th>Shop Type</th><th>Target</th>
          <th>Actual<br />{data.meta.actualLabel}</th><th>%ACH</th>
        </tr></thead><tbody>
          {filteredIndies.map((indy, index) => <tr key={`${indy.firstName}-${indy.lastName}-${indy.shopCode}-${index}`}>
            <td>{indy.firstName}</td><td>{indy.lastName}</td><td>{indy.employeeType}</td><td>{indy.shopCode}</td><td>{indy.shopName}</td><td>{indy.shopType}</td><td>{money(indy.target)}</td>
            <td>{indy.actual ? money(indy.actual) : "–"}</td><td><strong>{indyPercent(indy.achievement)}</strong></td>
          </tr>)}
        </tbody></table></div>
      </div>
      </>}
    </section>
  </main>;
}


