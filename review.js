const REVIEW_API = "review.php";

let rvRating = 0;
let rvDraft = "";
let rvList = [];
let rvSummary = { count: 0, avg: 0, dist: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };
let rvError = "";
let rvLoadedKey = "";
let rvBusy = false;

function rvEsc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function rvUid() {
  if (typeof S !== "undefined" && S && S.user) {
    return String(S.user.id || S.user.studentId || S.user.email || S.user.name || "").trim();
  }
  return "";
}

function rvUname() {
  if (typeof S !== "undefined" && S && S.user) {
    return String(S.user.name || S.user.id || "Passenger").trim();
  }
  return "Passenger";
}

function rvStars(n) {
  n = Math.max(0, Math.min(5, Number(n) || 0));
  return `<span style="color:#f59e0b;letter-spacing:1px;">${"★".repeat(n)}</span><span style="color:#cbd5e1;letter-spacing:1px;">${"☆".repeat(5 - n)}</span>`;
}

function ensureReviewTabs() {
  if (typeof TABS === "undefined" || !TABS) return;
  if (Array.isArray(TABS.p) && !TABS.p.some(([k]) => k === "review")) {
    TABS.p.push(["review", "Review"]);
  }
  if (Array.isArray(TABS.a) && !TABS.a.some(([k]) => k === "areviews")) {
    TABS.a.push(["areviews", "Reviews"]);
  }
}

