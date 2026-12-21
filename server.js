const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.use(express.static("public"));

const WORLD = 2600;
const players = new Map();
const foods = [];
const ejectedMass = [];
const FOOD_COUNT = 350;
const EJECT_COST = 12;
const EJECT_COOLDOWN = 180;

function randomFood() {
  return {
    id: Math.random().toString(36).slice(2),
    x: Math.random() * WORLD,
    y: Math.random() * WORLD,
    color: ["#7cff6b", "#35d6ff", "#ffcf4a", "#ff6bcb"][Math.floor(Math.random() * 4)]
  };
}

while (foods.length < FOOD_COUNT) foods.push(randomFood());

io.on("connection", socket => {
  const player = {
    id: socket.id,
    name: "Jogador",
    x: Math.random() * WORLD,
    y: Math.random() * WORLD,
    angle: 0,
    size: 18,
    color: `hsl(${Math.floor(Math.random() * 360)} 85% 60%)`,
    lastEjectAt: 0
  };
  players.set(socket.id, player);

  socket.on("join", name => {
    player.name = String(name || "Jogador").slice(0, 16);
  });

  socket.on("move", data => {
    if (!data || !Number.isFinite(data.angle)) return;
    player.angle = data.angle;
    const speed = Math.max(1.4, 4.2 - player.size / 65);
    player.x = Math.max(0, Math.min(WORLD, player.x + Math.cos(player.angle) * speed));
    player.y = Math.max(0, Math.min(WORLD, player.y + Math.sin(player.angle) * speed));

    for (let i = foods.length - 1; i >= 0; i--) {
      const f = foods[i];
      if (Math.hypot(player.x - f.x, player.y - f.y) < player.size + 7) {
        player.size += 1.15;
        foods.splice(i, 1);
        foods.push(randomFood());
      }
    }

    for (let i = ejectedMass.length - 1; i >= 0; i--) {
      const mass = ejectedMass[i];
      // O jogador que lançou não consegue recolher a própria massa imediatamente.
      if (mass.ownerId !== player.id || Date.now() - mass.createdAt > 1000) {
        if (Math.hypot(player.x - mass.x, player.y - mass.y) < player.size + 8) {
          player.size += 2.5;
          ejectedMass.splice(i, 1);
        }
      }
    }

    for (const other of players.values()) {
      if (other.id !== player.id && player.size > other.size * 1.12 &&
          Math.hypot(player.x - other.x, player.y - other.y) < player.size * 0.7) {
        player.size += other.size * 0.35;
        other.x = Math.random() * WORLD;
        other.y = Math.random() * WORLD;
        other.size = 18;
      }
    }
  });

  socket.on("eject", () => {
    const now = Date.now();
    if (now - player.lastEjectAt < EJECT_COOLDOWN) return;
    if (player.size < 30) return;

    player.lastEjectAt = now;
    player.size -= EJECT_COST;

    const angle = player.angle;
    const distance = player.size + 14;
    ejectedMass.push({
      id: Math.random().toString(36).slice(2),
      x: Math.max(8, Math.min(WORLD - 8, player.x + Math.cos(angle) * distance)),
      y: Math.max(8, Math.min(WORLD - 8, player.y + Math.sin(angle) * distance)),
      vx: Math.cos(angle) * 5,
      vy: Math.sin(angle) * 5,
      ownerId: player.id,
      createdAt: now
    });
  });

  socket.on("disconnect", () => players.delete(socket.id));
});

// Dá movimento às massas lançadas e remove as antigas.
setInterval(() => {
  const now = Date.now();
  for (let i = ejectedMass.length - 1; i >= 0; i--) {
    const mass = ejectedMass[i];
    mass.x += mass.vx;
    mass.y += mass.vy;
    mass.vx *= 0.94;
    mass.vy *= 0.94;
    if (mass.x < 8 || mass.x > WORLD - 8) mass.vx *= -0.5;
    if (mass.y < 8 || mass.y > WORLD - 8) mass.vy *= -0.5;
    mass.x = Math.max(8, Math.min(WORLD - 8, mass.x));
    mass.y = Math.max(8, Math.min(WORLD - 8, mass.y));
    if (now - mass.createdAt > 20000) ejectedMass.splice(i, 1);
  }

  io.emit("state", { players: [...players.values()], foods, ejectedMass, world: WORLD });
}, 50);

server.listen(PORT, "0.0.0.0", () => console.log(`DEVORA.IO rodando na porta ${PORT}`));