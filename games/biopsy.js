const art = Object.fromEntries(["duck", "butterfly", "bear", "skull", "creature"].map((n) => [n, sprite(n)]));
// Each cut is a path from deep inside to the opening. half is half its width.
const CUTS = [
  { name: "Rubber duck", img: "duck", pts: [[250, 290], [250, 235], [300, 215]], half: 31, size: 34, worth: 100 },
  { name: "Butterfly", img: "butterfly", pts: [[372, 330], [340, 292], [372, 252], [372, 208]], half: 27, size: 32, worth: 200 },
  { name: "Honey bear", img: "bear", pts: [[450, 230], [495, 252], [495, 318], [452, 340]], half: 26, size: 25, worth: 250 },
  { name: "Skull", img: "skull", pts: [[590, 225], [560, 270], [606, 308], [574, 350]], half: 24, size: 30, worth: 300 },
  { name: "Tiny creature", img: "creature", pts: [[664, 346], [722, 328], [676, 288], [724, 250], [694, 212]], half: 21, size: 30, worth: 400 },
];
const TRAY = { x: 560, y: 450, w: 250, h: 100 };
const near = ([ax, ay], [bx, by], x, y) => {
  const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
  return Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t);
};
const offPath = (cut, x, y) => Math.min(...cut.pts.slice(1).map((p, i) => near(cut.pts[i], p, x, y)));

