const nik = sprite("nik");
const skull = sprite("skull");
// seat is the driver's head: x, y, width. Swap the drawings in paint() when the
// real photos of the vehicles arrive.
const RIDES = {
  truck: { len: 150, base: 48, r: 21, power: 430, spin: 5.2, roof: -72, seat: [6, -52, 30] },
  van: { len: 196, base: 66, r: 21, power: 380, spin: 4.4, roof: -98, seat: [58, -66, 30] },
};

function paint(c, ride, driver, turn = 0) {
  const shape = (color, pts) => {
    c.beginPath();
    pts.forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.stroke();
  };
  const block = (color, ...r) => {
    c.fillStyle = color;
    c.fillRect(...r);
  };
  c.lineWidth = 3;
  c.lineJoin = "round";
  c.strokeStyle = "#150c0a";
  if (ride === "truck") {
    shape("#efe2cc", [[-76, -36], [-22, -36], [-14, -70], [30, -70], [44, -40], [74, -35], [77, -8], [-76, -8]]);
    block("#2f6fb0", -74, -27, 149, 8);
    shape("#cdbd62", [[-12, -39], [-6, -64], [27, -64], [38, -39]]);
    shape("#7b8794", [[70, -14], [82, -14], [82, -4], [70, -4]]);
    block("#f0a51e", 69, -33, 7, 9);
  } else {
    shape("#17171a", [[-98, -92], [44, -96], [66, -88], [88, -48], [102, -40], [104, -8], [-98, -8]]);
    shape("#5f6f7d", [[46, -84], [64, -80], [80, -50], [46, -50]]);
    for (const x of [-46, 4, 40]) block("#3b3b42", x, -86, 2, 74);
    block("#e8433a", -98, -56, 5, 18);
    block("#f6e7b0", 94, -36, 9, 9);
  }
  const { seat, base, r } = RIDES[ride];
  const head = heads[driver];
  if (head?.naturalWidth) {
    const h = head.naturalHeight * 0.62;
    c.drawImage(head, 0, 0, head.naturalWidth, h, seat[0] - seat[2] / 2, seat[1] - 14, seat[2], (seat[2] * h) / head.naturalWidth);
  }
  for (const x of [-base, base]) {
    c.save();
    c.translate(x, 0);
    c.rotate(turn);
    for (const [color, size] of [["#150c0a", r], ["#b9b2a4", r * 0.52]]) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(0, 0, size, 0, 7);
      c.fill();
    }
    block("#150c0a", -r * 0.5, -2, r, 4);
    block("#150c0a", -2, -r * 0.5, 4, r);
    c.restore();
  }
}

for (const c of document.querySelectorAll("[data-ride]")) {
  const x = c.getContext("2d");
  x.translate(130, 104);
  paint(x, c.dataset.ride);
}

// Hills grow the farther you go, with a kicker ramp every 900 units.
const ground = (x) => {
  const grow = clamp(x / 6000, 0.25, 1);
  let y = (Math.sin(x / 260) * 34 + Math.sin(x / 97 + 1) * 8 + Math.sin(x / 610) * 60) * grow;
  const k = ((x % 900) + 900) % 900;
  if (x > 500 && k > 600 && k < 800) y -= ((k - 600) / 200) ** 2 * 105;
  return y;
};
const slope = (x) => Math.atan2(ground(x) - ground(x - 12), 12);
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

