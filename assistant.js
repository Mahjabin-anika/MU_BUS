// MU BUS Assistant — answers bus-time questions from the schedule table (R) in data.js
// Rule-based (no internet / API key needed). Works with Bangla and English.
(function () {
  "use strict";

  const BN_D = "০১২৩৪৫৬৭৮৯";
  const enDigits = (s) => String(s).replace(/[০-৯]/g, (d) => BN_D.indexOf(d));
  const bnDigits = (s) => String(s).replace(/\d/g, (d) => BN_D[d]);
  const norm = (s) =>
    String(s || "")
      .normalize("NFC")
      .toLowerCase()
      .replace(/[\s\u200b\u200c\u200d.,;:!?'"()\-_/\\→]+/g, "");

  // ---- stops (key = Bangla spelling used in the schedule) ----
  const STOP_DEFS = [
    { bn: "রিকাবিবাজার", en: "Rikabi Bazar", key: "রিকাবিবাজার", alias: ["রিকাবিবাজার", "রিকাইবাজার", "রিকাবি", "রিকাই", "রিকাবী", "রিকাব", "rikabi", "rikai", "rikaby", "rikabibazar", "rikaibazar"] },
    { bn: "সুবিদ বাজার", en: "Subid Bazar", key: "সুবিদবাজার", alias: ["সুবিদবাজার", "সুবিদ", "সুবিধবাজার", "সুবিধ", "subid", "subidbazar", "subit", "shubid", "subhid"] },
    { bn: "মদিনা মার্কেট", en: "Madina Market", key: "মদিনামার্কেট", alias: ["মদিনামার্কেট", "মদিনা", "মাদিনা", "madina", "modina"] },
    { bn: "চৌহাট্টা", en: "Chouhatta", key: "চৌহাট্টা", alias: ["চৌহাট্টা", "চৌহাটা", "chouhatta", "chowhatta", "chauhatta", "chouhata"] },
    { bn: "কুমারপাড়া", en: "Kumarpara", key: "কুমারপাড়া", alias: ["কুমারপাড়া", "কুমারপারা", "kumarpara", "kumarpar"] },
    { bn: "নাইওরপুল", en: "Naiorpul", key: "নাইওরপুল", alias: ["নাইওরপুল", "নাইয়রপুল", "naiorpul", "naiyorpul", "naiorpool"] },
    { bn: "শাহী ঈদগাহ", en: "Shahi Eidgah", key: "শাহীঈদগাহ", alias: ["শাহীঈদগাহ", "ঈদগাহ", "ঈদগা", "eidgah", "idgah", "shahieidgah"] },
    { bn: "আম্বরখানা", en: "Ambarkhana", key: "আম্বরখানা", alias: ["আম্বরখানা", "আম্বারখানা", "ambarkhana", "amberkhana", "ambarkhana"] },
    { bn: "হুমায়ুন চত্বর", en: "Humayun Chattar", key: "হুমায়ুনচত্বর", alias: ["হুমায়ুনচত্বর", "হুমায়ুন", "humayun", "humayunchattar"] },
    { bn: "শিবগঞ্জ", en: "Shibgonj", key: "শিবগঞ্জ", alias: ["শিবগঞ্জ", "shibgonj", "shibganj"] },
    { bn: "পাঠানটুলা", en: "Pathantula", key: "পাঠানটুলা", alias: ["পাঠানটুলা", "pathantula", "pathantola"] },
    { bn: "কাজিবাজার", en: "Kajibazar", key: "কাজিবাজার", alias: ["কাজিবাজার", "kajibazar", "kazibazar"] },
    { bn: "তেমুখি", en: "Temukhi", key: "তেমুখি", alias: ["তেমুখি", "temukhi"] },
    { bn: "রোজভিউ", en: "Roseview", key: "রোজভিউ", alias: ["রোজভিউ", "roseview"] },
    { bn: "শ্রীরামপুর / সুরমা গেইট", en: "Sreerampur / Surma Gate", key: "শ্রীরামপুর", alias: ["শ্রীরামপুর", "সুরমাগেইট", "সুরমা", "sreerampur", "surmagate"] }
  ].map((s) => ({
    ...s,
    keyN: norm(s.key),
    aliasN: s.alias.map(norm)
  }));

  // ---- time parsing: "সকাল ৮-১০" -> 8:10 AM ----
  function parseT(s) {
    const t = enDigits(String(s || "").normalize("NFC"));
    const m = t.match(/(সকাল|দুপুর|বিকাল|সন্ধ্যা|রাত)\s*(\d{1,2})\s*[-:]\s*(\d{2})/);
    if (!m) return null;
    let h = +m[2];
    const min = +m[3];
    if (m[1] !== "সকাল" && h < 12) h += 12;
    return { min: h * 60 + min, h, m: min, p: m[1] };
  }
  const pad = (n) => String(n).padStart(2, "0");
  function fmt(t) {
    const h12 = t.h % 12 || 12;
    return `${h12}:${pad(t.m)} ${t.h < 12 ? "AM" : "PM"}`;
  }

  function schedule() {
    const src = typeof R !== "undefined" && Array.isArray(R) ? R : [];
    return src.map((r) => ({
      bus: r[0],
      stops: String(r[1] || ""),
      stopsN: norm(r[1]),
      arr: r[2],
      dep: r[3],
      arrT: parseT(r[2]),
      depT: parseT(r[3]),
      group: String(r[4] || "")
    }));
  }

  function tagOf(row, bn) {
    const g = row.group.toLowerCase();
    if (g.includes("trial")) return bn ? " (পরীক্ষামূলক)" : " (trial)";
    if (g.includes("temporary")) return bn ? " (অস্থায়ী)" : " (temporary)";
    if (g.includes("teacher")) return bn ? " (শিক্ষকদের সার্ভিস)" : " (teachers' service)";
    return "";
  }

  // ---- understanding the question ----
  function findStops(qn) {
    const found = [];
    STOP_DEFS.forEach((s) => {
      let idx = -1;
      s.aliasN.forEach((a) => {
        const i = qn.indexOf(a);
        if (i >= 0 && (idx < 0 || i < idx)) idx = i;
      });
      if (idx >= 0) found.push({ stop: s, idx });
    });
    return found.sort((a, b) => a.idx - b.idx).map((x) => x.stop);
  }

  function detectDirection(qn) {
    const fromCampus = /(ক্যাম্পাসথেকে|ভার্সিটিথেকে|ভার্সিটিরথেকে|campustheke|fromcampus|campusto|varsityto|universityto|ক্লাসশেষ|classsesh|classshesh|classend|afterclass|ফিরব|ফিরবো|ফেরার|ferar|ferbo|নামবো|নামব|নামবে|nambo|nambe|ডেস্টিনেশন|destination|gohome|goinghome|বাসায়ফিরব)/;
    const toCampus = /(থেকেক্যাম্পাস|থেকেভার্সিটি|ক্যাম্পাসে|ভার্সিটিতে|ভার্সিটিযাব|ক্যাম্পাসেরদিকে|tocampus|campuse|varsitye|আসবে|আসব|আসবো|ক্লাসেযাব|bateshwar|বটেশ্বর|fromhome|toclass|tovarsity|touniversity|বাসাথেকে)/;
    if (fromCampus.test(qn)) return "from";
    if (toCampus.test(qn)) return "to";
    return "both";
  }

  function detectPeriods(raw) {
    const p = [];
    if (/সকাল|sokal|shokal|morning/.test(raw)) p.push("সকাল");
    if (/দুপুর|dupur|noon/.test(raw)) p.push("দুপুর");
    if (/বিকাল|বিকেল|bikal|bikel|evening|সন্ধ্যা|sondha/.test(raw)) p.push("বিকাল", "সন্ধ্যা");
    if (/afternoon/.test(raw)) p.push("দুপুর", "বিকাল");
    return p;
  }

  function detectHour(raw) {
    const t = enDigits(raw);
    const m = t.match(/(?:^|[^\d\-])(\d{1,2})\s*(?::\s*\d{2}\s*)?(am|pm|টা|টায়|টার|ta\b|tar\b|tay\b|:)/);
    if (!m) return null;
    const h = +m[1];
    if (h < 1 || h > 12) return null;
    return { h, ampm: m[2] === "am" || m[2] === "pm" ? m[2] : null };
  }

  function rowsFor(stop, mode, opts) {
    const key = stop.keyN;
    const seen = new Map();
    schedule().forEach((row) => {
      if (!row.stopsN.includes(key)) return;
      const t = mode === "to" ? row.arrT : row.depT;
      if (!t) return;
      if (opts.periods.length && !opts.periods.includes(t.p)) return;
      if (opts.hour) {
        const hh = t.h % 12 || 12;
        if (hh !== opts.hour.h) return;
        if (opts.hour.ampm === "am" && t.h >= 12) return;
        if (opts.hour.ampm === "pm" && t.h < 12) return;
      }
      if (opts.nextFrom != null && t.min < opts.nextFrom) return;
      const k = row.bus + "|" + t.min;
      if (seen.has(k)) seen.get(k).count++;
      else seen.set(k, { row, t, count: 1 });
    });
    return [...seen.values()].sort((a, b) => a.t.min - b.t.min);
  }

  function listLines(items, bn) {
    return items
      .map(({ row, t, count }) => {
        const label = row.bus + (count > 1 ? ` ×${count}` : "");
        const orig = row.arrT === t ? row.arr : row.dep;
        return `• ${label} — ${bn ? orig + " (" + fmt(t) + ")" : fmt(t)}${tagOf(row, bn)}`;
      })
      .join("\n");
  }

  function introText(bn) {
    return bn
      ? "আমি MU BUS সহকারী। বাসের সময়সূচি নিয়ে প্রশ্ন করুন। যেমন:\n• ক্যাম্পাস থেকে রিকাবিবাজারের বাস কখন?\n• সুবিদ বাজার থেকে সকালে ক্যাম্পাসে কয়টায় আসবে?\n• আমি রিকাবিবাজার নামবো, পরের বাস কখন?\n• MU-05 বাসের সময়"
      : "I'm the MU BUS assistant. Ask me about bus times, for example:\n• When is the bus from campus to Rikabi Bazar?\n• What time does the Subid Bazar bus reach campus in the morning?\n• I get off at Rikabi Bazar, when is the next bus?\n• MU-05 bus times";
  }

  function stopListText(bn) {
    const names = STOP_DEFS.map((s) => (bn ? s.bn : s.en)).join(", ");
    return bn ? "আমি এই স্টপগুলোর তথ্য দিতে পারি: " + names : "I can answer for these stops: " + names;
  }

  function dayNote(bn) {
    try {
      const days = typeof S !== "undefined" && S && S.cfg && S.cfg.days ? S.cfg.days : [0, 1, 2, 3, 4];
      if (!days.includes(new Date().getDay())) {
        return bn ? "\n\nℹ️ আজ শুক্র/শনিবার, সাধারণত বাস সার্ভিস রবি–বৃহস্পতিবার চলে।" : "\n\nℹ️ Buses normally run Sunday–Thursday only.";
      }
    } catch (e) {}
    return "";
  }

  function answer(text) {
    const raw = String(text || "").normalize("NFC").toLowerCase().trim();
    const bn = /[\u0980-\u09FF]/.test(raw);
    if (!raw) return introText(bn);

    const qn = norm(raw);

    // greetings / help
    if (/^(hi|hello|hey|hola|হাই|হ্যালো|হেলো|সালাম|আসসালামু|assalam)/.test(raw) || /(help|সাহায্য|কিপারো|কীপারো|whatcanyou)/.test(qn)) {
      return introText(bn);
    }

    // a specific bus: "MU-05"
    const busM = raw.match(/mu[-\s]?0?([1-7])\b/);
    const stops = findStops(qn);
    if (busM && stops.length === 0) {
      const code = "MU-0" + busM[1];
      const rows = schedule().filter((r) => r.bus === code);
      if (!rows.length) return bn ? `${code} এর কোনো সময়সূচি পাইনি।` : `No schedule found for ${code}.`;
      const lines = rows
        .map((r) => {
          const a = r.arrT ? fmt(r.arrT) : "—";
          const d = r.depT ? fmt(r.depT) : "—";
          return bn
            ? `• ${r.stops}\n   ক্যাম্পাসে পৌঁছায়: ${a === "—" ? "—" : bnDigits(a)} | ক্যাম্পাস থেকে ছাড়ে: ${d === "—" ? "—" : bnDigits(d)}${tagOf(r, true)}`
            : `• ${r.stops}\n   Arrives at campus: ${a} | Leaves campus: ${d}${tagOf(r, false)}`;
        })
        .join("\n");
      return (bn ? `${code} বাসের সময়সূচি:\n` : `Schedule for ${code}:\n`) + lines + dayNote(bn);
    }

    if (stops.length === 0) {
      return (bn ? "কোন স্টপের বাস জানতে চান বুঝতে পারিনি। স্টপের নাম লিখুন, যেমন \"রিকাবিবাজার\" বা \"সুবিদ বাজার\"।\n\n" : "I couldn't tell which stop you mean. Please type a stop name, e.g. \"Rikabi Bazar\" or \"Subid Bazar\".\n\n") + stopListText(bn);
    }

    const dir = detectDirection(qn);
    const periods = detectPeriods(raw);
    const hour = detectHour(raw);
    const wantsNext = /এখন|\bnow\b|\bnext\b|পরের|এরপর|upcoming/.test(raw);
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();

    const out = [];
    stops.slice(0, 2).forEach((stop) => {
      const name = bn ? stop.bn : stop.en;
      const modes = dir === "both" ? ["to", "from"] : [dir];
      modes.forEach((mode) => {
        let items = rowsFor(stop, mode, { periods, hour, nextFrom: wantsNext ? nowMin : null });
        const head =
          mode === "to"
            ? bn ? `${name} থেকে ক্যাম্পাসে যাওয়ার বাস (ক্যাম্পাসে পৌঁছানোর সময়):` : `Buses from ${name} to campus (campus arrival time):`
            : bn ? `ক্যাম্পাস থেকে ${name} যাওয়ার বাস (ক্যাম্পাস থেকে ছাড়ার সময়):` : `Buses from campus to ${name} (campus departure time):`;
        if (!items.length && !wantsNext && (periods.length || hour)) {
          const all = rowsFor(stop, mode, { periods: [], hour: null, nextFrom: null });
          if (all.length) {
            out.push(head + "\n" + (bn ? "ℹ️ আপনার বলা সময়ে সরাসরি কোনো বাস নেই। সারা দিনের বাস:\n" : "ℹ️ No bus at that exact time. All buses of the day:\n") + listLines(all, bn));
            return;
          }
        }
        if (!items.length) {
          let msg;
          if (wantsNext) msg = bn ? "আজকের মতো আর বাস নেই (শিডিউল অনুযায়ী)।" : "No more buses today (as per the schedule).";
          else msg = bn ? "এই শর্তে কোনো বাস পাইনি।" : "No bus found for that.";
          out.push(head + "\n" + msg);
          return;
        }
        if (wantsNext) items = items.slice(0, 3);
        out.push(head + "\n" + listLines(items, bn));
      });
    });

    let note = "";
    if (stops.length && (dir === "to" || dir === "both")) {
      note += bn
        ? "\n\nℹ️ সময়সূচিতে শুধু ক্যাম্পাসে পৌঁছানোর সময় আছে। আপনার স্টপ থেকে বাস এর আগে ছাড়ে, তাই আগে গিয়ে অপেক্ষা করুন।"
        : "\n\nℹ️ The schedule lists campus arrival time only. The bus leaves your stop earlier, so be at the stop in advance.";
    }
    if (dir === "both") {
      note += bn ? "\nℹ️ কোন দিকে যাবেন জানালে নির্দিষ্ট করে বলতে পারব (যেমন \"ক্যাম্পাস থেকে\" বা \"ক্যাম্পাসে\")।" : "\nℹ️ Tell me the direction (\"from campus\" or \"to campus\") and I'll narrow it down.";
    }
    return out.join("\n\n") + note + dayNote(bn);
  }

  window.aiAnswer = answer;

  // ================= UI (browser only) =================
  if (typeof document === "undefined") return;

  const css = `
  #aiLauncher{position:fixed;right:18px;bottom:18px;z-index:60;display:none;align-items:center;gap:8px;border:0;border-radius:99px;padding:12px 18px;font:700 14px "Segoe UI",system-ui,sans-serif;cursor:pointer;color:#f0fdfa;background:linear-gradient(135deg,#0f766e,#0284c7);box-shadow:0 10px 26px rgba(15,37,74,.35)}
  #aiLauncher:hover{filter:brightness(1.08)}
  #aiPanel{position:fixed;right:18px;bottom:76px;z-index:61;width:360px;max-width:calc(100vw - 24px);height:480px;max-height:calc(100vh - 110px);display:none;flex-direction:column;background:#fbfaf7;border:2px solid #5eead4;border-radius:18px;box-shadow:0 18px 44px rgba(15,37,74,.3);overflow:hidden;font:14px/1.5 "Segoe UI",system-ui,sans-serif;color:#0f172a}
  #aiPanel.open{display:flex}
  #aiHead{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;background:linear-gradient(90deg,#081428,#0f254a);color:#e0f2fe;font-weight:700}
  #aiHead small{display:block;font-weight:400;color:#99f6e4;font-size:11.5px}
  #aiClose{background:none;border:0;color:#e0f2fe;font-size:22px;cursor:pointer;line-height:1}
  #aiMsgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f0fdfa}
  .aiMsg{max-width:90%;padding:9px 12px;border-radius:12px;white-space:pre-wrap;word-break:break-word}
  .aiMsg.bot{background:#fff;border:1.5px solid #99f6e4;align-self:flex-start}
  .aiMsg.me{background:#0f254a;color:#e0f2fe;align-self:flex-end}
  #aiForm{display:flex;gap:8px;padding:10px 12px;border-top:1.5px solid #99f6e4;background:#fbfaf7}
  #aiInput{flex:1;padding:9px 10px;border:1.5px solid #5eead4;border-radius:10px;font:inherit;background:#fff}
  #aiSend{border:0;border-radius:10px;padding:0 14px;font:700 14px inherit;color:#e0f2fe;background:linear-gradient(135deg,#0f254a,#1d4ed8);cursor:pointer}
  `;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  let launcher, panel, msgs, input;

  function addMsg(text, who) {
    const d = document.createElement("div");
    d.className = "aiMsg " + who;
    d.textContent = text;
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
  }

  // wipe the conversation so the next person never sees earlier questions
  function resetChat() {
    if (!msgs) return;
    msgs.innerHTML = "";
    if (input) input.value = "";
    addMsg(introText(true), "bot");
  }

  function closePanel() {
    panel.classList.remove("open");
    resetChat();
  }

  function ask(q) {
    q = String(q || "").trim();
    if (!q) return;
    addMsg(q, "me");
    let a;
    try {
      a = answer(q);
    } catch (e) {
      a = "Sorry, something went wrong. / দুঃখিত, কিছু একটা সমস্যা হয়েছে।";
    }
    setTimeout(() => addMsg(a, "bot"), 250);
  }

  function build() {
    launcher = document.createElement("button");
    launcher.id = "aiLauncher";
    launcher.type = "button";
    launcher.innerHTML = "🤖 <span>Ask AI · বাসের সময়</span>";
    launcher.onclick = () => {
      if (panel.classList.contains("open")) {
        closePanel();
      } else {
        panel.classList.add("open");
        input.focus();
      }
    };

    panel = document.createElement("div");
    panel.id = "aiPanel";
    panel.innerHTML = `
      <div id="aiHead"><div>MU BUS Assistant<small>বাসের সময়সূচি সহকারী</small></div><button id="aiClose" type="button" aria-label="Close">×</button></div>
      <div id="aiMsgs"></div>
      <form id="aiForm" autocomplete="off"><input id="aiInput" type="text" placeholder="প্রশ্ন লিখুন… / Ask a question…" /><button id="aiSend" type="submit">Send</button></form>`;
    document.body.appendChild(launcher);
    document.body.appendChild(panel);

    msgs = panel.querySelector("#aiMsgs");
    input = panel.querySelector("#aiInput");
    panel.querySelector("#aiClose").onclick = closePanel;
    panel.querySelector("#aiForm").onsubmit = (e) => {
      e.preventDefault();
      const v = input.value;
      input.value = "";
      ask(v);
    };

    addMsg(introText(true), "bot");
  }

  function sync() {
    if (!launcher) return;
    const onHome = typeof S !== "undefined" && S && S.role === "g" && S.tab === "landing";
    launcher.style.display = onHome ? "inline-flex" : "none";
    if (!onHome && panel.classList.contains("open")) closePanel();
  }

  function init() {
    if (launcher) return;
    build();
    if (typeof draw === "function") {
      const prev = draw;
      draw = function () {
        prev.apply(this, arguments);
        sync();
      };
    }
    sync();
  }

  if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", init);
  else init();
  window.addEventListener("DOMContentLoaded", () => setTimeout(sync, 0));
})();