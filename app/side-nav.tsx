"use client";

export const DEVICE_BRAND_URL = "https://amnattyy-cyber.github.io/bmav-device-brand-dashboard/";

const MENU: { title: string; items: [string, string, string][] }[] = [
  { title: "ภาพรวม", items: [["#/", "📊", "Dashboard"], ["#/overview", "🧭", "All Product"]] },
  { title: "Performance", items: [["#/phasing", "🗓️", "8-7-7-9"], ["#/week-portion", "📅", "Week"], ["#/tol", "🌐", "TOL Regis"], ["#/mongkol", "🎰", "เบอร์มงคล"], ["#/gameplan", "🎟", "Gameplan Device"], ["pdt-by-indy/", "👥", "PDT & Indy"], [DEVICE_BRAND_URL, "📱", "Device by Brand"]] },
  { title: "Feedback", items: [["#/feedback-post", "💬", "Postpaid"], ["#/feedback-tol", "💬", "TOL"]] },
];

export function DeviceBrandLink() {
  return <a className="dbl-link" href={DEVICE_BRAND_URL} target="_blank" rel="noopener noreferrer" data-no-capture>🔗 Device by Brand — สาขา × แบรนด์</a>;
}

export default function SideNav({ route }: { route: string }) {
  const here = route && route !== "#" ? route : "#/";
  return <nav className="side-nav" aria-label="เมนู Dashboard" data-no-capture>
    <a className="side-brand" href="#/">BMAV<small>Central</small></a>
    {MENU.map((group) => <div key={group.title} className="side-group">
      <span>{group.title}</span>
      {group.items.map(([href, icon, label]) => <a key={href} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel={href.startsWith("http") ? "noopener noreferrer" : undefined} className={here === href ? "active" : ""} aria-current={here === href ? "page" : undefined}>
        <i aria-hidden>{icon}</i>{label}</a>)}
    </div>)}
  </nav>;
}