let car, things, dust, say, fuel;
game({
  id: "old-fashioned",
  start(g, pick) {
    car = { ...pick, spec: RIDES[pick.ride], x: 60, y: ground(60), vx: 120, vy: 0, a: 0, va: 0, air: false, spun: 0, time: 0, wheel: 0 };
    dust = [];
    say = { t: 0, text: "" };
    fuel = 100;
    things = [];
    for (let n = 1; n < 400; n++) {
      const x = 420 + n * 210 + rand(-60, 60);
      things.push({ x, up: Math.random() < 0.35 ? rand(110, 190) : 34, kind: Math.random() < 0.3 ? "can" : "shoe" });
      if (n > 5 && n % 4 === 0) things.push({ x: Math.floor(x / 900) * 900 + rand(150, 420), up: 20, kind: "skull" });
    }
  },
  frame(g, dt, time) {
    const { ctx, keys, pointer, w, h } = g;
    const s = car.spec;
    const go = keys.ArrowRight || keys.KeyD || (pointer.down && pointer.x > w / 2);
    const back = keys.ArrowLeft || keys.KeyA || (pointer.down && pointer.x <= w / 2);
    const speak = (text) => (say = { t: 1.6, text });

    if (car.air) {
      car.vy += 900 * dt;
      car.va = (car.va + ((go ? s.spin : 0) - (back ? s.spin : 0)) * dt * 2.2) * (1 - 1.1 * dt);
      car.a += car.va * dt;
      car.spun += car.va * dt;
      car.time += dt;
      car.x += car.vx * dt;
      car.y += car.vy * dt;
      const floor = ground(car.x);
      if (car.y >= floor) {
        const a = slope(car.x);
        const off = angle(car.a - a);
        if (Math.abs(off) > 1.15) {
          g.beep(90, 0.5, "sawtooth", 0.4);
          return g.end("You landed on the roof.");
        }
        const flips = Math.round(Math.abs(car.spun) / 6.283);
        if (flips) {
          g.score += flips * 500;
          fuel = Math.min(100, fuel + 20 * flips);
          speak(`${flips > 1 ? `${flips} flips` : car.spun > 0 ? "Front flip" : "Back flip"}! +${flips * 500}`);
          g.beep(520, 0.25, "triangle", 2);
        } else if (car.time > 0.9) {
          g.score += 100;
          speak("Big air! +100");
        }
        for (let n = 0; n < 10; n++) dust.push({ x: car.x + rand(-60, 60), y: floor + s.r, vx: rand(-90, 60), vy: rand(-120, -20), t: 0.6 });
        Object.assign(car, { a: a + off, y: floor, air: false, va: 0, spun: 0, time: 0 });
      }
    } else {
      const a = slope(car.x);
      car.vx += ((go ? s.power * (fuel > 0 ? 1 : 0.12) : 0) - (back ? 620 : 0) + Math.sin(a) * 420 - car.vx * 0.42) * dt;
      car.vx = clamp(car.vx, 0, 820);
      if (go) fuel = Math.max(0, fuel - 5 * dt);
      const rise = Math.tan(a) * car.vx;
      car.x += car.vx * dt;
      const floor = ground(car.x);
      // If the ground drops away faster than the car would fall, it takes off.
      if (floor > car.y + rise * dt + 450 * dt * dt + 2.5) {
        car.air = true;
        car.vy = rise;
        car.y += rise * dt;
      } else {
        car.y = floor;
        car.a += angle(slope(car.x) - car.a) * Math.min(1, dt * 14);
      }
    }
    car.wheel += (car.vx * dt) / s.r;

    for (const t of things) {
      if (t.got || Math.abs(t.x - car.x) > s.len / 2) continue;
      if (Math.abs(ground(t.x) - t.up - (car.y - 45)) > 62) continue;
      t.got = true;
      if (t.kind === "skull") {
        car.vx *= 0.35;
        speak("Ouch!");
        g.beep(120, 0.3, "sawtooth", 0.5);
      } else {
        g.score += 50;
        if (t.kind === "can") fuel = Math.min(100, fuel + 25);
        g.beep(t.kind === "can" ? 330 : 660, 0.1, "triangle", 1.5);
      }
    }
    if (fuel <= 0 && car.vx < 45 && !car.air) return g.end("Out of gas.");

    // Sky, mesas and road, in the colours of the single's cover.
    const cx = car.x - w * 0.3;
    const cy = h * 0.68 - car.y * 0.4; // lag behind jumps so the landing stays in view
    ctx.fillStyle = "#d9760f";
    ctx.fillRect(0, 0, w, h);
    const wrap = (n, span) => ((n % span) + span) % span;
    for (let n = 0; n < 9; n++) {
      const x = wrap(n * 241 - cx * 0.08, w + 420) - 340;
      ctx.fillStyle = n % 2 ? "#f2b52b" : "#f0502a";
      ctx.beginPath();
      ctx.moveTo(x, 40 + n * 27);
      ctx.quadraticCurveTo(x + 140, 6 + n * 27, x + 330, 34 + n * 27);
      ctx.quadraticCurveTo(x + 150, 32 + n * 27, x, 40 + n * 27);
      ctx.fill();
    }
    ctx.fillStyle = "#6d4a8c";
    for (let n = 0; n < 7; n++) {
      const x = wrap(n * 260 - cx * 0.2, w + 400) - 200;
      const top = -110 - (n % 3) * 30;
      ctx.beginPath();
      [[-30, 260], [0, 0], [34, top + 10], [120, top], [170, 0], [200, 260]].forEach(([a, b]) => ctx.lineTo(x + a, h * 0.7 + b));
      ctx.fill();
    }
    ctx.save();
    ctx.translate(-cx, cy);
    ctx.beginPath();
    ctx.moveTo(cx - 20, 3000);
    for (let x = cx - 20; x < cx + w + 30; x += 8) ctx.lineTo(x, ground(x) + s.r);
    ctx.lineTo(cx + w + 30, 3000);
    ctx.fillStyle = "#c8343f";
    ctx.fill();
    ctx.lineWidth = 9;
    ctx.strokeStyle = "#2b2220";
    ctx.stroke();
    ctx.lineCap = "round";
    for (let n = Math.floor(cx / 170) - 1; n < (cx + w) / 170 + 1; n++) {
      const x = n * 170 + ((n * n * 37) % 90);
      const y = ground(x) + s.r;
      const t = 34 + ((n * n * 31) % 40);
      ctx.strokeStyle = "#5c6b2f";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - t);
      ctx.moveTo(x, y - t * 0.4);
      ctx.lineTo(x + 17, y - t * 0.45);
      ctx.lineTo(x + 17, y - t * 0.8);
      ctx.stroke();
    }
    for (const t of things) {
      if (t.got || t.x < cx - 60 || t.x > cx + w + 60) continue;
      const y = ground(t.x) - t.up + Math.sin(time * 3 + t.x) * 4;
      if (t.kind === "skull") g.draw(skull, t.x, ground(t.x) - 4, 54);
      else if (t.kind === "can") {
        ctx.fillStyle = "#e8433a";
        ctx.strokeStyle = "#150c0a";
        ctx.lineWidth = 3;
        ctx.fillRect(t.x - 12, y - 14, 24, 30);
        ctx.strokeRect(t.x - 12, y - 14, 24, 30);
        ctx.fillStyle = "#f0a51e";
        ctx.fillRect(t.x - 6, y - 21, 9, 7);
      } else {
        for (const [color, line] of [["#150c0a", 11], ["#f0a51e", 6]]) {
          ctx.strokeStyle = color;
          ctx.lineWidth = line;
          ctx.beginPath();
          ctx.arc(t.x, y, 13, 2.2, 7.2);
          ctx.stroke();
        }
      }
    }
    ctx.fillStyle = "#e9a27a";
    dust = dust.filter((d) => (d.t -= dt) > 0);
    for (const d of dust) ctx.fillRect((d.x += d.vx * dt), (d.y += d.vy * dt), 7 * d.t + 2, 7 * d.t + 2);
    ctx.translate(car.x, car.y);
    ctx.rotate(car.a);
    // On the cover, Nik rides on the roof with the sitar.
    if (car.driver !== "nik") g.draw(nik, car.ride === "van" ? -30 : 6, s.roof - 27, 74);
    paint(ctx, car.ride, car.driver, car.wheel);
    ctx.restore();

    g.text(`Score ${g.score}`, 18, 34, 26, "#fff");
    g.text(`${Math.floor(car.x / 20)} m`, 18, 62, 20);
    g.text("Gas", w - 178, 34, 20, "#fff");
    ctx.fillStyle = "#150c0a";
    ctx.fillRect(w - 128, 18, 110, 18);
    ctx.fillStyle = fuel > 25 ? "#f0a51e" : "#e8433a";
    ctx.fillRect(w - 125, 21, 104 * (fuel / 100), 12);
    if ((say.t -= dt) > 0) g.text(say.text, w / 2, 130, 38, "#ffe04a", "center");
  },
});
