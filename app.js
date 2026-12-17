window.RN = window.RN || { g: "Overview", p: "Passenger", d: "Driver", a: "Admin" };
window.START = window.START || { g: "landing", p: "book", d: "dash", a: "adash" };
window.TABS = window.TABS || {
  g: [["landing", "Home"], ["login", "Log in"]],
  p: [["book", "Book Seat"], ["ticket", "Ticket"], ["gps", "GPS"], ["drivers", "Drivers"], ["notices", "Notices"], ["chat", "Group Chat"]],
  d: [["dash", "Manifest"], ["gps", "GPS"]],
  a: [["adash", "Fleet"], ["anotice", "Notices"], ["reports", "Reports"], ["asettings", "Schedule"]]
};
window.ROUTES = window.ROUTES || ["Campus <-> Zindabazar", "Campus <-> Rikabi Bazar", "Campus <-> Amberkhana"];
window.TIMES = window.TIMES || ["08:00 AM", "01:30 PM", "03:10 PM"];
window.PAIR = window.PAIR || { A: "B", B: "A", C: "D", D: "C" };
window.BASE = window.BASE || {};
window.BN = window.BN || {
  "MU-01": ["01", "Sylhet-Ga-11-0001"],
  "MU-02": ["02", "Sylhet-Ga-11-0002"],
  "MU-03": ["03", "Sylhet-Ga-11-0003"],
  "MU-05": ["05", "Sylhet-Ga-11-0005"]
};
window.bn = window.bn || ((id) => (window.BN && window.BN[id]) || [String(id || ""), "—"]);
window.R = window.R || [
  ["MU-01", "Campus -> Zindabazar", "07:45 AM", "08:00 AM", "Students", "reg"],
  ["MU-02", "Campus -> Rikabi Bazar", "01:15 PM", "01:30 PM", "Students", "mid"]
];
window.DN = window.DN || ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
window.GPS_BUSES = window.GPS_BUSES || {
  "MU-05": { route: "Campus <-> Zindabazar", stops: ["Campus Gate", "Subidbazar", "Zindabazar"], idx: 0, eta: "6 min", ping: "Active" }
};
window.S = window.S || {
  role: "g",
  tab: "landing",
  authRole: "p",
  user: null,
  pend: null,
  otp: null,
  next: null,
  seat: null,
  selectedSeats: [],
  friend: "",
  drop: (typeof STOPS !== "undefined" && STOPS[0]) || "Campus Gate",
  route: window.ROUTES[0],
  time: window.TIMES[0],
  taken: [],
  bookings: [],
  done: [],
  buses: (typeof DRIVERS !== "undefined" ? DRIVERS : []).map((dr, idx) => ({
    id: dr.bus || `MU-0${idx + 1}`,
    driver: dr.name,
    route: dr.route,
    tel: dr.phone,
    on: true
  })),
  notices: [],
  draftImg: null,
  draftImgName: "",
  gpsBus: "MU-05",
  gpsAuto: false,
  gpsTimer: null,
  cfg: { date: "2026-11-22", days: [0, 1, 2, 3, 4] }
};

const $ = (s) => document.querySelector(s);
let SF = "all";
let PINNED_LAYER = null;
let LAST_ROLES_KEY = "";
let MULTI_FRIENDS = [];

const cnt = (s) =>
  (BASE[s] || 0) +
  (S.bookings || [])
    .filter((b) => b.drop === s)
    .reduce((n, b) => n + (b.fSeat ? 2 : 1) + (Array.isArray(b.friends) ? b.friends.length : 0), 0);

const booked = () =>
  38 +
  (S.bookings || []).reduce(
    (n, b) => n + 1 + (b.fSeat ? 1 : 0) + (Array.isArray(b.friends) ? b.friends.length : 0),
    0
  );

const DRIVER_EN = {
  "সজিব": "Sajib",
  "নয়ন": "Nayan",
  "সুজন": "Sujan",
  "শাহাদত": "Shahadat",
  "মনির": "Monir",
  "মিন্টু": "Mintu",
  "ফিরোজ": "Firoz",
  "Sajib": "Sajib",
  "Nayan": "Nayan",
  "Sujan": "Sujan",
  "Shahadat": "Shahadat",
  "Monir": "Monir",
  "Mintu": "Mintu",
  "Firoz": "Firoz"
};

const toEngName = (name) => {
  const k = String(name ?? "").trim();
  if (DRIVER_EN[k]) return DRIVER_EN[k];
  if (!/[\u0980-\u09FF]/.test(k)) return k || "Driver";
  return k;
};

const driverInit = (name) => {
  const en = toEngName(name);
  const m = en.match(/[A-Za-z]/);
  return m ? m[0].toUpperCase() : "S";
};

const toEngNum = (val) => {
  const map = { "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4", "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9" };
  return String(val ?? "").replace(/[০-৯]/g, (d) => map[d]);
};

const toEngText = (txt) => {
  let s = toEngNum(String(txt ?? ""));
  s = s
    .replace(/প্রাপ্তি বিজ্ঞপ্তি/g, "Found Notice")
    .replace(/আইডি কার্ড/g, "ID Card")
    .replace(/হুমায়ুন চত্বরগামী/g, "Humayun Chattar")
    .replace(/হুমায়ুন চত্বর/g, "Humayun Chattar")
    .replace(/রেজিস্ট্রার অফিস থেকে সংগ্রহ করার জন্য অনুরোধ করা হলো।/g, "Please collect from the Registrar Office.")
    .replace(/৩টার বাসে একটি ব্যাগ পাওয়া গেছে।/g, "A bag was found on the 3:00 PM bus.")
    .replace(/ব্যাগ/g, "Bag")
    .replace(/বাসে/g, "bus")
    .replace(/বাস/g, "Bus")
    .replace(/Busে/g, "Bus");

  if (/[\u0980-\u09FF]/.test(s)) {
    s = s.replace(/[\u0980-\u09FF।]+/g, "").replace(/\s{2,}/g, " ").trim();
  }
  return s || "Notice";
};

function isValidMuId(id, role = "Student") {
  const clean = String(id || "").trim();
  if (!clean) return false;

  if (role && role !== "Student") {
    return /^[A-Za-z0-9-]{3,20}$/.test(clean) && /[A-Za-z0-9]/.test(clean);
  }

  const m = clean.match(/^(\d{3})-(\d{3})-(\d{3,})$/);
  if (!m) return false;

  const part1 = parseInt(m[1], 10);
  const part2 = parseInt(m[2], 10);
  const part3 = parseInt(m[3], 10);

  return (part1 > 0 || part2 > 0) && part3 >= 1;
}

function isRoleAuthenticated(portalRole) {
  if (!portalRole || portalRole === "g") return true;
  if (!S.user) return false;
  if (portalRole === "p") return S.user.portal === "p" || ["Student", "Teacher", "Staff"].includes(S.user.role);
  if (portalRole === "d") return S.user.portal === "d" || S.user.role === "Driver";
  if (portalRole === "a") return S.user.portal === "a" || S.user.role === "Admin";
  return false;
}

function openPortalLogin(portalRole, targetTab) {
  S.role = portalRole || "p";
  S.authRole = portalRole || "p";
  S.next = targetTab || (START[portalRole] || "book");
  S.pend = null;
  S.otp = null;
  S.tab = "login";
  draw();
  scrollTo(0, 0);
}

function setAuthPortal(portal) {
  S.authRole = portal;
  S.role = portal === "g" ? "p" : portal;
  S.pend = null;
  S.otp = null;
  draw();
}