let state;
game({
  id: "biopsy",
  start(g, pick) {
    if (pick.patient === pick.doctor) pick.patient = Object.keys(MEMBERS).find((m) => m !== pick.doctor);
    state = {
      ...pick, shocks: 0, zap: 0, time: 0, held: null, ready: true, say: "", hand: { x: 450, y: 190 },
      items: CUTS.map((cut) => ({ cut, x: cut.pts[0][0], y: cut.pts[0][1], free: false, done: false })),
    };
  },
  frame(g, dt, now) {
    const { ctx, w, h, pointer, keys } = g;
    const s = state;
    s.time += dt;
    s.zap = Math.max(0, s.zap - dt);
    // The table is 900 x 600, centred and scaled to fit.
    const k = Math.min(w / 900, h / 600);
    const ox = (w - 900 * k) / 2;
    const oy = (h - 600 * k) / 2;
    if (pointer.used) s.hand = { x: (pointer.x - ox) / k, y: (pointer.y - oy) / k };
    else {
      // Keyboard: arrows move the tweezers, Space holds.
      const v = 130 * dt;
      s.hand.x = clamp(s.hand.x + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * v, 0, 900);
      s.hand.y = clamp(s.hand.y + ((keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0)) * v, 0, 600);
    }
    const { x, y } = s.hand;
    const grab = pointer.down || keys.Space;

    if (!s.held && grab && s.ready && !s.zap) {
      s.held = s.items.find((i) => !i.done && Math.hypot(i.x - x, i.y - y) < 32) || null;
      if (s.held) s.grip = { x: s.held.x - x, y: s.held.y - y };
      s.ready = false;
    }
    if (s.held) {
      const i = s.held;
      const { cut } = i;
      const from = { x: i.x, y: i.y };
      const to = { x: x + s.grip.x, y: y + s.grip.y };
      // Step along the move so a fast flick cannot jump through a wall.
      const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 3) || 1;
      for (let n = 1; n <= steps && s.held; n++) {
        i.x = from.x + ((to.x - from.x) * n) / steps;
        i.y = from.y + ((to.y - from.y) * n) / steps;
        if (i.free) continue;
        const [ex, ey] = cut.pts.at(-1);
        if (Math.hypot(i.x - ex, i.y - ey) < cut.half * 0.7) {
          i.free = true;
          s.say = "Got it. To the tray!";
          g.beep(700, 0.08, "triangle");
        } else if (offPath(cut, i.x, i.y) > cut.half - 9) {
          s.shocks++;
          s.zap = 0.7;
          s.say = "";
          [i.x, i.y] = cut.pts[0];
          s.held = null;
          g.beep(140, 0.6, "sawtooth", 0.7);
        }
      }
    }
    if (!grab) {
      const i = s.held;
      if (i?.free && i.x > TRAY.x - 10 && i.x < TRAY.x + TRAY.w + 10 && i.y > TRAY.y - 30) {
        i.done = true;
        const pts = i.cut.worth + Math.max(0, 60 - Math.floor(s.time)) * 2;
        g.score += pts;
        s.say = `${i.cut.name} out. +${pts}`;
        g.beep(520, 0.25, "triangle", 1.8);
      } else if (i && !i.free) [i.x, i.y] = i.cut.pts[0]; // let go inside and it slips back
      s.held = null;
      s.ready = true;
    }

    ctx.fillStyle = "#6f8257";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#b8232b";
    ctx.fillRect(0, oy + 370 * k, w, h);
    ctx.save();
    ctx.translate(ox + (s.zap ? rand(-6, 6) : 0), oy + (s.zap ? rand(-6, 6) : 0));
    ctx.scale(k, k);
    ctx.lineJoin = ctx.lineCap = "round";
    const slab = (color, ...r) => {
      ctx.fillStyle = color;
      ctx.strokeStyle = "#150c0a";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(...r);
      ctx.fill();
      ctx.stroke();
    };
    slab("#9aa7a8", 90, 404, 26, 160, 0);
    slab("#9aa7a8", 784, 404, 26, 160, 0);
    slab("#3f8f86", 30, 150, 840, 262, 26);
    ctx.save();
    ctx.translate(140, 282);
    ctx.rotate(-Math.PI / 2);
    g.draw(heads[s.patient], 0, 0, 170);
    ctx.restore();
    slab("#e2a07a", 200, 176, 640, 210, 80);
    // The nose lights up on a shock.
    ctx.fillStyle = "#ff2d1f";
    ctx.globalAlpha = s.zap ? 1 : 0.35;
    ctx.beginPath();
    ctx.arc(80, 282, s.zap ? 16 : 7, 0, 7);
    ctx.fill();
    ctx.globalAlpha = 1;

    for (const { cut, done } of s.items) {
      for (const [width, color] of [[cut.half * 2 + 9, "#f0a51e"], [cut.half * 2, done ? "#6e2320" : "#3a0b0d"]]) {
        ctx.beginPath();
        cut.pts.forEach((p) => ctx.lineTo(...p));
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
      const [ex, ey] = cut.pts.at(-1);
      ctx.setLineDash([5, 7]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#dcc6a4";
      ctx.beginPath();
      ctx.arc(ex, ey, cut.half * 0.7, 0, 7);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    slab("#cfd6d3", TRAY.x, TRAY.y, TRAY.w, TRAY.h, 14);
    s.items.forEach((i, n) => i.done && g.draw(art[i.cut.img], TRAY.x + 32 + n * 46, TRAY.y + 50, 40));
    for (const i of s.items) if (!i.done) g.draw(art[i.cut.img], i.x, i.y, i.cut.size, i === s.held ? Math.sin(now * 9) * 0.1 : 0);
    if (s.zap) {
      ctx.strokeStyle = "#ffe04a";
      ctx.lineWidth = 6;
      for (let n = 0; n < 5; n++) {
        ctx.beginPath();
        for (let q = 0; q < 6; q++) ctx.lineTo(240 + q * 110 + rand(-20, 20), 282 + rand(-90, 90));
        ctx.stroke();
      }
    }
    const tip = s.held || s.hand;
    ctx.strokeStyle = "#e8edf0";
    ctx.lineWidth = 6;
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(tip.x + d * (grab ? 6 : 12), tip.y - 6);
      ctx.lineTo(tip.x + 34 + d * 7, tip.y - 92);
      ctx.stroke();
    }
    g.draw(heads[s.doctor], 190, 510, 110);
    g.text(`Dr. ${MEMBERS[s.doctor]}`, 262, 525, 26, "#fff");
    g.text(`Score ${g.score}`, 30, 50, 30, "#fff");
    g.text(`Shocks ${s.shocks} of 3`, 30, 88, 24, s.shocks ? "#ffe04a" : "#dcc6a4");
    g.text(s.zap ? "BZZZT!" : s.say || "Start with the duck.", 870, 88, 24, "#ffe04a", "right");
    ctx.restore();

    if (s.shocks >= 3 && s.zap < 0.1) g.end(`${MEMBERS[s.patient]} woke up.`);
    else if (s.items.every((i) => i.done)) {
      g.score += (3 - s.shocks) * 200;
      g.end(`${MEMBERS[s.patient]} will live.`);
    }
  },
});
