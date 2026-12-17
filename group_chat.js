const GROUP_CHAT_API = "group_chat.php";

let activeChatGroupCode = "";
let groupChatListCache = [];
let groupChatMessagesCache = [];
let groupChatErrorMsg = "";
let groupChatPollTimer = null;

// gate = "enter group name" page that appears before the chat page
let gcGateDone = false;
let gcGateUser = "";
let gcListLoadedFor = "";

function gcEscapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function gcCurrentUserId() {
  if (typeof S !== "undefined" && S && S.user) {
    return String(S.user.id || S.user.studentId || S.user.email || S.user.name || "").trim();
  }
  return "";
}

function gcCurrentUserName() {
  if (typeof S !== "undefined" && S && S.user) {
    return String(S.user.name || S.user.id || "Passenger").trim();
  }
  return "Passenger";
}

function gcGroupTitle(g) {
  if (g && g.group_name && String(g.group_name).trim() !== "") return String(g.group_name).trim();
  const parts = String((g && g.route_info) || "").split("|").map((x) => x.trim()).filter(Boolean);
  if (parts.length >= 2) return parts[0] + " · " + parts[1];
  return parts[0] || (g && g.group_code) || "Group";
}

function ensureGroupChatTab() {
  if (typeof TABS !== "undefined" && TABS && Array.isArray(TABS.p)) {
    if (!TABS.p.some(([key]) => key === "chat")) {
      TABS.p.push(["chat", "Group Chat"]);
    }
  }
}

function gcRedrawKeepInput() {
  if (typeof draw !== "function") return;
  const el = document.getElementById("gcMessageInput");
  const had = !!el;
  const val = el ? el.value : "";
  const focused = el && document.activeElement === el;
  const pos = el ? el.selectionStart : 0;
  const box = document.getElementById("gcMessagesBox");
  const atBottom = !box || box.scrollHeight - box.scrollTop - box.clientHeight < 40;
  draw();
  const el2 = document.getElementById("gcMessageInput");
  if (had && el2) {
    el2.value = val;
    if (focused) {
      el2.focus();
      try { el2.setSelectionRange(pos, pos); } catch (e) {}
    }
  }
  const box2 = document.getElementById("gcMessagesBox");
  if (box2 && atBottom) box2.scrollTop = box2.scrollHeight;
}