const MEGA_META = {
  g: {
    badge: "Overview", bg: "#dbeafe", fg: "#0f2347", accent: "#38bdf8",
    note: "Metropolitan University Transport Coordination · Sylhet",
    cards: [
      { tab: "landing", title: "Home & Bus Schedule", info: "Open campus home, daily bus schedule, drivers, and notices.", btn: "Open Home", cls: "btn sky" },
      { tab: "login", title: "Portal Login", info: "Sign in as Passenger, Driver, or Admin before accessing restricted views.", btn: "Go to Login", cls: "btn mint" }
    ]
  },
  p: {
    badge: "Passenger Hub", bg: "#ccfbf1", fg: "#0f766e", accent: "#2dd4bf",
    note: "Seat Reservation, Digital Pass & Stop Tracking (Login Required)",
    cards: [
      { tab: "book", title: "Book a Seat", info: "Log in first, then choose route, shift time, drop-off stop, and seats.", btn: "Book Seat", cls: "btn sky" },
      { tab: "ticket", title: "My Digital Ticket", info: "View confirmed pass ID, QR code, and boarding details.", btn: "View Ticket", cls: "btn mint" },
      { tab: "gps", title: "Live GPS & Map", info: "Trace bus position, next stop, and estimated arrival time.", btn: "Track Bus", cls: "btn lav" },
      { tab: "drivers", title: "Drivers & Notices", info: "Call assigned drivers or check schedule and lost-and-found posts.", btn: "Open Drivers", cls: "btn sky", extraTab: "notices", extraLabel: "Notices" }
    ]
  },
  d: {
    badge: "Driver Portal", bg: "#fef3c7", fg: "#92400e", accent: "#fbbf24",
    note: "Driver Login Required · Stop-by-Stop Drop-Off Manifest & Route Progress",
    cards: [
      { tab: "dash", title: "Drop-Off Manifest", info: "Log in as Driver to view stop drop-off counts and mark stops done.", btn: "Open Manifest", cls: "btn mint" },
      { tab: "gps", title: "Route & Stop Tracker", info: "Log in as Driver to monitor stop progress and update position.", btn: "Open Tracker", cls: "btn sky" }
    ]
  },
  a: {
    badge: "Control Center", bg: "#ede9fe", fg: "#5b21b6", accent: "#a78bfa",
    note: "Admin Office Login Required (No ID Needed) · Fleet, Notices & Schedule",
    cards: [
      { tab: "adash", title: "Fleet Dashboard", info: "Log in via Admin Office portal to activate or pause buses.", btn: "Fleet View", cls: "btn lav" },
      { tab: "anotice", title: "Publish Notice", info: "Log in as Admin to post schedule updates or lost-and-found notices.", btn: "New Notice", cls: "btn sky" },
      { tab: "reports", title: "Demand Reports", info: "Log in as Admin to check route popularity and passenger load.", btn: "View Reports", cls: "btn mint" },
      { tab: "asettings", title: "Schedule Settings", info: "Log in as Admin to set effective dates, days, and add trips.", btn: "Edit Schedule", cls: "btn lav" }
    ]
  }
};

function toast(m) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = m;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

function go(t) {
  PINNED_LAYER = null;
  if (t !== "landing" && t !== "login" && !isRoleAuthenticated(S.role)) {
    openPortalLogin(S.role, t);
    return;
  }
  S.tab = t;
  draw();
  scrollTo(0, 0);
}

function to(id) {
  PINNED_LAYER = null;
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth" });
}

function toggleLayer(r, event) {
  if (event) event.stopPropagation();
  if (PINNED_LAYER === r) {
    PINNED_LAYER = null;
  } else {
    PINNED_LAYER = r;
    S.role = r;
    if (r === "p" || r === "d" || r === "a") {
      S.authRole = r;
    }
  }
  draw();
}

function switchRole(r) {
  S.role = r;
  if (r === "g") {
    S.tab = "landing";
    draw();
    return;
  }
  S.authRole = r;
  const target = START[r] || "landing";
  if (!isRoleAuthenticated(r)) {
    openPortalLogin(r, target);
    return;
  }
  S.tab = target;
  draw();
}

function openFromLayer(r, t) {
  PINNED_LAYER = null;
  S.role = r;
  if (r === "p" || r === "d" || r === "a") {
    S.authRole = r;
  }
  if (t === "landing" || t === "login") {
    S.tab = t;
    draw();
    scrollTo(0, 0);
    return;
  }
  if (!isRoleAuthenticated(r)) {
    openPortalLogin(r, t);
    return;
  }
  if (t) S.tab = t;
  draw();
  scrollTo(0, 0);
}

document.addEventListener("click", (e) => {
  if (!PINNED_LAYER) return;
  if (!e.target.closest(".role-wrap")) {
    PINNED_LAYER = null;
    draw();
  }
});

function qr(tok) {
  let h = 2166136261;
  for (const c of tok) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const n = 21;
  let o = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let on;
      const fx = x < 7 ? x : x >= n - 7 ? x - (n - 7) : -1;
      const fy = y < 7 ? y : y >= n - 7 ? y - (n - 7) : -1;
      if ((x < 7 || x >= n - 7) && (y < 7 || y >= n - 7) && !(x >= n - 7 && y >= n - 7)) {
        const d = Math.max(Math.abs(fx - 3), Math.abs(fy - 3));
        on = d !== 2;
      } else {
        h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0;
        on = h & 1;
      }
      if (on) o += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
  }
  return `<svg viewBox="-1 -1 23 23" shape-rendering="crispEdges" role="img" aria-label="QR ticket code"><rect x="-1" y="-1" width="23" height="23" fill="#fff"/><g fill="#16235a">${o}</g></svg>`;
}

function campusCard() {
  return `<div class="card campus-banner">
    <svg viewBox="0 0 260 155" style="width:100%;height:auto;border-radius:14px;display:block" role="img" aria-label="Metropolitan University Sylhet campus view">
      <rect width="260" height="155" rx="14" fill="#172554"/>
      <rect x="0" y="112" width="260" height="43" fill="#064e3b"/>
      <rect x="28" y="34" width="204" height="80" rx="6" fill="#1e293b" stroke="#475569" stroke-width="2"/>
      <rect x="28" y="50" width="204" height="10" fill="#e11d48"/>
      <rect x="28" y="84" width="204" height="10" fill="#38bdf8"/>
      <rect x="114" y="26" width="32" height="88" fill="#334155" stroke="#64748b"/>
      <g fill="#bae6fd">
        <rect x="42" y="64" width="18" height="14" rx="2"/><rect x="66" y="64" width="18" height="14" rx="2"/><rect x="90" y="64" width="18" height="14" rx="2"/>
        <rect x="152" y="64" width="18" height="14" rx="2"/><rect x="176" y="64" width="18" height="14" rx="2"/><rect x="200" y="64" width="18" height="14" rx="2"/>
      </g>
      <rect x="120" y="96" width="20" height="18" fill="#fda4af"/>
      <text x="130" y="142" text-anchor="middle" font-size="11" font-weight="800" fill="#e2e8f0">Metropolitan University Campus, Bateshwar, Sylhet</text>
    </svg>
    <div>
      <div class="mu-logo-badge">
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <polygon points="2,24 12,16 20,20 10,28" fill="#4b5563"/>
          <polygon points="10,28 20,20 28,24 18,32" fill="#dc2626"/>
          <polygon points="18,20 28,12 34,16 24,24" fill="#1e293b"/>
        </svg>
        <div>
          <div class="en-t">Metropolitan</div>
          <div class="u-t">UNIVERSITY</div>
        </div>
      </div>
      <h2 style="margin-top:10px">Metropolitan University, Sylhet</h2>
      <p class="mut" style="margin:0">Bateshwar, Sylhet-3104 · Smart student & faculty transport coordination for daily campus routes.</p>
    </div>
  </div>`;
}

