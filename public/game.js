const socket = io();
const home = document.getElementById("home");
const game = document.getElementById("game");
const canvas = document.getElementById("arena");
const ctx = canvas.getContext("2d");
let me = null;
let state = { players: [], foods: [], ejectedMass: [] };
let angle = 0;
let moving = false;
let worldSize = 2600;

function resize() {
  canvas.width = innerWidth * devicePixelRatio;
  canvas.height = innerHeight * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}
addEventListener("resize", resize);
resize();

document.getElementById("play").onclick = () => {
  socket.emit("join", document.getElementById("playerName").value);
  home.classList.add("hidden");
  game.classList.remove("hidden");
};
document.getElementById("exit").onclick = () => {
  game.classList.add("hidden");
  home.classList.remove("hidden");
};
socket.on("connect", () => { me = socket.id; });
socket.on("state", s => {
  state = s;
  if (s.world) worldSize = s.world;
  const p = s.players.find(x => x.id === me);
  if (p) document.getElementById("score").textContent = "Tamanho: " + Math.floor(p.size);
  document.getElementById("rank").textContent = "Jogadores: " + s.players.length;
});

canvas.addEventListener("pointermove", e => {
  if (e.pointerType === "mouse") {
    angle = Math.atan2(e.clientY - innerHeight / 2, e.clientX - innerWidth / 2);
    moving = true;
  }
});

const stick = document.getElementById("stick");
const knob = document.getElementById("knob");
function stickMove(e) {
  const r = stick.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width / 2);
  const dy = e.clientY - (r.top + r.height / 2);
  const d = Math.min(35, Math.hypot(dx, dy));
  const a = Math.atan2(dy, dx);
  knob.style.left = (31 + Math.cos(a) * d) + "px";
  knob.style.top = (31 + Math.sin(a) * d) + "px";
  angle = a;
  moving = true;
}
stick.addEventListener("pointerdown", e => { stick.setPointerCapture(e.pointerId); stickMove(e); });
stick.addEventListener("pointermove", e => { if (e.buttons) stickMove(e); });
stick.addEventListener("pointerup", () => {
  knob.style.left = "31px";
  knob.style.top = "31px";
  moving = false;
});

// O botão da tela funciona no celular e também pode ser clicado no computador.
const ejectButton = document.getElementById("eject");
function ejectMass() { socket.emit("eject"); }
ejectButton.addEventListener("pointerdown", e => {
  e.preventDefault();
  ejectMass();
});

// W é o comando clássico do Agar.io para cuspir massa.
addEventListener("keydown", e => {
  if (e.repeat) return;
  if (e.key.toLowerCase() === "w") {
    if (!home.classList.contains("hidden")) return;
    ejectMass();
    return;
  }
  const map = {
    ArrowUp: -Math.PI / 2,
    ArrowDown: Math.PI / 2,
    ArrowLeft: Math.PI,
    ArrowRight: 0
  };
  if (map[e.key] !== undefined) {
    angle = map[e.key];
    moving = true;
  }
});

function draw() {
  requestAnimationFrame(draw);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  const p = state.players.find(x => x.id === me);
  if (!p) return;

  const camX = p.x - innerWidth / 2;
  const camY = p.y - innerHeight / 2;
  ctx.save();
  ctx.translate(-camX, -camY);

  // Bolinhas normais do mapa.
  for (const f of state.foods) {
    ctx.beginPath();
    ctx.fillStyle = f.color;
    ctx.arc(f.x, f.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Massa cuspida pelos jogadores.
  for (const mass of (state.ejectedMass || [])) {
    ctx.beginPath();
    ctx.fillStyle = "#b8ff78";
    ctx.arc(mass.x, mass.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#efffdc";
    ctx.stroke();
  }

  for (const q of state.players) {
    ctx.beginPath();
    ctx.fillStyle = q.color;
    ctx.arc(q.x, q.y, q.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffffff55";
    ctx.stroke();
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.font = "bold 12px Arial";
    ctx.fillText(q.name, q.x, q.y - q.size - 8);
  }
  ctx.restore();

  if (moving) socket.emit("move", { angle });
}
draw();