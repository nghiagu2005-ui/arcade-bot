// Canvas drawing for every actor: the guardian drone, the glitch shards,
// bolts, particles and the starfield. All art is drawn from code, no images.
const Sprites = (() => {
  function poly(ctx, x, y, radius, sides, rot) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rot + (i / sides) * Math.PI * 2;
      const px = x + Math.cos(a) * radius;
      const py = y + Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drone(ctx, x, y, tilt, thrust) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    if (thrust > 0) {
      ctx.fillStyle = "rgba(255,170,60,0.85)";
      ctx.beginPath();
      ctx.moveTo(-6, 12);
      ctx.lineTo(0, 12 + 10 + thrust * 8);
      ctx.lineTo(6, 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#27e0c8";
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(13, 10);
    ctx.lineTo(5, 6);
    ctx.lineTo(-5, 6);
    ctx.lineTo(-13, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#bffbff";
    ctx.beginPath();
    ctx.arc(0, -4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const SHARD_COLORS = ["#ff4d6d", "#ff9f1c", "#c77dff", "#4dc9ff"];
  function shard(ctx, s) {
    const color = SHARD_COLORS[s.kind % SHARD_COLORS.length];
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    poly(ctx, 0, 0, s.r, s.sides, 0);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function bolt(ctx, b) {
    ctx.fillStyle = "#ffe95e";
    ctx.shadowColor = "#ffe95e";
    ctx.shadowBlur = 8;
    ctx.fillRect(b.x - 2, b.y - 9, 4, 14);
    ctx.shadowBlur = 0;
  }

  function stars(ctx, field, w, h, t) {
    ctx.fillStyle = "#ffffff";
    for (const st of field) {
      const y = (st.y + t * st.speed) % h;
      ctx.globalAlpha = st.alpha;
      ctx.fillRect(st.x, y, st.size, st.size);
    }
    ctx.globalAlpha = 1;
  }

  return { drone, shard, bolt, stars, poly };
})();
