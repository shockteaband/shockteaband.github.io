const pic = Object.fromEntries(["creature", "duck", "butterfly", "bear", "spider", "skull"].map((n) => [n, sprite(n)]));
const KINDS = {
  eye: { r: 17, pts: 10 },
  duck: { r: 26, pts: 100, w: 54, life: 9, speed: 30 },
  butterfly: { r: 26, pts: 150, w: 58, life: 8, speed: 135 },
  bear: { r: 26, pts: 50, w: 40, life: 9, speed: 0 },
  spider: { r: 25, bad: true, w: 82, speed: 38 },
  skull: { r: 25, bad: true, w: 58, speed: 0 },
};
let head, trail, tail, food, say, clock;

function place(g, kind) {
  let x, y;
  // Never drop anything right on top of the creature.
  do {
    x = rand(60, g.w - 60);
    y = rand(110, g.h - 50);
  } while (Math.hypot(x - head.x, y - head.y) < 190);
  food.push({ kind, x, y, a: rand(0, 6.28), t: 0, ...KINDS[kind] });
}

function eye(ctx, x, y, r, look) {
  const dot = (color, dx, size) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + Math.cos(look) * r * dx, y + Math.sin(look) * r * dx, r * size, 0, 7);
    ctx.fill();
  };
  dot("#150c0a", 0, 1.13);
  dot("#f6efdc", 0, 0.95);
  dot("#e8433a", 0.35, 0.5);
  dot("#150c0a", 0.42, 0.24);
}

game({
  id: "soup",
  start(g) {
    head = { x: g.w / 2, y: g.h / 2, a: 0, bite: 0 };
    trail = [];
    tail = 2;
    food = [];
    clock = 0;
    say = { t: 2, text: "Eat!" };
    for (let n = 0; n < 5; n++) place(g, "eye");
    place(g, "spider");
  },
  frame(g, dt, time) {
    const { ctx, w, h, keys, pointer } = g;
    clock += dt;
    const kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
    const ky = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
    let want = head.a;
    if (kx || ky) want = Math.atan2(ky, kx);
    else if (pointer.used && Math.hypot(pointer.x - head.x, pointer.y - head.y) > 14) want = Math.atan2(pointer.y - head.y, pointer.x - head.x);
    const turn = Math.atan2(Math.sin(want - head.a), Math.cos(want - head.a));
    head.a += clamp(turn, -5.5 * dt, 5.5 * dt);
    const speed = Math.min(300, 165 + clock * 1.3);
    // The pot has no walls: swim off one side and come back on the other.
    head.x = (head.x + Math.cos(head.a) * speed * dt + w) % w;
    head.y = (head.y + Math.sin(head.a) * speed * dt + h) % h;
    head.bite = Math.max(0, head.bite - dt);
    trail.unshift({ x: head.x, y: head.y, d: speed * dt });

    if (food.filter((f) => f.kind === "eye").length < 5) place(g, "eye");
    if (food.filter((f) => f.bad).length < Math.min(9, 1 + Math.floor(clock / 9))) place(g, Math.random() < 0.55 ? "spider" : "skull");
    if (Math.random() < dt / 5 && !food.some((f) => f.life)) place(g, ["duck", "butterfly", "bear"][Math.floor(rand(0, 3))]);

    for (const f of food) {
      f.t += dt;
      if (f.kind === "spider" && Math.random() < dt) f.a = Math.atan2(head.y - f.y, head.x - f.x) + rand(-0.9, 0.9);
      if (f.kind === "butterfly") f.a += Math.sin(time * 5 + f.t) * 4 * dt;
      if (f.speed) {
        const v = (f.speed + (f.bad ? clock * 0.4 : 0)) * dt;
        f.x = clamp(f.x + Math.cos(f.a) * v, 30, w - 30);
        f.y = clamp(f.y + Math.sin(f.a) * v, 80, h - 30);
        if (f.x === 30 || f.x === w - 30 || f.y === 80 || f.y === h - 30) f.a += 2;
      }
      if (f.life && f.t > f.life) f.gone = true;
      if (f.bad && f.t < 0.5) continue; // fair warning before a new one bites
      if (Math.hypot(f.x - head.x, f.y - head.y) > f.r + 24) continue;
      if (f.bad) {
        g.beep(110, 0.6, "sawtooth", 0.3);
        return g.end(f.kind === "spider" ? "The spider got you." : "You bit a skull.");
      }
      f.gone = true;
      head.bite = 0.18;
      g.score += f.pts;
      tail = Math.min(60, tail + 1);
      g.beep(f.pts > 10 ? 600 : 300 + (tail % 8) * 40, 0.12, "square", 1.6);
      if (f.kind === "bear") {
        for (const b of food) if (b.bad) b.gone = true;
        say = { t: 1.4, text: "Honey! +50" };
      } else if (f.pts > 10) say = { t: 1.4, text: `${f.kind === "duck" ? "Duck" : "Butterfly"}! +${f.pts}` };
    }
    food = food.filter((f) => !f.gone);

    ctx.fillStyle = "#e8671c";
    ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = 5;
    for (let n = 0; n < 11; n++) {
      ctx.strokeStyle = n % 2 ? "#f28a2e" : "#c94a14";
      ctx.beginPath();
      for (let x = -20; x <= w + 20; x += 24) ctx.lineTo(x, 40 + n * (h / 10) + Math.sin(x / 70 + time * 1.2 + n * 2) * 11);
      ctx.stroke();
    }
    // The tail's eyes sit at even gaps along the path the head took.
    let gap = 46;
    let along = 0;
    let shown = 0;
    let keep = trail.length;
    for (let n = 1; n < trail.length; n++) {
      along += trail[n].d;
      if (along < gap) continue;
      if (shown >= tail) {
        keep = n;
        break;
      }
      const p = trail[n];
      eye(ctx, p.x, p.y, Math.max(8, 16 - shown * 0.15), Math.atan2(trail[n - 1].y - p.y, trail[n - 1].x - p.x));
      shown++;
      gap += 28;
    }
    trail.length = keep;
    for (const f of food) {
      if (f.life && f.life - f.t < 2 && Math.sin(time * 18) > 0.3) continue;
      if (f.kind === "eye") eye(ctx, f.x, f.y + Math.sin(time * 2 + f.x) * 3, f.r, time + f.a);
      else {
        ctx.globalAlpha = f.bad ? clamp(f.t * 2, 0.25) : 1;
        g.draw(pic[f.kind], f.x, f.y, f.w, f.kind === "spider" ? f.a : Math.sin(time * 3 + f.a) * 0.15);
        ctx.globalAlpha = 1;
      }
    }
    // The mouth is on the left of the drawing.
    const left = Math.cos(head.a) < 0;
    g.draw(pic.creature, head.x, head.y, 108 + head.bite * 110, left ? head.a - Math.PI : head.a, left ? 1 : -1);
    g.text(`Score ${g.score}`, 18, 36, 28, "#fff");
    g.text(`${tail} eyeballs long`, w - 18, 36, 20, "#fff", "right");
    if ((say.t -= dt) > 0) g.text(say.text, w / 2, 120, 40, "#ffe04a", "center");
  },
});
