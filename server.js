const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.use(express.static("public"));

const players = new Map();
const foods = [];
const WORLD = 2600;
const FOOD_COUNT = 350;

function randomFood() {
  return { id: Math.random().toString(36).slice(2), x: Math.random()*WORLD, y: Math.random()*WORLD,
    color: ["#7cff6b", "#35d6ff", "#ffcf4a", "#ff6bcb"][Math.floor(Math.random()*4)] };
}
while (foods.length < FOOD_COUNT) foods.push(randomFood());

io.on("connection", socket => {
  const player = { id: socket.id, name: "Jogador", x: Math.random()*WORLD, y: Math.random()*WORLD,
    angle: 0, size: 18, color: `hsl(${Math.floor(Math.random()*360)} 85% 60%)` };
  players.set(socket.id, player);

  socket.on("join", name => {
    player.name = String(name || "Jogador").slice(0, 16);
  });
  socket.on("move", data => {
    if (!data || !Number.isFinite(data.angle)) return;
    player.angle = data.angle;
    const speed = Math.max(1.4, 4.2 - player.size / 65);
    player.x = Math.max(0, Math.min(WORLD, player.x + Math.cos(player.angle)*speed));
    player.y = Math.max(0, Math.min(WORLD, player.y + Math.sin(player.angle)*speed));
    for (let i = foods.length - 1; i >= 0; i--) {
      const f = foods[i];
      if (Math.hypot(player.x-f.x, player.y-f.y) < player.size + 7) {
        player.size += 1.15;
        foods.splice(i, 1);
        foods.push(randomFood());
      }
    }
    for (const other of players.values()) {
      if (other.id !== player.id && player.size > other.size * 1.12 &&
          Math.hypot(player.x-other.x, player.y-other.y) < player.size * 0.7) {
        player.size += other.size * 0.35;
        other.x = Math.random()*WORLD; other.y = Math.random()*WORLD; other.size = 18;
      }
    }
  });
  socket.on("disconnect", () => players.delete(socket.id));
});

setInterval(() => {
  io.emit("state", { players: [...players.values()], foods });
}, 50);

server.listen(PORT, "0.0.0.0", () => console.log(`DEVORA.IO rodando na porta ${PORT}`));