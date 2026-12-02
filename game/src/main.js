// Boot, input and the frame loop. Also exposes the maker's screenshot
// presets: ?shot=action shows wave 2 mid-fight, ?shot=wave shows the
// wave 5 banner over a dense formation, ?shot=over shows the game-over
// screen — the same states a player reaches, framed for the screenshots.
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const game = new Game(7);
const input = { left: false, right: false, fire: false, mouseX: null };

function toGameX(clientX) {
  const r = canvas.getBoundingClientRect();
  return ((clientX - r.left) / r.width) * W;
}
canvas.addEventListener("mousemove", (e) => { input.mouseX = toGameX(e.clientX); });
canvas.addEventListener("mousedown", (e) => {
  Sound.unlock();
  if (game.mode !== "play") game.start();
  else input.fire = true;
});
window.addEventListener("mouseup", () => { input.fire = false; });
window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") input.left = true;
  if (e.key === "ArrowRight") input.right = true;
  if (e.key === " ") { input.fire = true; e.preventDefault(); }
  if (e.key === "Enter" && game.mode !== "play") { Sound.unlock(); game.start(); }
});
window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft") input.left = false;
  if (e.key === "ArrowRight") input.right = false;
  if (e.key === " ") input.fire = false;
});

function preset(kind) {
  game.start();
  if (kind === "action") {
    game.wave = 1; game.nextWave();
    game.score = 1450;
    game.player.x = 430;
    for (let i = 0; i < 95; i++) game.update(1 / 30, { left: i % 20 < 10, right: i % 20 >= 10, fire: i % 3 === 0, mouseX: null });
    game.banner = 0;
    game.score = 1550;
    game.bolts.push({ x: game.player.x, y: 330, vy: -560 }, { x: game.player.x, y: 400, vy: -560 });
  } else if (kind === "wave") {
    for (let i = 0; i < 4; i++) game.nextWave();
    game.score = 6200;
    game.lives = 2;
    for (let i = 0; i < 75; i++) game.update(1 / 30, { left: false, right: false, fire: i % 4 === 0, mouseX: null });
    game.banner = 2.2;
  } else if (kind === "over") {
    game.score = 12800;
    game.best = 12800;
    game.wave = 7;
    game.lives = 0;
    game.mode = "over";
  }
}

const shot = params.get("shot");
if (shot) {
  preset(shot);
  game.draw(ctx);
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.update(dt, input);
    game.draw(ctx);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