function connectCard() {
  return `<div class="card">
    <h2>Connect with Us</h2>
    <p class="mut" style="margin-top:0">We're here to help you with your academic & campus transit journey.</p>
    <div class="contact-grid">
      <div>
        <div class="mut"><b>PRIMARY CONTACT</b></div>
        <p style="margin:8px 0 4px"><b>Mailing Address</b><br><span class="mut">Bateshwar, Sylhet-3104, Bangladesh</span></p>
        <p style="margin:8px 0"><b>Admissions & General Inquiries</b><br><span class="mut">+88 01313 050044, +88 01313 050066</span><br><b style="color:#0f2347">info@metrouni.edu.bd</b></p>
      </div>
      <div>
        <div class="mut"><b>DEPARTMENTAL CONTACTS</b></div>
        <table>
          <tr><td><b>Registrar Office</b><br><span class="mut">registrar@metrouni.edu.bd</span></td><td class="mut">Ext: 107</td></tr>
          <tr><td><b>Admission Office</b><br><span class="mut">info@metrouni.edu.bd</span></td><td class="mut">Ext: 112</td></tr>
          <tr><td><b>Librarian</b><br><span class="mut">mashruf@metrouni.edu.bd</span></td><td class="mut">Ext: 119</td></tr>
          <tr><td><b>Controller of Examinations</b><br><span class="mut">exam@metrouni.edu.bd</span></td><td class="mut">Ext: 116</td></tr>
        </table>
      </div>
    </div>
  </div>`;
}

const nt = (n, i) => `<div class="card">
  <div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px">
      <span class="tag ${n.t === "Lost & Found" ? "warn" : n.t === "Route" ? "fac" : "ok"}">${toEngText(n.t)}</span>
      <span class="mut" style="font-weight:700">#0${i + 1}</span>
    </div>
    <div class="card-title-big">${toEngText(n.h)}</div>
    <p class="card-sub-big" style="margin-bottom:0">${toEngText(n.b)}</p>
    ${n.img ? `<img class="nimg" src="${n.img}" alt="${toEngText(n.h)}">` : ""}
  </div>
</div>`;

function renderRoleMenu() {
  return ["g", "p", "d", "a"].map((r) => {
    const m = MEGA_META[r];
    const isOpen = PINNED_LAYER === r;
    const cardsHtml = m.cards.map((c) => `
      <div class="mega-card" style="border-top:4px solid ${m.accent}">
        <div>
          <h3>${c.title}</h3>
          <p>${c.info}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="${c.cls} mega-go" onclick="openFromLayer('${r}','${c.tab}')">${c.btn}</button>
          ${c.extraTab ? `<button type="button" class="btn alt mega-go" onclick="openFromLayer('${r}','${c.extraTab}')">${c.extraLabel}</button>` : ""}
        </div>
      </div>
    `).join("");

    return `<div class="role-wrap">
      <button type="button" class="role-btn ${S.role === r || isOpen ? "on" : ""}" onclick="toggleLayer('${r}',event)">${RN[r]} ▾</button>
      <div class="mega-layer ${isOpen ? "open" : ""}" onclick="event.stopPropagation()">
        <div class="mega-inner">
          <div class="mega-top">
            <div class="mega-title">
              <span>${RN[r]}</span>
              <span class="mega-badge" style="background:${m.bg};color:${m.fg}">${m.badge}</span>
            </div>
            <div style="display:flex;align-items:center;gap:12px">
              <span style="color:#334155;font-size:13px">${m.note}</span>
              <button type="button" class="btn alt" style="padding:5px 10px;font-size:12px" onclick="PINNED_LAYER=null;draw()">Close</button>
            </div>
          </div>
          <div class="mega-grid">${cardsHtml}</div>
          <div class="mega-foot">
            <span>Click to pin/unpin layer · Click any action card to navigate</span>
            <span>MU BUS · Sylhet Campus</span>
          </div>
        </div>
      </div>
    </div>`;
  }).join("");
}

function draw() {
  const whoEl = $("#who");
  const rolesEl = $("#roles");
  const subEl = $("#sub");
  const mainEl = $("main");
  const viewEl = $("#view");
  if (!whoEl || !rolesEl || !subEl || !mainEl || !viewEl) return;

  whoEl.textContent = S.user ? `Signed in: ${S.user.name} (${S.user.role})` : "Not signed in";

  const rolesKey = `${S.role}|${PINNED_LAYER || "none"}`;
  if (rolesKey !== LAST_ROLES_KEY || !rolesEl.innerHTML.trim()) {
    rolesEl.innerHTML = renderRoleMenu();
    LAST_ROLES_KEY = rolesKey;
  }

  const roleTabs = TABS[S.role] || TABS.g;
  subEl.innerHTML = roleTabs
    .map(([k, l]) => `<button type="button" class="${S.tab === k ? "on" : ""}" onclick="go('${k}')">${toEngText(l)}</button>`)
    .join("");

  let activeTab = S.tab || "landing";
  if (activeTab !== "login" && S.role !== "g" && !isRoleAuthenticated(S.role)) {
    S.authRole = S.role;
    S.next = activeTab === "landing" ? (START[S.role] || "book") : activeTab;
    S.otp = null;
    S.tab = "login";
    activeTab = "login";
  }

  const viewFn = V[activeTab] || V.landing;
  const v = viewFn();

  if (activeTab === "landing") {
    mainEl.style.maxWidth = "none";
    mainEl.style.padding = "0 0 68px";
  } else {
    mainEl.style.maxWidth = "1280px";
    mainEl.style.padding = "18px 20px 68px";
  }
  viewEl.innerHTML = v;
}

function addFriendId() {
  const inp = $("#frInput");
  const val = (inp ? inp.value : "").trim();
  if (!val) return toast("Enter a friend's Student ID.");
  if (!isValidMuId(val, "Student")) return toast("Enter a valid ID like 257-118-967.");
  if (S.user && val === S.user.id) return toast("You cannot add your own ID as a friend.");
  if (MULTI_FRIENDS.includes(val)) return toast("This friend ID is already added.");
  MULTI_FRIENDS.push(val);
  draw();
}

function removeFriendId(idx) {
  MULTI_FRIENDS.splice(idx, 1);
  draw();
}