async function gcPost(payload) {
  const res = await fetch(GROUP_CHAT_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return await res.json();
}

// Auto group after a seat booking (named after the route)
async function syncBookingGroupToServer(booking) {
  if (!booking) return;

  const ownerId = gcCurrentUserId();
  if (!ownerId) return;

  const groupCode = String(booking.token || ("GRP-" + Date.now())).trim();
  const friends = Array.isArray(booking.friends) ? booking.friends : [];
  const members = [ownerId, ...friends]
    .map((x) => String(x || "").trim())
    .filter((x, idx, arr) => x !== "" && arr.indexOf(x) === idx);

  const routeInfo = [booking.route, booking.time, booking.drop]
    .filter(Boolean)
    .join(" | ");

  try {
    await gcPost({
      action: "create_group",
      user_id: ownerId,
      group_code: groupCode,
      owner_id: ownerId,
      members,
      route_info: routeInfo
    });
    await loadGroupChatList(false);
  } catch (err) {
    console.error("Group sync failed:", err);
  }
}

async function loadGroupChatList(shouldDraw = true) {
  const uid = gcCurrentUserId();
  if (!uid) return;
  gcListLoadedFor = uid;

  try {
    const data = await gcPost({ action: "list_groups", user_id: uid });
    if (data && data.ok) {
      groupChatListCache = Array.isArray(data.groups) ? data.groups : [];
      groupChatErrorMsg = "";

      if (
        activeChatGroupCode &&
        !groupChatListCache.some((g) => g.group_code === activeChatGroupCode)
      ) {
        activeChatGroupCode = "";
      }

      if (gcGateDone && activeChatGroupCode) {
        await loadGroupChatMessages(activeChatGroupCode, false);
      } else {
        groupChatMessagesCache = [];
      }
    } else {
      groupChatErrorMsg = (data && data.error) || "Could not load groups";
    }
  } catch (err) {
    groupChatErrorMsg = "Network/Server error loading groups";
  }

  if (shouldDraw && typeof draw === "function") {
    draw();
  }
}

async function loadGroupChatMessages(groupCode, shouldDraw = true) {
  const uid = gcCurrentUserId();
  if (!uid || !groupCode) return;

  let changed = false;
  try {
    const data = await gcPost({
      action: "get_messages",
      user_id: uid,
      group_code: groupCode
    });

    if (data && data.ok) {
      const next = Array.isArray(data.messages) ? data.messages : [];
      const lastOld = groupChatMessagesCache.length ? groupChatMessagesCache[groupChatMessagesCache.length - 1].msg_id : null;
      const lastNew = next.length ? next[next.length - 1].msg_id : null;
      changed = next.length !== groupChatMessagesCache.length || lastOld !== lastNew || groupChatErrorMsg !== "";
      groupChatMessagesCache = next;
      groupChatErrorMsg = "";
    } else {
      groupChatErrorMsg = (data && data.error) || "Could not load messages";
      changed = true;
    }
  } catch (err) {
    groupChatErrorMsg = "Network/Server error loading messages";
    changed = true;
  }

  if (shouldDraw || changed) {
    gcRedrawKeepInput();
  }
}

// ----- Gate page actions -----
async function enterGroupByName(event) {
  if (event) event.preventDefault();
  const uid = gcCurrentUserId();
  const nameEl = document.getElementById("gcGateName");
  if (!uid || !nameEl) return;

  const name = nameEl.value.trim();
  if (!name) {
    groupChatErrorMsg = "Please enter a group name";
    if (typeof draw === "function") draw();
    return;
  }

  try {
    const data = await gcPost({
      action: "enter_group",
      user_id: uid,
      group_name: name
    });
    if (data && data.ok) {
      groupChatErrorMsg = "";
      activeChatGroupCode = data.group_code;
      gcGateDone = true;
      groupChatMessagesCache = [];
      await loadGroupChatList(true);
    } else {
      groupChatErrorMsg = (data && data.error) || "Could not open group";
      if (typeof draw === "function") draw();
    }
  } catch (err) {
    groupChatErrorMsg = "Network/Server error opening group";
    if (typeof draw === "function") draw();
  }
}

async function openExistingGroup(groupCode) {
  activeChatGroupCode = String(groupCode || "");
  gcGateDone = true;
  groupChatMessagesCache = [];
  groupChatErrorMsg = "";
  await loadGroupChatMessages(activeChatGroupCode, true);
}

function backToGroupGate() {
  gcGateDone = false;
  groupChatErrorMsg = "";
  if (typeof draw === "function") draw();
}

// ----- Chat page actions -----
async function selectGroupChat(groupCode) {
  activeChatGroupCode = String(groupCode || "");
  groupChatMessagesCache = [];
  await loadGroupChatMessages(activeChatGroupCode, true);
}

async function sendGroupChatMessage(event) {
  if (event) event.preventDefault();

  const input = document.getElementById("gcMessageInput");
  if (!input) return;

  const text = input.value.trim();
  const uid = gcCurrentUserId();
  const uname = gcCurrentUserName();

  if (!text || !uid || !activeChatGroupCode) return;

  try {
    const data = await gcPost({
      action: "send_message",
      user_id: uid,
      sender_name: uname,
      group_code: activeChatGroupCode,
      message_text: text
    });

    if (data && data.ok) {
      input.value = "";
      await loadGroupChatMessages(activeChatGroupCode, true);
    } else {
      groupChatErrorMsg = (data && data.error) || "Failed to send message";
      if (typeof draw === "function") draw();
    }
  } catch (err) {
    groupChatErrorMsg = "Network error sending message";
    if (typeof draw === "function") draw();
  }
}

function startGroupChatPolling() {
  if (groupChatPollTimer) {
    clearInterval(groupChatPollTimer);
  }
  groupChatPollTimer = setInterval(() => {
    if (typeof S !== "undefined" && S && S.tab === "chat" && gcGateDone && activeChatGroupCode) {
      loadGroupChatMessages(activeChatGroupCode, false);
    }
  }, 4000);
}

function renderGroupChatGate() {
  const errorBanner = groupChatErrorMsg
    ? `<div style="padding:8px 12px;border-radius:6px;background:#fce8e6;color:#a50e0e;margin-bottom:10px;">${gcEscapeHtml(groupChatErrorMsg)}</div>`
    : "";

  const existing =
    groupChatListCache.length === 0
      ? ""
      : `<div style="margin-top:20px;padding-top:14px;border-top:1.5px dashed #5eead4;">
           <div class="mut" style="margin-bottom:8px;">Or open one of your groups:</div>
           ${groupChatListCache
             .map(
               (g) => `<button type="button" class="btn alt" style="margin:0 8px 8px 0;" onclick="openExistingGroup('${gcEscapeHtml(g.group_code)}')">${gcEscapeHtml(gcGroupTitle(g))}</button>`
             )
             .join("")}
         </div>`;

  return `
    <div style="max-width:520px;margin:30px auto;">
      <div class="card">
        <h1 style="margin-bottom:6px;">Group Chat</h1>
        <p class="mut">Enter your group name to continue.</p>
        ${errorBanner}
        <form onsubmit="enterGroupByName(event)">
          <label>Group name</label>
          <input id="gcGateName" type="text" maxlength="50" placeholder="e.g. 3:10 PM Rikabi gang" autocomplete="off" />
          <div class="acts"><button type="submit" class="btn">Continue</button></div>
        </form>
        <p class="mut" style="margin-top:14px;font-size:12.5px;">This is the private chat of the friends you booked with. Only they can enter.</p>
        ${existing}
      </div>
    </div>
  `;
}

function renderGroupChatView() {
  ensureGroupChatTab();

  if (typeof isRoleAuthenticated === "function" && !isRoleAuthenticated("p")) {
    return `<div class="card"><h1>Passenger login required</h1><p class="mut">Please sign in as a passenger to access your group chat.</p></div>`;
  }

  const uid = gcCurrentUserId();
  if (!uid) {
    return `<div class="card"><h1>Passenger session not found</h1><p class="mut">Please sign in again.</p></div>`;
  }

  // new user => start from the gate
  if (gcGateUser !== uid) {
    gcGateUser = uid;
    gcGateDone = false;
    activeChatGroupCode = "";
    groupChatListCache = [];
    groupChatMessagesCache = [];
    groupChatErrorMsg = "";
    gcListLoadedFor = "";
  }

  // load my groups once per user
  if (gcListLoadedFor !== uid) {
    loadGroupChatList(true);
  }

  if (!gcGateDone || !activeChatGroupCode) {
    return renderGroupChatGate();
  }

  const groupButtonsHtml = groupChatListCache
    .map((g) => {
      const isActive = g.group_code === activeChatGroupCode;
      const membersTxt = Array.isArray(g.members) && g.members.length > 0 ? g.members.join(", ") : g.owner_id;
      return `
        <button
          type="button"
          class="btn ${isActive ? "" : "alt"}"
          style="display:block;width:100%;text-align:left;margin-bottom:8px;"
          onclick="selectGroupChat('${gcEscapeHtml(g.group_code)}')"
        >
          <div><b>${gcEscapeHtml(gcGroupTitle(g))}</b></div>
          <div style="font-size:11px;opacity:.85;">Members: ${gcEscapeHtml(membersTxt)}</div>
        </button>
      `;
    })
    .join("");

  const messagesHtml =
    groupChatMessagesCache.length === 0
      ? `<p class="mut">No messages yet. Say hello to your group!</p>`
      : groupChatMessagesCache
          .map((m) => {
            const isMine = String(m.sender_id || "") === uid;
            return `
              <div style="padding:8px 12px;border-radius:8px;margin-bottom:8px;background:${isMine ? "#e6f4ea" : "#f1f3f4"};">
                <div style="font-size:12px;font-weight:600;">
                  ${gcEscapeHtml(m.sender_name || m.sender_id)}
                  <span class="mut" style="font-weight:400;margin-left:6px;">${gcEscapeHtml(m.sent_at || "")}</span>
                </div>
                <div style="margin-top:4px;">${gcEscapeHtml(m.message_text)}</div>
              </div>
            `;
          })
          .join("");

  const errorBanner = groupChatErrorMsg
    ? `<div style="padding:8px 12px;border-radius:6px;background:#fce8e6;color:#a50e0e;margin-bottom:10px;">${gcEscapeHtml(groupChatErrorMsg)}</div>`
    : "";

  const activeGroup = groupChatListCache.find((g) => g.group_code === activeChatGroupCode) || { group_code: activeChatGroupCode };

  return `
    <h1>Group Chat</h1>
    <p class="mut">Private chat visible only to members of the group.</p>
    ${errorBanner}
    <div class="grid" style="grid-template-columns:280px 1fr;gap:16px;align-items:start;">
      <div class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
          <h3 style="margin:0;">My Groups</h3>
          <button type="button" class="btn mint" style="padding:6px 12px;font-size:12.5px;" onclick="backToGroupGate()">+ / Switch</button>
        </div>
        ${groupButtonsHtml}
      </div>
      <div class="card">
        <h3 style="margin-top:0;">Group: ${gcEscapeHtml(gcGroupTitle(activeGroup))}</h3>
        <div id="gcMessagesBox" style="max-height:340px;overflow-y:auto;padding-right:4px;margin-bottom:12px;">
          ${messagesHtml}
        </div>
        <form onsubmit="sendGroupChatMessage(event)" style="display:flex;gap:8px;">
          <input id="gcMessageInput" type="text" placeholder="Type a message..." style="flex:1;padding:8px 10px;" autocomplete="off" />
          <button type="submit" class="btn">Send</button>
        </form>
      </div>
    </div>
  `;
}

ensureGroupChatTab();
startGroupChatPolling();

window.addEventListener("DOMContentLoaded", () => {
  ensureGroupChatTab();
  if (typeof draw === "function") {
    draw();
  }
});