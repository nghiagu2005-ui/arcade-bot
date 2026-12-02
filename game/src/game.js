// NEON SWARM game state: waves of glitch shards fall on the grid and the
// guardian drone shoots them down. Kills pay points, near misses pay a
// graze bonus, and every wave falls faster than the one before.
const W = 960;
const H = 540;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Game {
  constructor(seed) {
    this.rng = mulberry32(seed || 7);
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      this.stars.push({ x: this.rng() * W, y: this.rng() * H, size: this.rng() < 0.2 ? 2 : 1, speed: 12 + this.rng() * 30, alpha: 0.25 + this.rng() * 0.6 });
    }
    this.reset();
  }

  reset() {
    this.mode = "title"; // title | play | over
    this.score = 0;
    this.best = this.best || 0;
    this.lives = 3;
    this.wave = 0;
    this.player = { x: W / 2, y: H - 56, vx: 0, cooldown: 0, invuln: 0 };
    this.shards = [];
    this.bolts = [];
    this.particles = [];
    this.banner = 0;
    this.time = 0;
    this.shake = 0;
  }

  start() {
    this.reset();
    this.mode = "play";
    this.nextWave();
  }

  nextWave() {
    this.wave += 1;
    this.banner = 2.2;
    Sound.wave();
    const n = 5 + this.wave * 2;
    const speed = 34 + this.wave * 7;
    for (let i = 0; i < n; i++) {
      const col = i % 8;
      const row = Math.floor(i / 8);
      const diver = this.wave >= 3 && i % 5 === 4;
      this.shards.push({
        x: 90 + col * 110 + this.rng() * 30,
        y: -40 - row * 64 - this.rng() * 20,
        vx: diver ? (this.rng() < 0.5 ? -1 : 1) * (22 + this.rng() * 20) : 0,
        vy: speed + this.rng() * 16,
        r: 13 + this.rng() * 9,
        sides: 3 + Math.floor(this.rng() * 4),
        kind: Math.floor(this.rng() * 4),
        rot: this.rng() * Math.PI,
        spin: (this.rng() - 0.5) * 2.4,
        hp: this.wave >= 4 && i % 7 === 3 ? 2 : 1,
        grazed: false,
        diver,
      });
    }
  }

  fire() {
    const p = this.player;
    if (p.cooldown > 0 || this.mode !== "play") return;
    p.cooldown = 0.16;
    this.bolts.push({ x: p.x, y: p.y - 18, vy: -560 });
    Sound.shoot();
  }

  burst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const v = 40 + this.rng() * 150;
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + this.rng() * 0.4, color });
    }
  }

  update(dt, input) {
    this.time += dt;
    if (this.mode !== "play") return;
    const p = this.player;
    if (this.banner > 0) this.banner -= dt;
    if (this.shake > 0) this.shake -= dt * 26;
    if (p.cooldown > 0) p.cooldown -= dt;
    if (p.invuln > 0) p.invuln -= dt;

    let move = 0;
    if (input.left) move -= 1;
    if (input.right) move += 1;
    if (input.mouseX !== null && input.mouseX !== undefined) {
      const dx = input.mouseX - p.x;
      p.x += dx * Math.min(1, dt * 14);
      p.vx = dx * 4;
    } else {
      p.vx = move * 340;
      p.x += p.vx * dt;
    }
    p.x = Math.max(24, Math.min(W - 24, p.x));
    if (input.fire) this.fire();

    for (const b of this.bolts) b.y += b.vy * dt;
    this.bolts = this.bolts.filter((b) => b.y > -20);

    let alive = 0;
    for (const s of this.shards) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rot += s.spin * dt;
      if (s.x < 20 || s.x > W - 20) s.vx *= -1;
      if (s.y < H + 30) alive += 1;
      // Graze: a shard slips past the drone's wing line, close but untouched.
      if (!s.grazed && Math.abs(s.y - p.y) < 10 && Math.abs(s.x - p.x) > 20 && Math.abs(s.x - p.x) < 52) {
        s.grazed = true;
        this.score += 25;
        Sound.graze();
        this.burst(s.x, s.y, "#ffe95e", 4);
      }
      if (p.invuln <= 0 && Math.abs(s.x - p.x) < s.r + 12 && Math.abs(s.y - p.y) < s.r + 12) {
        s.y = H + 100;
        this.loseLife();
      }
    }
    this.shards = this.shards.filter((s) => s.y < H + 40);

    for (const b of this.bolts) {
      for (const s of this.shards) {
        if (Math.abs(b.x - s.x) < s.r + 3 && Math.abs(b.y - s.y) < s.r + 6) {
          b.y = -100;
          s.hp -= 1;
          if (s.hp <= 0) {
            const sx = s.x;
            const sy = s.y;
            s.y = H + 100;
            this.score += s.diver ? 150 : 100;
            this.burst(sx, sy, "#ffffff", 10);
            Sound.boom();
          }
          break;
        }
      }
    }
    this.shards = this.shards.filter((s) => s.y < H + 40);
    for (const pt of this.particles) {
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    if (alive === 0 && this.mode === "play") {
      this.score += 100 + this.wave * 25;
      this.nextWave();
    }
  }

  loseLife() {
    this.lives -= 1;
    this.shake = 9;
    Sound.hurt();
    this.burst(this.player.x, this.player.y, "#ff4d6d", 16);
    if (this.lives <= 0) {
      this.mode = "over";
      this.best = Math.max(this.best, this.score);
      Sound.over();
    } else {
      this.player.invuln = 2;
    }
  }

  draw(ctx) {
    ctx.fillStyle = "#070b18";
    ctx.fillRect(0, 0, W, H);
    Sprites.stars(ctx, this.stars, W, H, this.time);
    ctx.strokeStyle = "rgba(39,224,200,0.07)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 120; y <= H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    const ox = this.shake > 0 ? (this.rng() - 0.5) * this.shake : 0;
    ctx.save();
    ctx.translate(ox, 0);
    for (const s of this.shards) Sprites.shard(ctx, s);
    for (const b of this.bolts) Sprites.bolt(ctx, b);
    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
    if (this.mode !== "over") {
      const blink = this.player.invuln > 0 && Math.floor(this.time * 12) % 2 === 0;
      if (!blink) Sprites.drone(ctx, this.player.x, this.player.y, Math.max(-0.3, Math.min(0.3, this.player.vx / 900)), 1);
    }
    ctx.restore();
    this.drawHud(ctx);
    if (this.mode === "title") this.drawTitle(ctx);
    if (this.mode === "over") this.drawOver(ctx);
    if (this.mode === "play" && this.banner > 0) {
      ctx.fillStyle = "rgba(255,233,94,0.95)";
      ctx.font = "bold 44px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("WAVE " + this.wave, W / 2, H / 2 - 30);
    }
  }

  drawHud(ctx) {
    ctx.fillStyle = "rgba(5,8,18,0.85)";
    ctx.fillRect(0, 0, W, 46);
    ctx.fillStyle = "#e8f6ff";
    ctx.font = "bold 22px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("SCORE " + this.score, 18, 31);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe95e";
    ctx.fillText("WAVE " + Math.max(1, this.wave), W / 2, 31);
    ctx.textAlign = "right";
    ctx.fillStyle = "#ff4d6d";
    let hearts = "";
    for (let i = 0; i < this.lives; i++) hearts += "♥ ";
    ctx.fillText(hearts.trim(), W - 18, 31);
    ctx.fillStyle = "#5f7396";
    ctx.font = "14px 'Segoe UI', sans-serif";
    ctx.fillText("LIVES", W - 24 - this.lives * 24, 31);
  }

  drawTitle(ctx) {
    ctx.fillStyle = "rgba(4,6,14,0.55)";
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#27e0c8";
    ctx.font = "bold 72px 'Segoe UI', sans-serif";
    ctx.fillText("NEON SWARM", W / 2, 190);
    ctx.fillStyle = "#e8f6ff";
    ctx.font = "24px 'Segoe UI', sans-serif";
    ctx.fillText("Shardfall defense: shoot the glitch shards, graze them for bonus,", W / 2, 250);
    ctx.fillText("and keep the grid alive wave after wave.", W / 2, 282);
    ctx.fillStyle = "#ffe95e";
    ctx.font = "bold 26px 'Segoe UI', sans-serif";
    ctx.fillText("CLICK OR PRESS ENTER TO PLAY", W / 2, 360);
  }

  drawOver(ctx) {
    ctx.fillStyle = "rgba(4,6,14,0.72)";
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ff4d6d";
    ctx.font = "bold 64px 'Segoe UI', sans-serif";
    ctx.fillText("GAME OVER", W / 2, 200);
    ctx.fillStyle = "#e8f6ff";
    ctx.font = "30px 'Segoe UI', sans-serif";
    ctx.fillText("FINAL SCORE  " + this.score, W / 2, 268);
    ctx.fillStyle = "#ffe95e";
    ctx.font = "22px 'Segoe UI', sans-serif";
    ctx.fillText("BEST  " + this.best + "   ·   WAVES SURVIVED  " + this.wave, W / 2, 308);
    ctx.fillStyle = "#27e0c8";
    ctx.font = "bold 24px 'Segoe UI', sans-serif";
    ctx.fillText("CLICK OR PRESS ENTER TO PLAY AGAIN", W / 2, 380);
  }
}
