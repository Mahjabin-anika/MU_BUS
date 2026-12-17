// Small mini-games for passengers (no database needed)
let gmTab = "ttt";

// ---- Tic-Tac-Toe (you = X, computer = O) ----
let gmBoard = Array(9).fill("");
let gmOver = false;
let gmMsg = "Your turn! You are X.";
let gmScore = { win: 0, lose: 0, draw: 0 };
const GM_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

function gmWinner(b) {
  for (const [a, c, d] of GM_LINES) {
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  }
  return b.every((x) => x) ? "draw" : "";
}

function gmFindMove(b, mark) {
  for (const [a, c, d] of GM_LINES) {
    const cells = [a, c, d];
    const vals = cells.map((i) => b[i]);
    if (vals.filter((v) => v === mark).length === 2 && vals.includes("")) {
      return cells[vals.indexOf("")];
    }
  }
  return -1;
}

function gmComputerMove() {
  let m = gmFindMove(gmBoard, "O");
  if (m < 0) m = gmFindMove(gmBoard, "X");
  if (m < 0 && gmBoard[4] === "") m = 4;
  if (m < 0) {
    const corners = [0, 2, 6, 8].filter((i) => gmBoard[i] === "");
    if (corners.length) m = corners[Math.floor(Math.random() * corners.length)];
  }
  if (m < 0) {
    const free = gmBoard.map((v, i) => (v === "" ? i : -1)).filter((i) => i >= 0);
    m = free[Math.floor(Math.random() * free.length)];
  }
  return m;
}

function gmFinish(res) {
  gmOver = true;
  if (res === "X") { gmScore.win++; gmMsg = "🎉 You won!"; }
  else if (res === "O") { gmScore.lose++; gmMsg = "😅 Computer won. Try again!"; }
  else { gmScore.draw++; gmMsg = "🤝 It's a draw."; }
}

function gmPlay(i) {
  if (gmOver || gmBoard[i] !== "") return;
  gmBoard[i] = "X";
  let res = gmWinner(gmBoard);
  if (res) { gmFinish(res); draw(); return; }
  const m = gmComputerMove();
  if (m >= 0) gmBoard[m] = "O";
  res = gmWinner(gmBoard);
  if (res) gmFinish(res);
  else gmMsg = "Your turn! You are X.";
  draw();
}

function gmResetTtt() {
  gmBoard = Array(9).fill("");
  gmOver = false;
  gmMsg = "Your turn! You are X.";
  draw();
}

// ---- Guess the Number (1-100) ----
let gmSecret = 1 + Math.floor(Math.random() * 100);
let gmTries = 0;
let gmHint = "I am thinking of a number from 1 to 100.";
let gmSolved = false;
let gmBest = 0;

function gmGuess(event) {
  if (event) event.preventDefault();
  const el = document.getElementById("gmGuessInput");
  if (!el || gmSolved) return;
  const n = parseInt(el.value, 10);
  if (isNaN(n) || n < 1 || n > 100) {
    gmHint = "Please enter a number between 1 and 100.";
    draw();
    return;
  }
  gmTries++;
  if (n === gmSecret) {
    gmSolved = true;
    if (gmBest === 0 || gmTries < gmBest) gmBest = gmTries;
    gmHint = `🎉 Correct! The number was ${gmSecret}. You needed ${gmTries} ${gmTries === 1 ? "try" : "tries"}.`;
  } else if (n < gmSecret) {
    gmHint = `${n} is too low. Try a bigger number.`;
  } else {
    gmHint = `${n} is too high. Try a smaller number.`;
  }
  draw();
  const next = document.getElementById("gmGuessInput");
  if (next && !gmSolved) next.focus();
}

function gmResetGuess() {
  gmSecret = 1 + Math.floor(Math.random() * 100);
  gmTries = 0;
  gmSolved = false;
  gmHint = "I am thinking of a number from 1 to 100.";
  draw();
}

function gmSwitch(tab) {
  gmTab = tab;
  draw();
}

function renderGameView() {
  const tabs = `
    <div class="acts" style="margin:10px 0 16px;">
      <button type="button" class="btn ${gmTab === "ttt" ? "" : "alt"}" onclick="gmSwitch('ttt')">Tic-Tac-Toe</button>
      <button type="button" class="btn ${gmTab === "guess" ? "" : "alt"}" onclick="gmSwitch('guess')">Guess the Number</button>
    </div>`;

  let body = "";
  if (gmTab === "ttt") {
    const cells = gmBoard
      .map(
        (v, i) => `<button type="button" onclick="gmPlay(${i})" ${v || gmOver ? "disabled" : ""}
          style="width:84px;height:84px;font:800 36px 'Trebuchet MS',sans-serif;border-radius:12px;border:2px solid #5eead4;background:#fbfaf7;cursor:${v || gmOver ? "default" : "pointer"};color:${v === "X" ? "#0f254a" : "#e11d48"};">${v}</button>`
      )
      .join("");
    body = `
      <div class="card" style="max-width:420px;margin:0 auto;text-align:center;">
        <h3 style="margin-top:0;">Tic-Tac-Toe vs Computer</h3>
        <p><b>${gmMsg}</b></p>
        <div style="display:grid;grid-template-columns:repeat(3,84px);gap:8px;justify-content:center;margin:14px 0;">${cells}</div>
        <p class="mut">Won: ${gmScore.win} · Lost: ${gmScore.lose} · Draw: ${gmScore.draw}</p>
        <div class="acts" style="justify-content:center;"><button type="button" class="btn mint" onclick="gmResetTtt()">New game</button></div>
      </div>`;
  } else {
    body = `
      <div class="card" style="max-width:420px;margin:0 auto;text-align:center;">
        <h3 style="margin-top:0;">Guess the Number</h3>
        <p><b>${gmHint}</b></p>
        ${
          gmSolved
            ? ""
            : `<form onsubmit="gmGuess(event)" style="display:flex;gap:8px;">
                 <input id="gmGuessInput" type="number" min="1" max="100" placeholder="1 - 100" autocomplete="off" style="flex:1;" />
                 <button type="submit" class="btn">Guess</button>
               </form>`
        }
        <p class="mut" style="margin-top:12px;">Tries: ${gmTries}${gmBest ? " · Best: " + gmBest : ""}</p>
        <div class="acts" style="justify-content:center;"><button type="button" class="btn mint" onclick="gmResetGuess()">New number</button></div>
      </div>`;
  }

  return `
    <h1>Mini Games</h1>
    <p class="mut">Waiting for your bus? Play a quick game!</p>
    ${tabs}
    ${body}`;
}

function ensureGameTab() {
  if (typeof TABS !== "undefined" && TABS && Array.isArray(TABS.p) && !TABS.p.some(([k]) => k === "game")) {
    TABS.p.push(["game", "Game"]);
  }
}

if (typeof V !== "undefined" && V) {
  V.game = renderGameView;
}

ensureGameTab();
window.addEventListener("DOMContentLoaded", () => {
  ensureGameTab();
  if (typeof draw === "function") draw();
});