const V = {
  login() {
    const portal = S.authRole || (S.role === "d" || S.role === "a" ? S.role : "p");

    if (!S.otp) {
      if (portal === "a") {
        return `<div class="card" style="max-width:440px;margin:0 auto">
          <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
            <button type="button" class="btn alt" onclick="setAuthPortal('p')">Passenger</button>
            <button type="button" class="btn alt" onclick="setAuthPortal('d')">Driver</button>
            <button type="button" class="btn lav" onclick="setAuthPortal('a')">Admin Office</button>
          </div>
          <h1>Admin Office Log in</h1>
          <p class="mut">No Student/Employee ID required. Enter your office name, official email, and transport desk passcode.</p>
          <label>Admin Full Name</label>
          <input id="nm" value="" placeholder="e.g. Transport Coordinator">
          <label>Official Office Email</label>
          <input id="em" value="" placeholder="e.g. transport@metrouni.edu.bd">
          <label>Office Desk / Passcode</label>
          <input id="desk" value="" placeholder="e.g. MU-TRANSPORT-OFFICE">
          <div class="acts"><button type="button" class="btn lav" onclick="sendOtp('a')">Send OTP</button></div>
        </div>`;
      }

      if (portal === "d") {
        return `<div class="card" style="max-width:440px;margin:0 auto">
          <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
            <button type="button" class="btn alt" onclick="setAuthPortal('p')">Passenger</button>
            <button type="button" class="btn mint" onclick="setAuthPortal('d')">Driver</button>
            <button type="button" class="btn alt" onclick="setAuthPortal('a')">Admin Office</button>
          </div>
          <h1>Driver Log in</h1>
          <p class="mut">Type your full name, university/contact email, and driver ID to continue.</p>
          <label>Driver Full Name</label>
          <input id="nm" value="" placeholder="Type driver full name">
          <label>Email Address</label>
          <input id="em" value="" placeholder="driver@metrouni.edu.bd">
          <label>Driver ID</label>
          <input id="id" value="" placeholder="e.g. DRV-101 or 257-118-967">
          <div class="acts"><button type="button" class="btn mint" onclick="sendOtp('d')">Send OTP</button></div>
        </div>`;
      }

      return `<div class="card" style="max-width:440px;margin:0 auto">
        <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
          <button type="button" class="btn sky" onclick="setAuthPortal('p')">Passenger</button>
          <button type="button" class="btn alt" onclick="setAuthPortal('d')">Driver</button>
          <button type="button" class="btn alt" onclick="setAuthPortal('a')">Admin Office</button>
        </div>
        <h1>Log in</h1>
        <p class="mut">Type your full name, university email, and student/employee ID.</p>
        <label>Full Name</label>
        <input id="nm" value="" placeholder="Type your full name">
        <label>University email</label>
        <input id="em" value="" placeholder="name@metrouni.edu.bd">
        <label>Student or employee ID</label>
        <input id="id" value="" placeholder="e.g. 257-118-967">
        <label>I am a</label>
        <select id="ro">
          <option>Student</option>
          <option>Teacher</option>
          <option>Staff</option>
        </select>
        <div class="acts"><button type="button" class="btn" onclick="sendOtp('p')">Send OTP</button></div>
      </div>`;
    }

    return `<div class="card" style="max-width:420px;margin:0 auto">
      <h1>Enter your OTP</h1>
      <p class="mut">Logging in as <b>${S.pend?.name || ""}</b> (${S.pend?.role || "Passenger"}). Enter your 6-digit code (or demo code <b>115083</b>).</p>
      <label>6-digit code</label>
      <input id="ot" inputmode="numeric" maxlength="6" placeholder="6-digit code">
      <div class="acts">
        <button type="button" class="btn mint" onclick="verify()">Verify & log in</button>
        <button type="button" class="btn alt" onclick="S.otp=null;draw()">Back</button>
      </div>
    </div>`;
  },

  book() {
    if (!isRoleAuthenticated("p")) {
      return `<div class="card"><h1>Log in to book</h1><p class="mut">Seat booking is open to verified passengers.</p><button type="button" class="btn" onclick="openPortalLogin('p','book')">Log in with OTP</button></div>`;
    }
    const isFac = S.user.role !== "Student";
    const all = (S.taken || []).concat((S.bookings || []).flatMap((b) => [b.seat, b.fSeat, ...(b.seats || [])].filter(Boolean)));
    const selectedSeats = Array.isArray(S.selectedSeats) ? S.selectedSeats : S.seat ? [S.seat] : [];
    const maxSeats = 1 + MULTI_FRIENDS.length;

    let g = "";
    for (let r = 1; r <= 18; r++) {
      g += `<div class="row">`;
      for (const c of ["A", "B", 0, "C", "D"]) {
        if (!c) { g += `<span class="gap"></span>`; continue; }
        const id = r + c;
        const tk = all.includes(id);
        const fc = r <= 2;
        const isSel = selectedSeats.includes(id);
        const cl = tk ? "t" : isSel ? "sel" : fc ? "f" : "";
        g += `<button type="button" class="s ${cl}" ${tk ? "disabled" : ""} onclick="pick('${id}')" aria-label="Seat ${id}">${id}</button>`;
      }
      g += `</div>`;
    }

    return `<h1>Book a seat</h1><p class="mut">Signed in as <b>${S.user.name}</b> (${S.user.role}). Select up to <b>${maxSeats}</b> seat(s) for you and ${MULTI_FRIENDS.length} friend(s). ${isFac ? "Faculty rows 1–2 are open to you." : "Rows 1–2 are reserved for teachers and staff."}</p>
    <div class="two">
      <div class="card">
        <label>Route</label><select onchange="S.route=this.value">${ROUTES.map((r) => `<option ${S.route === r ? "selected" : ""}>${r}</option>`).join("")}</select>
        <label>Shift time</label><select onchange="S.time=this.value">${TIMES.map((t) => `<option ${S.time === t ? "selected" : ""}>${t}</option>`).join("")}</select>
        <label>Drop-off stop</label><select onchange="S.drop=this.value">${STOPS.map((s) => `<option ${S.drop === s ? "selected" : ""}>${s}</option>`).join("")}</select>

        <label>Add Friends' Student IDs (multiple allowed)</label>
        <div style="display:flex;gap:8px">
          <input id="frInput" placeholder="e.g. 257-118-968">
          <button type="button" class="btn sky" onclick="addFriendId()">Add</button>
        </div>
        ${MULTI_FRIENDS.length ? `<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px">${MULTI_FRIENDS.map((fid, i) => `<span class="tag ok">${fid} <button type="button" onclick="removeFriendId(${i})" style="border:0;background:transparent;color:inherit;font-weight:900;cursor:pointer">×</button></span>`).join("")}</div>` : ""}

        <div class="card" style="background:#faf9f6;margin:14px 0 0"><div class="mut">Selected seats (${selectedSeats.length}/${maxSeats})</div><div class="stat">${selectedSeats.length ? selectedSeats.join(", ") : "None yet"}</div></div>
        <div class="acts"><button type="button" class="btn mint" onclick="confirmBooking()">Confirm booking</button></div>
      </div>
      <div class="card">
        <div class="bus"><div class="cab">Front · Driver cabin (Rows 1–2 Faculty)</div>${g}</div>
        <div class="leg"><span><i style="background:#e2e8f0"></i>Available</span><span><i style="background:#94a3b8"></i>Reserved</span><span><i style="background:#e11d48"></i>Selected</span><span><i style="background:#ede9fe"></i>Faculty</span></div>
      </div>
    </div>`;
  },

  ticket() {
    if (!isRoleAuthenticated("p")) {
      return `<div class="card"><h1>Passenger login required</h1><p class="mut">Sign in as a Passenger first.</p><button type="button" class="btn sky" onclick="openPortalLogin('p','ticket')">Passenger Log in</button></div>`;
    }
    const b = (S.bookings || [])[S.bookings.length - 1];
    if (!b) return `<div class="card"><h1>No ticket yet</h1><p class="mut">Book a seat and your digital pass will appear here.</p><button type="button" class="btn" onclick="go('book')">Book a seat</button></div>`;
    const seatList = b.seats && b.seats.length ? b.seats.join(", ") : b.seat;
    const friendList = b.friends && b.friends.length ? b.friends.join(", ") : "None";
    return `<div class="card" style="max-width:420px;margin:0 auto;text-align:center">
      <span class="tag ok" style="font-size:14px">Booking confirmed · Expected passenger</span>
      <div class="qrbox" style="margin-top:14px">${qr(b.token)}</div>
      <p class="mut">Pass ID ${b.token}</p>
      <table style="text-align:left">
        <tr><td>Passenger</td><td><b>${b.name}</b></td></tr>
        <tr><td>Friends IDs</td><td>${friendList}</td></tr>
        <tr><td>Route</td><td>${b.route}</td></tr>
        <tr><td>Bus and time</td><td>MU-05 · ${b.time}</td></tr>
        <tr><td>Seats</td><td>${seatList}</td></tr>
        <tr><td>Drop-off stop</td><td>${b.drop}</td></tr>
      </table>
    </div>`;
  },

  gps() {
    if (S.role === "d" && !isRoleAuthenticated("d")) {
      return `<div class="card"><h1>Driver login required</h1><p class="mut">Sign in as a Driver to access the route tracker.</p><button type="button" class="btn mint" onclick="openPortalLogin('d','gps')">Driver Log in</button></div>`;
    }
    if (S.role === "p" && !isRoleAuthenticated("p")) {
      return `<div class="card"><h1>Passenger login required</h1><p class="mut">Sign in first to track live bus GPS.</p><button type="button" class="btn sky" onclick="openPortalLogin('p','gps')">Passenger Log in</button></div>`;
    }
    const g = GPS_BUSES[S.gpsBus] || GPS_BUSES["MU-05"];
    const cur = g.stops[g.idx] || g.stops[0];
    const nxt = g.stops[g.idx + 1] || "Destination reached";
    const stepX = 100 + (g.idx / Math.max(1, g.stops.length - 1)) * 500;
    return `<h1>Live GPS & Route Map</h1><p class="mut">Track active buses along Sylhet campus routes with stop-by-stop progress and estimated arrival time.</p>
    <div class="card">
      <div class="two">
        <div>
          <label for="gpsSel">Select bus to trace</label>
          <select id="gpsSel" onchange="selectGpsBus(this.value)">
            ${Object.keys(GPS_BUSES).map((k) => `<option value="${k}" ${S.gpsBus === k ? "selected" : ""}>${k} — ${GPS_BUSES[k].route}</option>`).join("")}
          </select>
        </div>
        <div style="display:flex;align-items:flex-end">
          <div class="acts" style="margin-top:0">
            <button type="button" class="btn sky" onclick="simGpsStep()">Next Stop Update</button>
            <button type="button" class="btn mint" onclick="toggleGpsAuto()">${S.gpsAuto ? "Pause Tracking" : "Live Tracking"}</button>
            <button type="button" class="btn alt" onclick="resetGpsBus()">Reset Route</button>
          </div>
        </div>
      </div>
      <div class="grid" style="margin-top:14px">
        <div class="card" style="background:#faf9f6"><div class="mut">Current location</div><div class="stat" style="font-size:20px">${cur}</div></div>
        <div class="card" style="background:#faf9f6"><div class="mut">Next stop</div><div class="stat" style="font-size:20px">${nxt}</div></div>
        <div class="card" style="background:#faf9f6"><div class="mut">Estimated arrival</div><div class="stat" style="font-size:20px">${toEngText(g.eta)}</div><div class="mut">Status: ${toEngText(g.ping)}</div></div>
      </div>
      <div style="margin-top:16px">
        <svg viewBox="0 0 700 160" style="width:100%;height:auto;display:block" role="img" aria-label="Bus route tracker">
          <rect width="700" height="160" rx="12" fill="#0f2347"/>
          <line x1="100" y1="72" x2="600" y2="72" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
          <line x1="100" y1="72" x2="${stepX}" y2="72" stroke="#38bdf8" stroke-width="6" stroke-linecap="round"/>
          ${g.stops.map((st, i) => {
            const x = 100 + (i / Math.max(1, g.stops.length - 1)) * 500;
            const passed = i <= g.idx;
            return `<circle cx="${x}" cy="72" r="9" fill="${passed ? "#bae6fd" : "#1e293b"}" stroke="#7dd3fc" stroke-width="3"/>
            <text x="${x}" y="${i % 2 === 0 ? 42 : 108}" text-anchor="middle" font-size="12" font-weight="700" fill="#f8fafc">${st}</text>`;
          }).join("")}
          <g transform="translate(${stepX - 16},54)">
            <rect width="32" height="18" rx="4" fill="#d91e2a" stroke="#fff" stroke-width="1.5"/>
            <text x="16" y="13" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">BUS</text>
          </g>
        </svg>
      </div>
    </div>`;
  },

  drivers() {
    if (!isRoleAuthenticated("p")) {
      return `<div class="card"><h1>Passenger login required</h1><p class="mut">Sign in first to view the driver directory.</p><button type="button" class="btn sky" onclick="openPortalLogin('p','drivers')">Passenger Log in</button></div>`;
    }
    return `<h1>Driver directory</h1><p class="mut">Use these numbers during transit hours when needed.</p>
    <div class="card"><table><tr><th>Driver</th><th>Bus</th><th>Route</th><th></th></tr>${(S.buses || []).map((b) => `<tr><td><b>${toEngName(b.driver)}</b></td><td>${b.id}</td><td>${b.route}</td><td><a class="btn mint" style="text-decoration:none;display:inline-block" href="tel:${b.tel}">Call</a></td></tr>`).join("")}</table></div>`;
  },

  notices() {
    if (!isRoleAuthenticated("p")) {
      return `<div class="card"><h1>Passenger login required</h1><p class="mut">Sign in first to view notices.</p><button type="button" class="btn sky" onclick="openPortalLogin('p','notices')">Passenger Log in</button></div>`;
    }
    return `<h1>Notices</h1><p class="mut">Updates and lost-and-found posts from the transport office.</p>
    <div class="grid" style="margin-top:14px">${(S.notices || []).map((n, i) => nt(n, i)).join("")}</div>`;
  },

  contact() {
    return `<h1>Connect with Us</h1>${connectCard()}`;
  },
chat() {
    return typeof renderGroupChatView === "function" ? renderGroupChatView() : "<p class='mut'>Group chat loading...</p>";
  },
  dash() {
    if (!isRoleAuthenticated("d")) {
      return `<div class="card"><h1>Driver login required</h1><p class="mut">Sign in as a Driver first to view the drop-off manifest.</p><button type="button" class="btn mint" onclick="openPortalLogin('d','dash')">Driver Log in</button></div>`;
    }
    S.done = S.done || [];
    const pend = STOPS.filter((s) => !S.done.includes(s) && cnt(s) > 0);
    const nx = pend[0] || null;
    return `<h1>Bus MU-05</h1><p class="mut">Booked / Expected passengers: <b>${booked()}</b> · Stop-based drop-off count</p>
    <div class="grid" style="margin:14px 0">
      <div class="card"><div class="mut">Next drop-off stop</div><div class="stat">${nx || "Trip finished"}</div></div>
      <div class="card"><div class="mut">Getting off there</div><div class="stat">${nx ? String(cnt(nx)).padStart(2, "0") : "00"}</div></div>
      <div class="card"><div class="mut">Expected boarded</div><div class="stat">${booked()}</div></div>
    </div>
    <div class="card"><h2>Passenger drop-off manifest</h2>
      ${STOPS.map((s) => {
        const c = cnt(s);
        const d = S.done.includes(s);
        const sk = c === 0;
        return `<div class="stop ${d ? "done" : sk ? "skip" : ""}"><div class="n">${String(c).padStart(2, "0")}</div><div style="flex:1"><b>${s}</b><div class="mut">${d ? "Completed" : sk ? "No one getting off here" : "Passengers getting off"}</div></div>${sk ? `<span class="tag warn">SKIP STOP</span>` : d ? `<span class="tag ok">Done</span>` : ""}</div>`;
      }).join("")}
      <div class="acts">
        <button type="button" class="btn mint" ${nx ? "" : "disabled"} onclick="markStopDone('${nx || ""}')">Mark stop complete</button>
        <button type="button" class="btn sky" onclick="go('gps')">Live GPS & Map</button>
        ${nx ? "" : `<button type="button" class="btn" onclick="toast('Trip completed. Bus set to rest/standby.')">Complete trip</button>`}
      </div>
    </div>`;
  },

  adash() {
    if (!isRoleAuthenticated("a")) {
      return `<div class="card"><h1>Admin Office login required</h1><p class="mut">Sign in via Admin Office portal first to manage the fleet.</p><button type="button" class="btn lav" onclick="openPortalLogin('a','adash')">Admin Log in</button></div>`;
    }
    const buses = S.buses || [];
    const on = buses.filter((b) => b.on).length;
    return `<h1>Transport control center</h1><p class="mut">Manage buses, drivers, and daily schedules.</p>
    <div class="grid" style="margin:14px 0">
      <div class="card"><div class="mut">Active buses</div><div class="stat">${on}</div></div>
      <div class="card"><div class="mut">Today’s trips</div><div class="stat">${(R || []).length}</div></div>
      <div class="card"><div class="mut">Expected / Booked</div><div class="stat">${booked()}</div></div>
    </div>
    <div class="card"><h2>Fleet and schedule</h2>
      <table><tr><th>Bus</th><th>Reg. no.</th><th>Route</th><th>Driver</th><th></th></tr>
      ${buses.map((b, i) => `<tr><td><b>${b.id}</b></td><td>${toEngNum(bn(b.id)[1])}</td><td>${b.route}</td><td>${toEngName(b.driver)}</td><td><button type="button" class="btn ${b.on ? "alt" : "mint"}" onclick="toggleBus(${i})">${b.on ? "Pause bus" : "Activate bus"}</button></td></tr>`).join("")}</table>
    </div>`;
  },

  anotice() {
    if (!isRoleAuthenticated("a")) {
      return `<div class="card"><h1>Admin Office login required</h1><p class="mut">Sign in via Admin Office portal first to publish notices.</p><button type="button" class="btn lav" onclick="openPortalLogin('a','anotice')">Admin Log in</button></div>`;
    }
    return `<h1>Publish a notice</h1><p class="mut">Publish notices with an optional photo for passengers.</p>
    <div class="two">
      <div class="card">
        <label>Type</label><select id="nt"><option>Schedule</option><option>Route</option><option>Lost & Found</option><option>General</option></select>
        <label>Title</label><input id="nh" placeholder="e.g. Found Notice — ID Card">
        <label>Details</label><textarea id="nb" rows="4" placeholder="Write notice details..."></textarea>
        <label>Attach image (optional)</label><input type="file" id="ni" accept="image/*" onchange="pickImg(this)">
        ${S.draftImg ? `<div class="prevbox"><div class="mut">Selected: <b>${S.draftImgName}</b></div><img class="nimg" src="${S.draftImg}" alt="Preview"><div class="acts"><button type="button" class="btn alt" onclick="clearImg()">Remove image</button></div></div>` : ""}
        <div class="acts"><button type="button" class="btn" onclick="pub()">Publish notice</button></div>
      </div>
      <div><h2>Published</h2>${(S.notices || []).map((n, i) => nt(n, i)).join("")}</div>
    </div>`;
  },

  reports() {
    if (!isRoleAuthenticated("a")) {
      return `<div class="card"><h1>Admin Office login required</h1><p class="mut">Sign in via Admin Office portal first to view demand reports.</p><button type="button" class="btn lav" onclick="openPortalLogin('a','reports')">Admin Log in</button></div>`;
    }
    const pr = [["Campus → Rikabi Bazar", 86], ["Campus → Subid Bazar", 72], ["Campus → Humayun Chattar", 58]];
    return `<h1>Reports</h1><p class="mut">Route demand and expected passenger occupancy (booking-based).</p>
    <div class="two">
      <div class="card"><h2>Popular routes</h2>${pr.map(([n, v]) => `<div>${n} <b style="float:right">${v}%</b></div><div class="bar"><i style="width:${v}%"></i></div>`).join("")}<div class="mut">Peak time: 3:10 PM</div></div>
      <div class="card"><h2>Expected boarding summary</h2><div class="stat">${booked()}</div><p class="mut">Total booked / expected passengers across trips</p><table><tr><td>Confirmed bookings</td><td>${booked()}</td></tr><tr><td>Stop-based drop-off tracking</td><td>Active</td></tr></table></div>
    </div>`;
  },

  asettings() {
    if (!isRoleAuthenticated("a")) {
      return `<div class="card"><h1>Admin Office login required</h1><p class="mut">Sign in via Admin Office portal first to edit schedule settings.</p><button type="button" class="btn lav" onclick="openPortalLogin('a','asettings')">Admin Log in</button></div>`;
    }
    const busKeys = Object.keys(BN || {});
    return `<h1>Schedule settings</h1><p class="mut">Update service dates, active days, or add trips to the schedule.</p>
    <div class="two">
      <div class="card"><h2>Service dates</h2><label>Schedule effective from</label><input type="date" id="cd" value="${S.cfg?.date || "2026-11-22"}">
        <label>Bus service days</label><div class="acts" style="margin-top:4px">${DN.map((n, i) => `<label style="display:flex;gap:6px;align-items:center;margin:0;font-size:14px;color:var(--ink)"><input type="checkbox" style="width:auto" id="dy${i}" ${(S.cfg?.days || []).includes(i) ? "checked" : ""}>${n}</label>`).join("")}</div>
        <div class="acts"><button type="button" class="btn mint" onclick="saveCfg()">Save settings</button></div>
      </div>
      <div class="card"><h2>Add a trip</h2><label>Bus</label><select id="tb">${busKeys.map((k) => `<option>${k}</option>`).join("")}</select>
        <label>Route stops</label><input id="tr" placeholder="e.g. Rikabi Bazar, Chouhatta, Campus">
        <label>Arrives at campus</label><input id="ta" placeholder="e.g. 8:10 AM">
        <label>Leaves campus</label><input id="tl" placeholder="e.g. 3:10 PM">
        <label>Group</label><select id="tg"><option value="reg">Main trips</option><option value="mid">11 AM trips</option><option value="svc">Short routes</option></select>
        <div class="acts"><button type="button" class="btn sky" onclick="addTrip()">Add trip</button></div>
      </div>
    </div>`;
  }
};

function markStopDone(stopName) {
  if (!stopName) return;
  S.done = S.done || [];
  if (!S.done.includes(stopName)) S.done.push(stopName);
  draw();
}

function toggleBus(idx) {
  if (!S.buses || !S.buses[idx]) return;
  S.buses[idx].on = !S.buses[idx].on;
  draw();
}

const dl = () => [...(S.cfg?.days || [])].sort((a, b) => a - b);
const run = (d) => d.length > 1 && d.every((x, i) => !i || x === d[i - 1] + 1);
function dayTxt() {
  const d = dl();
  return !d.length ? "None" : run(d) ? DN[d[0]].slice(0, 3) + "–" + DN[d[d.length - 1]].slice(0, 3) : d.map((x) => DN[x].slice(0, 3)).join(", ");
}
function dayFull() {
  const d = dl();
  return !d.length ? "no service days" : run(d) ? DN[d[0]] + " to " + DN[d[d.length - 1]] : d.map((x) => DN[x]).join(", ");
}
function dateTxt() {
  const x = new Date((S.cfg?.date || "") + "T00:00:00Z");
  return isNaN(x) ? "—" : x.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
const ltabs = () => [["all", "All trips"], ["reg", "Main trips"], ["mid", "11 AM trips"], ["svc", "Short routes"]].map(([k, l]) => `<button type="button" class="${SF === k ? "on" : ""}" onclick="SF='${k}';draw()">${l}</button>`).join("");
const lbody = () => (R || []).filter((r) => SF === "all" || r[5] === SF).map((r) => `<tr><td class="b">${toEngNum(bn(r[0])[0])}</td><td>${toEngNum(bn(r[0])[1])}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td><span class="tag ${/trial|temporary/.test(r[4]) ? "warn" : r[4].startsWith("Teach") ? "ok" : ""}">${toEngText(r[4])}</span></td></tr>`).join("");
const ldrv = () => (S.buses || []).map((b) => {
  const nameEn = toEngName(b.driver);
  const busNo = toEngNum(bn(b.id)[0]);
  return `<div class="card dr"><div class="av">${driverInit(nameEn)}</div><div><b>${nameEn}</b><div class="mut">Bus No. ${busNo}</div></div><a class="btn mint" href="tel:${b.tel}">Call</a></div>`;
}).join("");

function lg(r) {
  switchRole(r);
  if (r === "p") {
    S.next = "book";
    if (!isRoleAuthenticated("p")) openPortalLogin("p", "book");
    else go("book");
  }
}

function saveCfg() {
  S.cfg = S.cfg || { date: "2026-11-22", days: [0, 1, 2, 3, 4] };
  S.cfg.date = ($("#cd") && $("#cd").value) || S.cfg.date;
  S.cfg.days = DN.map((_, i) => i).filter((i) => $("#dy" + i) && $("#dy" + i).checked);
  toast("Schedule settings updated.");
  draw();
}

function addTrip() {
  const rt = ($("#tr") && $("#tr").value.trim()) || "";
  if (!rt) return toast("Write the route stops first.");
  R.push([
    ($("#tb") && $("#tb").value) || "MU-01",
    rt,
    ($("#ta") && $("#ta").value.trim()) || "—",
    ($("#tl") && $("#tl").value.trim()) || "—",
    "Students",
    ($("#tg") && $("#tg").value) || "reg"
  ]);
  toast("Trip added.");
  ["tr", "ta", "tl"].forEach((i) => {
    const el = $("#" + i);
    if (el) el.value = "";
  });
  draw();
}

function sendOtp(portalOverride) {
  const portal = portalOverride || S.authRole || "p";
  const nm = ($("#nm") && $("#nm").value.trim()) || "";
  const em = ($("#em") && $("#em").value.trim().toLowerCase()) || "";
  if (!nm) return toast("Type your full name.");
  if (!em.includes("@")) return toast("Enter a valid email address.");

  if (portal === "a") {
    const desk = ($("#desk") && $("#desk").value.trim()) || "";
    if (!desk) return toast("Enter your office desk / passcode.");
    S.pend = { name: nm, email: em, id: "ADMIN-OFFICE", desk, role: "Admin", portal: "a" };
    S.otp = "115083";
    draw();
    toast("Admin OTP ready. Enter 6-digit code to verify.");
    return;
  }

  if (portal === "d") {
    const did = ($("#id") && $("#id").value.trim()) || "";
    if (!did) return toast("Enter your Driver ID.");
    S.pend = { name: nm, email: em, id: did, role: "Driver", portal: "d" };
    S.otp = "115083";
    draw();
    toast("Driver OTP ready. Enter 6-digit code to verify.");
    return;
  }

  const id = ($("#id") && $("#id").value.trim()) || "";
  const ro = ($("#ro") && $("#ro").value) || "Student";
  if (!isValidMuId(id, ro)) return toast("Enter a valid ID like 257-118-967.");
  S.pend = { name: nm, email: em, id, role: ro, portal: "p" };
  S.otp = "115083";
  draw();
  toast("OTP ready. Enter your 6-digit code to verify.");
}

function verify() {
  const code = ($("#ot") && $("#ot").value.trim()) || "";
  if (!/^\d{6}$/.test(code)) return toast("Enter a valid 6-digit OTP code.");
  const portal = S.pend?.portal || S.authRole || "p";
  S.user = {
    name: S.pend.name,
    email: S.pend.email,
    id: S.pend.id,
    role: S.pend.role,
    portal
  };
  S.done = [];
  S.role = portal;
  S.otp = null;
  const dest = S.next || START[portal] || "landing";
  S.next = null;
  toast("Logged in.");
  go(dest);
}

function pick(id) {
  const r = parseInt(id, 10);
  if (r <= 2 && S.user.role === "Student") return toast("Rows 1–2 are reserved for teachers and staff.");
  const maxSeats = 1 + MULTI_FRIENDS.length;
  let cur = Array.isArray(S.selectedSeats) ? [...S.selectedSeats] : S.seat ? [S.seat] : [];
  if (cur.includes(id)) {
    cur = cur.filter((x) => x !== id);
  } else if (maxSeats === 1) {
    cur = [id];
  } else if (cur.length >= maxSeats) {
    cur.shift();
    cur.push(id);
  } else {
    cur.push(id);
  }
  S.selectedSeats = cur;
  S.seat = cur[0] || null;
  draw();
}

function confirmBooking() {
  const selectedSeats = Array.isArray(S.selectedSeats) ? S.selectedSeats : S.seat ? [S.seat] : [];
  const needed = 1 + MULTI_FRIENDS.length;
  if (!selectedSeats.length) return toast("Pick at least one seat first.");
  if (MULTI_FRIENDS.length > 0 && selectedSeats.length < needed) {
    return toast(`Select ${needed} seats for you and your ${MULTI_FRIENDS.length} friend(s).`);
  }
  const allTaken = (S.taken || []).concat((S.bookings || []).flatMap((b) => [b.seat, b.fSeat, ...(b.seats || [])].filter(Boolean)));
  for (const sId of selectedSeats) {
    if (allTaken.includes(sId)) return toast(`Seat ${sId} is already taken.`);
    if (parseInt(sId, 10) <= 2 && S.user.role === "Student") return toast(`Seat ${sId} is in a faculty row.`);
  }
  const tok = "MU-" + selectedSeats[0] + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
  const friendsCopy = [...MULTI_FRIENDS];

  S.bookings.push({
    seat: selectedSeats[0],
    fSeat: selectedSeats[1] || null,
    fName: friendsCopy[0] || "",
    seats: selectedSeats,
    friends: friendsCopy,
    drop: S.drop,
    route: S.route,
    time: S.time,
    name: S.user.name,
    token: tok
  });
  if (typeof syncBookingGroupToServer === "function") {
  syncBookingGroupToServer(S.bookings[S.bookings.length - 1]);
}
  S.seat = null;
  S.selectedSeats = [];
  MULTI_FRIENDS = [];
  toast("Seat booking confirmed.");
  go("ticket");

  fetch("book_seat.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: S.user.name,
      user_id: S.user.id,
      role: S.user.role,
      route: S.route,
      time: S.time,
      drop_stop: S.drop,
      token: tok,
      seats: selectedSeats,
      friends: friendsCopy
    })
  })
    .then((res) => res.json())
    .then((data) => {
      if (data && data.ok) {
        toast("Saved to mu_bus database.");
      } else {
        toast("Booked locally (DB notice: " + ((data && data.error) || "check PHP") + ")");
      }
    })
    .catch(() => {
      toast("Booked locally (offline/PHP not reached).");
    });
}

function selectGpsBus(val) {
  S.gpsBus = val;
  draw();
}
function simGpsStep() {
  const g = GPS_BUSES[S.gpsBus];
  if (!g) return;
  if (g.idx < g.stops.length - 1) {
    g.idx++;
    g.eta = Math.max(1, (g.stops.length - 1 - g.idx) * 3) + " min";
    g.ping = "Updated just now";
    toast(`${S.gpsBus} moved to ${g.stops[g.idx]}`);
  } else {
    toast(`${S.gpsBus} has reached the final stop.`);
  }
  draw();
}
function resetGpsBus() {
  const g = GPS_BUSES[S.gpsBus];
  if (!g) return;
  g.idx = 0;
  g.eta = (g.stops.length - 1) * 3 + " min";
  g.ping = "Reset just now";
  toast(`${S.gpsBus} reset to start stop.`);
  draw();
}
function toggleGpsAuto() {
  S.gpsAuto = !S.gpsAuto;
  if (S.gpsTimer) {
    clearInterval(S.gpsTimer);
    S.gpsTimer = null;
  }
  if (S.gpsAuto) {
    S.gpsTimer = setInterval(() => {
      const g = GPS_BUSES[S.gpsBus];
      if (!g) return;
      if (g.idx < g.stops.length - 1) {
        g.idx++;
        g.eta = Math.max(1, (g.stops.length - 1 - g.idx) * 3) + " min";
        g.ping = "Active";
      } else {
        g.idx = 0;
        g.eta = (g.stops.length - 1) * 3 + " min";
        g.ping = "Cycle restarted";
      }
      if (S.tab === "gps") draw();
    }, 5500);
  }
  draw();
}

function pickImg(inp) {
  const f = inp.files && inp.files[0];
  if (!f) return;
  if (!f.type.startsWith("image/")) return toast("Please choose an image file.");
  if (f.size > 2 * 1024 * 1024) return toast("Image must be under 2 MB.");
  const rd = new FileReader();
  rd.onload = () => {
    S.draftImg = rd.result;
    S.draftImgName = f.name;
    draw();
  };
  rd.readAsDataURL(f);
}
function clearImg() {
  S.draftImg = null;
  S.draftImgName = "";
  draw();
}
function pub() {
  const h = ($("#nh") && $("#nh").value.trim()) || "";
  if (!h) return toast("Add a title first.");
  S.notices.unshift({
    t: ($("#nt") && $("#nt").value) || "General",
    h,
    b: ($("#nb") && $("#nb").value.trim()) || "No extra details.",
    img: S.draftImg
  });
  S.draftImg = null;
  S.draftImgName = "";
  toast("Notice published.");
  draw();
}

V.landing = () => `<div class="lp">
  <div class="hero"><div class="wrap">
    <span class="tag" style="background:#bae6fd;color:#0f2347">Metropolitan University, Sylhet</span>
    <h1>Welcome to <span style="color:#0284c7">MU BUS</span></h1>
    <div class="hero-bar"><span>Smart bus schedules</span><span class="sep">|</span><span>Seat booking</span><span class="sep">|</span><span>Live route updates</span></div>
    <p>Smart bus schedules, seat booking, and live route updates for Metropolitan University, Sylhet.</p>
    <div class="acts">
      <button type="button" class="btn sky" onclick="lg('p')">Log in to book a seat</button>
      <button type="button" class="btn mint" onclick="to('schedule')">View bus schedule</button>
      <button type="button" class="btn lav" onclick="to('contact-sec')">Connect with Us</button>
    </div>
    <div class="chips">
      <div><b>${(S.buses || []).filter((b) => b.on).length}</b>university buses active</div>
      <div><b>${(R || []).length}</b>daily trips</div>
      <div><b>${dayTxt()}</b>service days</div>
      <div><b>${dateTxt()}</b>effective from</div>
    </div>
    <div class="hero-campus-join">${campusCard()}</div>
  </div></div>

  <div class="body-wrap">
    <section id="schedule">
      <h2>Daily Bus Schedule</h2>
      <p class="mut">Effective from <b>${dateTxt()}</b> · Active on <b>${dayFull()}</b>.</p>
      <div class="tabs">${ltabs()}</div>
      <div class="tw"><table><thead><tr><th>Bus No.</th><th>Reg. No.</th><th>Route & Stops</th><th>Campus Arrival</th><th>Campus Departure</th><th>Passenger Group</th></tr></thead><tbody>${lbody()}</tbody></table></div>
    </section>

    <section id="drivers-sec">
      <h2>Drivers</h2>
      <div class="grid">${ldrv()}</div>
    </section>

    <section id="notices-sec">
      <h2>Notices</h2>
      <div class="grid">${(S.notices || []).map((n, i) => nt(n, i)).join("")}</div>
    </section>

    <section id="contact-sec">
      ${connectCard()}
    </section>
  </div>
</div>`;

const STORAGE_KEY = "MU_BUS_PERSIST_V1";

function saveFullState() {
  try {
    const nmEl = $("#nm");
    const emEl = $("#em");
    const idEl = $("#id");
    const deskEl = $("#desk");
    const roEl = $("#ro");
    const otEl = $("#ot");
    const ntEl = $("#nt");
    const nhEl = $("#nh");
    const nbEl = $("#nb");
    const cdEl = $("#cd");
    const tbEl = $("#tb");
    const trEl = $("#tr");
    const taEl = $("#ta");
    const tlEl = $("#tl");
    const tgEl = $("#tg");
    const frEl = $("#frInput");

    const draftFields = {
      loginName: nmEl ? nmEl.value : "",
      loginEmail: emEl ? emEl.value : "",
      loginId: idEl ? idEl.value : "",
      loginDesk: deskEl ? deskEl.value : "",
      loginRole: roEl ? roEl.value : "Student",
      otpCode: otEl ? otEl.value : "",
      friendInput: frEl ? frEl.value : "",
      noticeType: ntEl ? ntEl.value : "Schedule",
      noticeTitle: nhEl ? nhEl.value : "",
      noticeBody: nbEl ? nbEl.value : "",
      cfgDate: cdEl ? cdEl.value : (S.cfg && S.cfg.date) || "2026-11-22",
      cfgDays: DN.map((_, i) => i).filter((i) => {
        const cb = $("#dy" + i);
        return cb ? cb.checked : !!(S.cfg && Array.isArray(S.cfg.days) && S.cfg.days.includes(i));
      }),
      tripBus: tbEl ? tbEl.value : "",
      tripRoute: trEl ? trEl.value : "",
      tripArr: taEl ? taEl.value : "",
      tripDep: tlEl ? tlEl.value : "",
      tripGrp: tgEl ? tgEl.value : "reg"
    };

    const payload = {
      S: {
        role: S.role,
        tab: S.tab,
        authRole: S.authRole,
        user: S.user,
        pend: S.pend,
        otp: S.otp,
        next: S.next,
        seat: S.seat,
        selectedSeats: Array.isArray(S.selectedSeats) ? S.selectedSeats : [],
        friend: S.friend,
        drop: S.drop,
        route: S.route,
        time: S.time,
        taken: Array.isArray(S.taken) ? S.taken : [],
        bookings: Array.isArray(S.bookings) ? S.bookings : [],
        done: Array.isArray(S.done) ? S.done : [],
        buses: Array.isArray(S.buses) ? S.buses : [],
        notices: Array.isArray(S.notices) ? S.notices : [],
        gpsBus: S.gpsBus,
        cfg: S.cfg || { date: "2026-11-22", days: [0, 1, 2, 3, 4] }
      },
      SF,
      MULTI_FRIENDS: Array.isArray(MULTI_FRIENDS) ? MULTI_FRIENDS : [],
      R: Array.isArray(window.R) ? window.R : [],
      GPS_BUSES: window.GPS_BUSES || {},
      draftFields
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (e) {
    console.warn("State save skipped:", e);
  }
}

function restoreFullState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return null;

    if (data.S && typeof data.S === "object") {
      Object.assign(S, data.S);
      // always start logged out: users must log in again after reload
      S.user = null; S.pend = null; S.otp = null; S.authRole = null; S.role = "g"; S.tab = "landing"; S.next = null;
      if (S.otp && !S.pend) {
        S.otp = null;
      }
      if (S.tab === "login" && !S.user && !S.pend) {
        S.tab = "landing";
      }
    }
    if (typeof data.SF === "string") {
      SF = data.SF;
    }
    if (Array.isArray(data.MULTI_FRIENDS)) {
      MULTI_FRIENDS = data.MULTI_FRIENDS;
    }
    if (Array.isArray(data.R) && data.R.length) {
      window.R = data.R;
    }
    if (data.GPS_BUSES && typeof data.GPS_BUSES === "object") {
      Object.keys(data.GPS_BUSES).forEach((k) => {
        if (window.GPS_BUSES[k]) {
          Object.assign(window.GPS_BUSES[k], data.GPS_BUSES[k]);
        } else {
          window.GPS_BUSES[k] = data.GPS_BUSES[k];
        }
      });
    }
    return data.draftFields || null;
  } catch (e) {
    console.warn("State restore skipped:", e);
    return null;
  }
}

function applyDraftFields(df) {
  if (!df || typeof df !== "object") return;
  if ($("#nm") && df.loginName) $("#nm").value = df.loginName;
  if ($("#em") && df.loginEmail) $("#em").value = df.loginEmail;
  if ($("#id") && df.loginId) $("#id").value = df.loginId;
  if ($("#desk") && df.loginDesk) $("#desk").value = df.loginDesk;
  if ($("#ro") && df.loginRole) $("#ro").value = df.loginRole;
  if ($("#ot") && df.otpCode) $("#ot").value = df.otpCode;
  if ($("#frInput") && df.friendInput) $("#frInput").value = df.friendInput;
  if ($("#nt") && df.noticeType) $("#nt").value = df.noticeType;
  if ($("#nh") && df.noticeTitle) $("#nh").value = df.noticeTitle;
  if ($("#nb") && df.noticeBody) $("#nb").value = df.noticeBody;
  if ($("#cd") && df.cfgDate) $("#cd").value = df.cfgDate;
  if (Array.isArray(df.cfgDays)) {
    DN.forEach((_, i) => {
      const cb = $("#dy" + i);
      if (cb) cb.checked = df.cfgDays.includes(i);
    });
  }
  if ($("#tb") && df.tripBus) $("#tb").value = df.tripBus;
  if ($("#tr") && df.tripRoute) $("#tr").value = df.tripRoute;
  if ($("#ta") && df.tripArr) $("#ta").value = df.tripArr;
  if ($("#tl") && df.tripDep) $("#tl").value = df.tripDep;
  if ($("#tg") && df.tripGrp) $("#tg").value = df.tripGrp;
}

const _drawBeforePersist = draw;
draw = function () {
  _drawBeforePersist();
  saveFullState();
};

document.addEventListener("input", saveFullState);
document.addEventListener("change", saveFullState);
window.addEventListener("beforeunload", saveFullState);

window.addEventListener("DOMContentLoaded", () => {
  const df = restoreFullState();
  draw();
  applyDraftFields(df);
});