async function rvPost(payload) {
  const res = await fetch(REVIEW_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return await res.json();
}

async function loadReviews(scope) {
  if (rvBusy) return;
  rvBusy = true;
  try {
    const data = await rvPost({ action: "list_reviews", scope, user_id: rvUid() });
    if (data && data.ok) {
      rvList = Array.isArray(data.reviews) ? data.reviews : [];
      rvSummary = data.summary || rvSummary;
      rvError = "";
    } else {
      rvError = (data && data.error) || "Could not load reviews";
    }
  } catch (err) {
    rvError = "Network/Server error loading reviews";
  }
  rvBusy = false;
  if (typeof draw === "function") draw();
}

function setReviewRating(n) {
  const ta = document.getElementById("rvComment");
  if (ta) rvDraft = ta.value;
  rvRating = n;
  if (typeof draw === "function") draw();
}

async function submitReview(event) {
  if (event) event.preventDefault();
  const ta = document.getElementById("rvComment");
  const comment = ta ? ta.value.trim() : rvDraft.trim();
  const uid = rvUid();
  if (!uid) return;
  if (rvRating < 1) {
    rvError = "Please choose a star rating first.";
    rvDraft = comment;
    if (typeof draw === "function") draw();
    return;
  }
  try {
    const data = await rvPost({
      action: "submit_review",
      user_id: uid,
      user_name: rvUname(),
      rating: rvRating,
      comment
    });
    if (data && data.ok) {
      rvRating = 0;
      rvDraft = "";
      rvError = "";
      if (typeof toast === "function") toast("Thank you for your review!");
      rvLoadedKey = "";
      await loadReviews("mine");
    } else {
      rvError = (data && data.error) || "Could not save review";
      rvDraft = comment;
      if (typeof draw === "function") draw();
    }
  } catch (err) {
    rvError = "Network/Server error saving review";
    rvDraft = comment;
    if (typeof draw === "function") draw();
  }
}

function refreshAdminReviews() {
  rvLoadedKey = "";
  loadReviews("all");
}

function rvSummaryHtml() {
  const total = Number(rvSummary.count) || 0;
  const rows = [5, 4, 3, 2, 1]
    .map((n) => {
      const c = Number((rvSummary.dist || {})[n]) || 0;
      const pct = total > 0 ? Math.round((c / total) * 100) : 0;
      return `<div style="display:flex;align-items:center;gap:8px;font-size:13px;">
        <span style="width:34px;">${n} ★</span>
        <div class="bar" style="flex:1;margin:6px 0;"><i style="width:${pct}%"></i></div>
        <span style="width:30px;text-align:right;">${c}</span>
      </div>`;
    })
    .join("");
  return `<div class="stat">${total > 0 ? Number(rvSummary.avg).toFixed(1) : "–"} <span style="font-size:18px;">${rvStars(Math.round(rvSummary.avg || 0))}</span></div>
    <div class="mut" style="margin-bottom:8px;">${total} review${total === 1 ? "" : "s"}</div>
    ${rows}`;
}

function rvErrorHtml() {
  return rvError
    ? `<div style="padding:8px 12px;border-radius:6px;background:#fce8e6;color:#a50e0e;margin-bottom:10px;">${rvEsc(rvError)}</div>`
    : "";
}

function renderReviewView() {
  const uid = rvUid();
  if (!uid) {
    return `<div class="card"><h1>Passenger session not found</h1><p class="mut">Please sign in again.</p></div>`;
  }
  const key = "p|" + uid;
  if (rvLoadedKey !== key) {
    rvLoadedKey = key;
    loadReviews("mine");
  }

  const stars = [1, 2, 3, 4, 5]
    .map(
      (n) => `<button type="button" onclick="setReviewRating(${n})" aria-label="${n} star"
        style="border:0;background:none;cursor:pointer;font-size:34px;line-height:1;padding:0 2px;color:${n <= rvRating ? "#f59e0b" : "#cbd5e1"};">★</button>`
    )
    .join("");

  const mine =
    rvList.length === 0
      ? `<p class="mut">You have not reviewed yet.</p>`
      : rvList
          .map(
            (r) => `<div style="padding:10px 12px;border-radius:8px;margin-bottom:8px;background:#f1f3f4;">
              <div>${rvStars(r.rating)} <span class="mut" style="margin-left:6px;font-size:12px;">${rvEsc(r.created_at)}</span></div>
              ${r.comment ? `<div style="margin-top:4px;">${rvEsc(r.comment)}</div>` : ""}
            </div>`
          )
          .join("");

  return `
    <h1>Rate our Service</h1>
    <p class="mut">Tell us about your experience with the MU BUS service and website.</p>
    ${rvErrorHtml()}
    <div class="two">
      <div class="card">
        <h3 style="margin-top:0;">Your rating</h3>
        <form onsubmit="submitReview(event)">
          <div style="margin:6px 0 10px;">${stars}</div>
          <label>Comment (optional)</label>
          <textarea id="rvComment" rows="4" maxlength="500" placeholder="Write your feedback here..." oninput="rvDraft=this.value">${rvEsc(rvDraft)}</textarea>
          <div class="acts"><button type="submit" class="btn">Submit review</button></div>
        </form>
      </div>
      <div class="card">
        <h3 style="margin-top:0;">Overall rating</h3>
        ${rvSummaryHtml()}
        <h3>My reviews</h3>
        <div style="max-height:260px;overflow-y:auto;">${mine}</div>
      </div>
    </div>`;
}

function renderAdminReviewsView() {
  if (typeof isRoleAuthenticated === "function" && !isRoleAuthenticated("a")) {
    return `<div class="card"><h1>Admin Office login required</h1><p class="mut">Sign in via Admin Office portal first to see reviews.</p><button type="button" class="btn lav" onclick="openPortalLogin('a','areviews')">Admin Log in</button></div>`;
  }
  const key = "a|all";
  if (rvLoadedKey !== key) {
    rvLoadedKey = key;
    loadReviews("all");
  }

  const rows =
    rvList.length === 0
      ? `<tr><td colspan="4" class="mut">No reviews yet.</td></tr>`
      : rvList
          .map(
            (r) => `<tr>
              <td style="white-space:nowrap;">${rvEsc(r.created_at)}</td>
              <td><b>${rvEsc(r.user_name)}</b><div class="mut" style="font-size:12px;">${rvEsc(r.user_id)}</div></td>
              <td style="white-space:nowrap;">${rvStars(r.rating)}</td>
              <td>${rvEsc(r.comment || "—")}</td>
            </tr>`
          )
          .join("");

  return `
    <h1>Passenger Reviews</h1>
    <p class="mut">Ratings and comments from passengers.</p>
    ${rvErrorHtml()}
    <div class="two" style="margin:14px 0;">
      <div class="card">${rvSummaryHtml()}</div>
      <div class="card">
        <h3 style="margin-top:0;">Actions</h3>
        <p class="mut">Latest reviews are shown first.</p>
        <div class="acts"><button type="button" class="btn mint" onclick="refreshAdminReviews()">Refresh</button></div>
      </div>
    </div>
    <div class="card" style="overflow-x:auto;">
      <table>
        <tr><th>Date</th><th>Passenger</th><th>Rating</th><th>Comment</th></tr>
        ${rows}
      </table>
    </div>`;
}

// register the new pages in the app
if (typeof V !== "undefined" && V) {
  V.review = renderReviewView;
  V.areviews = renderAdminReviewsView;
}

ensureReviewTabs();
window.addEventListener("DOMContentLoaded", () => {
  ensureReviewTabs();
  if (typeof draw === "function") draw();
});