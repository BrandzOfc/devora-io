const socket = io();
const home = document.getElementById("home"), game = document.getElementById("game");
const canvas = document.getElementById("arena"), ctx = canvas.getContext("2d");
let me = null, state = {players:[], foods:[]}, angle = 0, moving = false;
function resize(){canvas.width=innerWidth*devicePixelRatio;canvas.height=innerHeight*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)}
addEventListener("resize",resize); resize();
document.getElementById("play").onclick=()=>{
  socket.emit("join",document.getElementById("playerName").value);
  home.classList.add("hidden");game.classList.remove("hidden");
};
document.getElementById("exit").onclick=()=>{game.classList.add("hidden");home.classList.remove("hidden")};
socket.on("connect",()=>{me=socket.id});
socket.on("state",s=>{state=s;const p=s.players.find(x=>x.id===me);if(p)document.getElementById("score").textContent="Tamanho: "+Math.floor(p.size);
  document.getElementById("rank").textContent="Jogadores: "+s.players.length;});
let pointer={x:innerWidth/2,y:innerHeight/2};
canvas.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){angle=Math.atan2(e.clientY-innerHeight/2,e.clientX-innerWidth/2);moving=true}});
const stick=document.getElementById("stick"),knob=document.getElementById("knob");
function stickMove(e){const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy;
 const d=Math.min(35,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);knob.style.left=(31+Math.cos(a)*d)+"px";knob.style.top=(31+Math.sin(a)*d)+"px";angle=a;moving=true}
stick.addEventListener("pointerdown",e=>{stick.setPointerCapture(e.pointerId);stickMove(e)});
stick.addEventListener("pointermove",e=>{if(e.buttons)stickMove(e)});
stick.addEventListener("pointerup",()=>{knob.style.left="31px";knob.style.top="31px";moving=false});
addEventListener("keydown",e=>{const map={ArrowUp:-Math.PI/2,w:-Math.PI/2,ArrowDown:Math.PI/2,s:Math.PI/2,ArrowLeft:Math.PI,a:Math.PI,ArrowRight:0,d:0};if(map[e.key]!==undefined){angle=map[e.key];moving=true}});
function draw(){
 requestAnimationFrame(draw);ctx.clearRect(0,0,innerWidth,innerHeight);
 const p=state.players.find(x=>x.id===me);if(!p)return;
 const camX=p.x-innerWidth/2,camY=p.y-innerHeight/2;
 ctx.save();ctx.translate(-camX,-camY);
 for(const f of state.foods){ctx.beginPath();ctx.fillStyle=f.color;ctx.arc(f.x,f.y,5,0,Math.PI*2);ctx.fill()}
 for(const q of state.players){ctx.beginPath();ctx.fillStyle=q.color;ctx.arc(q.x,q.y,q.size,0,Math.PI*2);ctx.fill();ctx.lineWidth=3;ctx.strokeStyle="#ffffff55";ctx.stroke();ctx.fillStyle="white";ctx.textAlign="center";ctx.font="bold 12px Arial";ctx.fillText(q.name,q.x,q.y-q.size-8)}
 ctx.restore();
 if(moving)socket.emit("move",{angle});
}
draw();