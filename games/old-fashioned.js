const [nik, lizard, skull, cactus] = ["nik", "lizard", "desert-skull", "cactus"].map(sprite);
const [sky, night, sand, orb, yucca, agave, bones, rocks, mesaA, mesaB] = ["sky", "night", "sand", "orb", "yucca", "agave", "bones", "rocks", "mesa-a", "mesa-b"].map(sprite);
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
  const scratch = (...lines) => {
    c.lineWidth = 1.5;
    c.beginPath();
    for (const [x, y, u, v] of lines) {
      c.moveTo(x, y);
      c.lineTo(u, v);
    }
    c.stroke();
    c.lineWidth = 3;
  };
  if (ride === "truck") {
    shape("#efe2cc", [[-76, -36], [-22, -36], [-14, -70], [30, -70], [44, -40], [74, -35], [77, -8], [-76, -8]]);
    block("#2f6fb0", -74, -27, 149, 8);
    shape("#cdbd62", [[-12, -39], [-6, -64], [27, -64], [38, -39]]);
    scratch([-22, -36, -22, -9], [38, -38, 36, -9], [-70, -33, -44, -33], [-66, -15, -40, -14], [48, -33, 66, -30], [26, -16, 34, -16], [-18, -30, -10, -30]);
    shape("#7b8794", [[70, -14], [82, -14], [82, -4], [70, -4]]);
    shape("#7b8794", [[-84, -14], [-74, -14], [-74, -5], [-84, -5]]);
    block("#f0a51e", 69, -33, 7, 9);
    // The lizard rides on the hood.
    if (lizard.naturalWidth) c.drawImage(lizard, 34, -50, 46, 12);
  } else {
    shape("#17171a", [[-98, -92], [44, -96], [66, -88], [88, -48], [102, -40], [104, -8], [-98, -8]]);
    c.strokeStyle = "#5a5a62";
    shape("#2c3a46", [[-88, -84], [-50, -85], [-50, -56], [-88, -56]]);
    shape("#2c3a46", [[-42, -85], [0, -86], [0, -56], [-42, -56]]);
    c.strokeStyle = "#150c0a";
    shape("#5f6f7d", [[46, -84], [64, -80], [80, -50], [46, -50]]);
    c.strokeStyle = "#5a5a62";
    scratch([-46, -88, -46, -10], [4, -90, 4, -10], [42, -90, 42, -10], [-96, -40, 98, -36], [-84, -62, -72, -80], [-36, -62, -22, -80], [8, -46, 16, -46]);
    c.strokeStyle = "#150c0a";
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
  const show = () => (x.clearRect(-130, -104, 260, 130), paint(x, c.dataset.ride));
  show();
  lizard.addEventListener("load", show);
}

// Each road runs between two shows the band has played. The host opens it, closes
// it, and has something to say when you crash. they is whoever you are racing.
const ROADS = [
  {
    from: ["The Drunken Unicorn", "Atlanta"], to: ["Georgia Theatre", "Athens"],
    host: "lizard", len: 12000, hills: 0.6, sky,
    intro: (they, nik) => [
      "Hey. Down here. On the hood.",
      `The Drunken Unicorn is done. Georgia Theatre is next, and ${they} says he will beat you to Athens.`,
      `Jump the skulls. ${nik ? "Get Nik to a floating chai" : "Grab a floating chai"} for a boost, or drink the tea you brought.`,
    ],
    crash: ["That was my side of the hood.", "Wheels go on the bottom.", "I have seen worse. Not today, though."],
    win: () => "First to Athens. The next road belongs to a friend of mine. He is mostly head.",
    lose: (they) => `${they} got the good parking spot. The next road belongs to a friend of mine. He is mostly head.`,
  },
  {
    from: ["Georgia Theatre", "Athens"], to: ["AVL Sounds Fest", "Asheville"],
    host: "skull", len: 15000, hills: 0.85, sky: night, dark: "rgb(24 18 78 / 0.45)",
    intro: (they) => [
      "Good evening. I used to be a whole bull.",
      `Athens last night, Asheville today. AVL Sounds Fest is waiting, and ${they} already left.`,
      "The cactuses grow close to the road out here. Jump them, or drink up and go straight through.",
    ],
    crash: ["That is how it starts. First the van, then the rest of you.", "Welcome to the bone pile. Kidding. Get up.", "I had better balance than that, and I have no legs."],
    win: () => "First to Asheville, with your skin on. Show-off.",
    lose: (they) => `${they} is already loading in. At least you have your skin on.`,
  },
  {
    from: ["The East Room", "Nashville"], to: ["Color Club", "Chicago"],
    host: "cactus", len: 18000, hills: 1.1, sky, tint: "#a869b8", dark: "rgb(70 20 90 / 0.25)",
    intro: (they) => [
      "Stop right there. Do not hug me.",
      `The East Room last night, Color Club tonight. That is Nashville to Chicago, and ${they} skipped breakfast.`,
      "The skulls come in pairs now. Save your tea for the end.",
    ],
    crash: ["Ouch. And I am the one with needles.", "The opener can stretch. Keep going.", "You were supposed to jump the cactus. Not me. The other cactus."],
    win: () => "First to Chicago. Doors are open. Go tune something.",
    lose: (they) => `${they} beat you to Chicago. You are carrying the amps.`,
  },
];
let road = ROADS[0];

// Ramps sit in even stretches and things to jump sit in odd ones, so a big
// jump never drops you onto a skull.
const STRETCH = 900;
const ground = (x) => {
  const grow = road.hills * clamp(x / 2500, 0.35, 1);
  let y = (Math.sin(x / 260) * 34 + Math.sin(x / 97 + 1) * 8 + Math.sin(x / 610) * 60) * grow;
  const cell = Math.floor(x / STRETCH);
  const k = x - cell * STRETCH;
  if (cell >= 0 && cell % 2 === 0 && x < road.len - 900 && k > 600 && k < 800) y -= ((k - 600) / 200) ** 2 * 105;
  return y;
};
const slope = (x) => Math.atan2(ground(x) - ground(x - 12), 12);
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const BUTTONS = {
  back: { text: "Brake", side: 0, up: 85 },
  tea: { text: "Tea", side: 0, up: 220 },
  go: { text: "Gas", side: 1, up: 85 },
  jump: { text: "Jump", side: 1, up: 220 },
};
const spot = (g, b) => [b.side ? g.w - 85 : 85, g.h - b.up];
const pressed = (g, name) => {
  const [x, y] = spot(g, BUTTONS[name]);
  return [...g.fingers.values()].some((f) => Math.hypot(f.x - x, f.y - y) < 68);
};

let car, rival, rider, things, bits, say, quip, before;
const they = () => MEMBERS[rival.driver];

function begin(g, n) {
  road = ROADS[n];
  const { driver, ride, wins = 0 } = car;
  const fresh = (d, r, x) => ({ driver: d, ride: r, spec: RIDES[r], x, y: ground(x), vx: 0, vy: 0, a: 0, air: false, wheel: 0 });
  car = { ...fresh(driver, ride, 60), n, wins, va: 0, held: {}, spun: 0, time: 0, gas: 100, tea: n ? 2 : 1, boost: 0, out: 0, ready: 2.4 };
  // You race the vehicle and the bandmate you did not pick. Nik rides with you.
  const other = ride === "truck" ? "van" : "truck";
  rival = fresh(["quaid", "andrew"].find((m) => m !== driver && (driver !== "nik" || (other === "truck") === (m === "andrew"))), other, 150);
  rider = driver === "nik" ? null : { x: car.x, y: 0, vy: 0, on: true, hopped: false, top: null, lift: 0 };
  bits = [];
  before = {};
  say = { t: 0, text: "" };
  quip = { t: 0, text: "" };
  things = [];
  for (let x = 620; x < road.len - 300; x += 210) {
    const roll = Math.random();
    things.push({ x: x + rand(-50, 50), up: roll < 0.3 ? rand(110, 190) : 34, kind: roll > 0.9 ? "tea" : roll > 0.7 ? "can" : "shoe" });
  }
  for (let x = 900; x < road.len - 500; x += rand(480, 820)) things.push({ x, up: rider ? rand(170, 300) : rand(150, 230), kind: "chai" });
  for (let c = 1; c * STRETCH < road.len - 900; c += 2) {
    if (n === 0 && c % 4 === 1 && c > 1) continue;
    const kind = () => (n && Math.random() < 0.5 ? "cactus" : "skull");
    things.push({ x: c * STRETCH + rand(560, 700), block: true, kind: n === 1 ? "cactus" : kind() });
    if (n === 2 && c % 4 === 1) things.push({ x: c * STRETCH + 200, block: true, kind: "skull" });
  }
  g.talk(road.intro(they(), rider).map((t) => [road.host, t]), () => {});
}

// A crash costs time, not the race.
function crash(g, why) {
  g.beep(90, 0.5, "sawtooth", 0.4);
  const { crash: lines, host } = road;
  quip = { t: 3.2, host, text: `${why} ${lines[Math.floor(rand(0, lines.length))]}` };
  Object.assign(car, { y: ground(car.x), a: slope(car.x), vx: 0, vy: 0, va: 0, air: false, spun: 0, time: 0, boost: 0, out: 1.3, gas: Math.max(car.gas, 60) });
}

// The other driver keeps to your pace: slows down when ahead, pushes when behind,
// and eases off near the end so a clean run wins.
function chase(dt, time) {
  const r = rival;
  const gap = r.x - car.x;
  let want = clamp(car.vx * 0.85 + 60 - gap * 0.6 + Math.sin(time * 0.6 + car.n * 2) * 130, gap > 500 ? 60 : 160, 1100);
  if (r.x > road.len * 0.82) want = Math.min(want, 590 + car.n * 30);
  // Never so far back that he is out of the race.
  if (gap < -850 && !r.air) r.x = car.x - 850;
  if (r.x > road.len + 140) want = 0;
  r.vx += (want - r.vx) * Math.min(1, dt * 1.7);
  r.x += r.vx * dt;
  r.wheel += (r.vx * dt) / r.spec.r;
  const floor = ground(r.x);
  if (r.air) {
    r.vy += 900 * dt;
    r.y += r.vy * dt;
    r.a += angle(slope(r.x) - r.a) * Math.min(1, dt * 3);
    if (r.y >= floor) Object.assign(r, { y: floor, air: false, vy: 0 });
  } else {
    const rise = Math.tan(slope(r.x)) * r.vx;
    const block = things.find((t) => t.block && t.x > r.x && t.x - r.x < Math.max(100, r.vx * 0.36));
    if (block) Object.assign(r, { air: true, vy: Math.min(rise, 0) - 440 });
    else if (floor > r.y + rise * dt + 450 * dt * dt + 2.5) Object.assign(r, { air: true, vy: rise });
    else {
      r.y = floor;
      r.a += angle(slope(r.x) - r.a) * Math.min(1, dt * 14);
    }
  }
  if (r.x > road.len) r.done = true;
}

// Nik is not strapped in. He stays upright, leaves the roof when it drops away,
// and bounces when he comes back down.
function bounce(dt) {
  const k = rider;
  const s = car.spec;
  const tall = Math.abs(Math.cos(car.a)) * -s.roof + Math.abs(Math.sin(car.a)) * s.len * 0.4;
  const top = car.y - tall - 27;
  if (k.top !== null && dt) k.lift += ((top - k.top) / dt - k.lift) * Math.min(1, dt * 20);
  k.top = top;
  k.x += car.vx * dt;
  k.x += (car.x + (car.ride === "van" ? -30 : 6) - k.x) * Math.min(1, dt * 9);
  if (k.on) {
    if (k.y && top > k.y + k.vy * dt + 2.5) k.on = false;
    else {
      k.y = top;
      k.vy = clamp(k.lift, -620, 200);
      return;
    }
  }
  k.vy += 700 * dt;
  k.y += k.vy * dt;
  if (k.y < top) return;
  const hit = k.vy - k.lift;
  k.y = top;
  if (hit > 130) k.vy = k.lift - hit * 0.5;
  else k.on = true;
}

function scene(g, time) {
  const { ctx, w, h } = g;
  const s = car.spec;
  const cx = car.x - w * 0.3;
  const cy = h * (h > w ? 0.55 : 0.68) - car.y * 0.4; // lag behind jumps so the landing stays in view
  const line = h * (h > w ? 0.56 : 0.7);
  const wrap = (n, span) => ((n % span) + span) % span;
  if (road.sky.naturalWidth) {
    const size = Math.max(h, 700);
    const wide = (size * road.sky.naturalWidth) / road.sky.naturalHeight;
    for (let x = -wrap(cx * 0.05, wide); x < w; x += wide - 1) ctx.drawImage(road.sky, x, 0, wide, size);
  }
  if (road.tint) {
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = road.tint;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
  }
  if (road.sky === night) g.draw(orb, w * 0.72, 150 + Math.sin(time * 0.7) * 14, 170, Math.sin(time * 0.5) * 0.12);
  for (let n = 0; n < 6; n++) {
    const img = n % 2 ? mesaB : mesaA;
    const wide = n % 2 ? 300 : 420;
    const tall = img.naturalWidth ? (wide * img.naturalHeight) / img.naturalWidth : 0;
    g.draw(img, wrap(n * 330 - cx * 0.16, 1980) - 260, line - tall / 2 + 26, wide);
  }
  ctx.fillStyle = "#a8323c";
  ctx.fillRect(0, line, w, h);

  ctx.save();
  ctx.translate(-cx, cy);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 20, 3000);
    for (let x = cx - 20; x < cx + w + 30; x += 8) ctx.lineTo(x, ground(x) + s.r);
    ctx.lineTo(cx + w + 30, 3000);
  };
  // Scenery stands behind the road.
  for (let n = Math.floor(cx / 230) - 2; n < (cx + w) / 230 + 1; n++) {
    const pick = Math.abs(n * n * 7 + n * 3) % 4;
    const x = n * 230 + ((n * n * 37) % 120);
    const [img, wide] = [[yucca, 74], [rocks, 90], [agave, 46], [bones, 66]][pick];
    if (img.naturalWidth) g.draw(img, x, ground(x) + s.r - (wide * img.naturalHeight) / img.naturalWidth / 2 + 5, wide);
  }
  path();
  ctx.fillStyle = sand.naturalWidth ? (sand.fill ||= ctx.createPattern(sand, "repeat")) : "#c8343f";
  ctx.fill();
  if (road.dark) {
    ctx.fillStyle = road.dark;
    ctx.fill();
  }
  // Tarmac with the cover's yellow line.
  for (const [color, wide, dash, down] of [["#150c0a", 22, [], 9], ["#37302d", 15, [], 9], ["#e9ab45", 4, [46, 40], 9]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = wide;
    ctx.setLineDash(dash);
    ctx.lineDashOffset = cx - 20;
    ctx.beginPath();
    for (let x = cx - 20; x < cx + w + 30; x += 8) ctx.lineTo(x, ground(x) + s.r + down);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const sign = (x, [venue, city], high) => {
    if (x < cx - 400 || x > cx + w + 400) return;
    const y = ground(x) + s.r;
    const half = Math.max(venue.length * 10, city.length * 7) + 34;
    ctx.fillStyle = "#5a3a22";
    ctx.strokeStyle = "#150c0a";
    ctx.lineWidth = 4;
    for (const side of [-half * 0.8, half * 0.8]) {
      ctx.fillRect(x + side - 7, y - high, 14, high);
      ctx.strokeRect(x + side - 7, y - high, 14, high);
    }
    ctx.fillStyle = "#f7d21e";
    ctx.beginPath();
    for (let n = 0; n <= 16; n++) ctx.lineTo(x - half + (n * half) / 8, y - high - 18 + (n % 2) * 9);
    for (let n = 16; n >= 0; n--) ctx.lineTo(x - half + (n * half) / 8, y - high + 66 - (n % 2) * 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const [t, down, px] of [[venue.toUpperCase(), 24, 30], [city, 48, 21]]) {
      ctx.font = `700 ${px}px "Courier Prime", monospace`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#8f2412";
      ctx.fillText(t, x, y - high + down);
    }
  };
  sign(420, road.from, 330);
  sign(road.len / 2, ["Halfway", `to ${road.to[1]}`], 250);
  sign(road.len, road.to, 330);
  for (const t of things) {
    if (t.got || t.x < cx - 80 || t.x > cx + w + 80) continue;
    const floor = ground(t.x);
    const y = floor - (t.up || 0) + Math.sin(time * 3 + t.x) * 4;
    ctx.strokeStyle = "#150c0a";
    ctx.lineWidth = 3;
    if (t.block) {
      const wide = t.kind === "skull" ? 62 : 46;
      const img = t.kind === "skull" ? skull : cactus;
      if (img.naturalWidth) g.draw(img, t.x, floor + s.r - (wide * img.naturalHeight) / img.naturalWidth / 2 + 4, wide);
      if (t.x > car.x) g.text("!", t.x, floor - 78 + Math.sin(time * 8) * 5, 40, "#ffe04a", "center");
    } else if (t.kind === "tea") cup(ctx, t.x, y, 1);
    else if (t.kind === "chai") {
      ctx.fillStyle = "rgb(255 224 74 / 0.28)";
      ctx.beginPath();
      ctx.arc(t.x, y, 34 + Math.sin(time * 5 + t.x) * 3, 0, 7);
      ctx.fill();
      cup(ctx, t.x, y, 1.25);
      ctx.strokeStyle = "rgb(255 255 255 / 0.8)";
      for (const dx of [-7, 5]) {
        ctx.beginPath();
        ctx.moveTo(t.x + dx, y - 20);
        ctx.quadraticCurveTo(t.x + dx + 7 * Math.sin(time * 4), y - 30, t.x + dx, y - 40);
        ctx.stroke();
      }
    }
    else if (t.kind === "can") {
      ctx.fillStyle = "#e8433a";
      ctx.fillRect(t.x - 12, y - 14, 24, 30);
      ctx.strokeRect(t.x - 12, y - 14, 24, 30);
      ctx.fillStyle = "#f0a51e";
      ctx.fillRect(t.x - 6, y - 21, 9, 7);
    } else {
      for (const [color, wide] of [["#150c0a", 11], ["#f0a51e", 6]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = wide;
        ctx.beginPath();
        ctx.arc(t.x, y, 13, 2.2, 7.2);
        ctx.stroke();
      }
    }
  }
  for (const b of bits) {
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.size * Math.max(0, b.t) + 1.5, 0, 7);
    ctx.fill();
  }
  for (const v of [rival, car]) {
    if (v === car && car.out > 0 && Math.sin(time * 26) > 0.2) continue;
    ctx.save();
    ctx.translate(v.x, v.y + v.spec.r - s.r);
    ctx.rotate(v.a);
    paint(ctx, v.ride, v.driver, v.wheel);
    ctx.restore();
  }
  g.text(they(), rival.x, rival.y + rival.spec.roof - 22, 20, "#fff", "center");
  // On the cover, Nik rides on the roof with the sitar.
  if (rider) g.draw(nik, rider.x, rider.y || car.y + s.roof - 27, 74, rider.on ? 0 : clamp(rider.vy / 2600, -0.12, 0.12));
  ctx.restore();
}

function cup(ctx, x, y, k) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.strokeStyle = "#150c0a";
  ctx.lineWidth = 3;
  ctx.fillStyle = "#3f8f86";
  ctx.beginPath();
  ctx.arc(16, 0, 7, -1.6, 1.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-15, -10);
  ctx.quadraticCurveTo(-14, 14, -5, 15);
  ctx.lineTo(6, 15);
  ctx.quadraticCurveTo(15, 14, 16, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#a8521c";
  ctx.beginPath();
  ctx.ellipse(0.5, -10, 15.5, 5, 0, 0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

game({
  id: "old-fashioned",
  cast: { lizard: { name: "Lizard", img: lizard, w: 430 }, skull: { name: "Skull", img: skull, w: 210 }, cactus: { name: "Cactus", img: cactus, w: 170 } },
  start(g, pick) {
    car = pick;
    begin(g, 0);
  },
  still: (g, dt, time) => scene(g, time),
  frame(g, dt, time) {
    const { ctx, keys, w, h } = g;
    const s = car.spec;
    const stuck = car.ready > 0 || car.out > 0;
    const go = !stuck && (keys.ArrowRight || keys.KeyD || pressed(g, "go"));
    const back = !stuck && (keys.ArrowLeft || keys.KeyA || pressed(g, "back"));
    const now = { jump: keys.Space || pressed(g, "jump"), tea: keys.KeyT || keys.ArrowUp || keys.KeyW || pressed(g, "tea") };
    const jump = !stuck && now.jump && !before.jump;
    const sip = !stuck && now.tea && !before.tea;
    before = now;
    if (car.ready > 0) {
      const count = Math.ceil(car.ready / 0.8);
      car.ready -= dt;
      if (Math.ceil(car.ready / 0.8) !== count) g.beep(car.ready > 0 ? 330 : 660, 0.2, "triangle");
      if (car.ready <= 0) say = { t: 0.9, text: "Go!" };
    } else chase(dt, time);
    car.out -= dt;
    const speak = (text) => (say = { t: 1.6, text });
    const puff = (color, n, x, y, up) => {
      for (let i = 0; i < n; i++) bits.push({ color, x: x + rand(-40, 40), y, vx: rand(-90, 60), vy: rand(-120, -20) * up, size: rand(8, 15), t: 0.7 });
    };

    if (sip && car.boost <= 0) {
      if (car.tea) {
        car.tea--;
        car.boost = 2.2;
        speak("Tea!");
        g.beep(300, 0.5, "sawtooth", 3);
      } else {
        speak("No tea left");
        g.beep(140, 0.15);
      }
    }
    car.boost -= dt;
    const hot = car.boost > 0;
    if (hot) {
      car.vx = Math.min(1080, car.vx + 1000 * dt);
      if (Math.random() < dt * 40) puff("#f3e6cf", 1, car.x - s.len / 2, car.y - 40, 1);
    }

    // Jump again in the air and Nik jumps off the roof.
    if (jump && car.air && rider && !rider.hopped) {
      Object.assign(rider, { on: false, hopped: true, vy: Math.min(rider.vy, 0) - 380 });
      g.beep(420, 0.15, "triangle", 1.8);
    }
    if (car.air) {
      car.vy += 900 * dt;
      // The pedal you took off with does not spin you. Let go and press again to flip.
      if (!go) car.held.go = false;
      if (!back) car.held.back = false;
      const spin = (go && !car.held.go ? s.spin : 0) - (back && !car.held.back ? s.spin : 0);
      car.va = (car.va + spin * dt * 2.2) * (1 - 1.1 * dt);
      if (!spin && Math.abs(car.va) < 1.2) car.a += angle(slope(car.x + car.vx * 0.2) - car.a) * Math.min(1, dt * 3.5);
      car.a += car.va * dt;
      car.spun += car.va * dt;
      car.time += dt;
      car.x += car.vx * dt;
      car.y += car.vy * dt;
      const floor = ground(car.x);
      if (car.y >= floor) {
        const a = slope(car.x);
        const off = angle(car.a - a);
        const flat = Math.abs(off) > 1.15;
        const flips = Math.round(Math.abs(car.spun) / 6.283);
        if (!flat && flips) {
          g.score += flips * 500;
          car.gas = Math.min(100, car.gas + 20 * flips);
          speak(`${flips > 1 ? `${flips} flips` : car.spun > 0 ? "Front flip" : "Back flip"}! +${flips * 500}`);
          g.beep(520, 0.25, "triangle", 2);
        } else if (!flat && car.time > 1.1) {
          g.score += 100;
          speak("Big air! +100");
        }
        puff("#e9a27a", 10, car.x, floor + s.r, 1);
        Object.assign(car, { a: a + off, y: floor, air: false, va: 0, spun: 0, time: 0 });
        if (rider) rider.hopped = false;
        if (flat) crash(g, "You landed on the roof.");
      }
    } else {
      const a = slope(car.x);
      car.vx += ((go ? s.power * (car.gas > 0 ? 1 : 0.12) : 0) - (back ? 620 : 0) + Math.sin(a) * 420 - car.vx * 0.42) * dt;
      car.vx = clamp(car.vx, 0, hot ? 1080 : 820);
      if (go) car.gas = Math.max(0, car.gas - 4 * dt);
      const rise = Math.tan(a) * car.vx;
      if (jump) {
        Object.assign(car, { air: true, held: { go, back }, vy: Math.min(rise, 0) - 440 });
        if (rider) Object.assign(rider, { on: false, vy: car.vy * 1.15 });
        g.beep(240, 0.18, "triangle", 2.2);
      } else {
        car.x += car.vx * dt;
        const floor = ground(car.x);
        // If the ground drops away faster than the car would fall, it takes off.
        if (floor > car.y + rise * dt + 450 * dt * dt + 2.5) {
          Object.assign(car, { air: true, held: { go, back }, vy: rise });
          car.y += rise * dt;
        } else {
          car.y = floor;
          car.a += angle(slope(car.x) - car.a) * Math.min(1, dt * 14);
        }
      }
    }
    car.wheel += (car.vx * dt) / s.r;
    if (rider) bounce(dt);

    for (const t of things) {
      if (t.kind === "chai" && !t.got) {
        const y = ground(t.x) - t.up;
        const nikHas = rider && Math.hypot(t.x - rider.x, y - rider.y) < 62;
        if (!nikHas && (Math.abs(t.x - car.x) > s.len / 2 || Math.abs(y - (car.y - 45)) > 62)) continue;
        t.got = true;
        g.score += 100;
        car.boost = Math.max(car.boost, 0) + 1.3;
        speak(nikHas ? "Nik got the chai! +100" : "Chai! +100");
        g.beep(360, 0.45, "sawtooth", 2.6);
        continue;
      }
      if (t.got || Math.abs(t.x - car.x) > (t.block ? s.len / 2 - 14 : s.len / 2)) continue;
      const above = ground(t.x) - car.y;
      if (t.block ? above > (t.kind === "cactus" ? 50 : 34) : Math.abs(ground(t.x) - t.up - (car.y - 45)) > 62) continue;
      t.got = true;
      if (t.block) {
        puff(t.kind === "skull" ? "#efe7d6" : "#4f6b33", 14, t.x, ground(t.x), 2);
        if (hot) {
          g.score += 150;
          speak("Smash! +150");
          g.beep(200, 0.25, "square", 0.5);
        } else {
          car.vx *= 0.35;
          car.gas = Math.max(0, car.gas - 10);
          speak(t.kind === "skull" ? "Ouch!" : "Prickly!");
          g.beep(120, 0.3, "sawtooth", 0.5);
        }
      } else {
        g.score += 50;
        if (t.kind === "can") car.gas = Math.min(100, car.gas + 25);
        if (t.kind === "tea") car.tea = Math.min(3, car.tea + 1);
        g.beep({ can: 330, tea: 440, shoe: 660 }[t.kind], 0.1, "triangle", 1.5);
      }
    }
    if (car.gas <= 0 && car.vx < 45 && !car.air) crash(g, "Out of gas.");
    if (car.x > road.len && !car.air) {
      const won = !rival.done;
      if (won) car.wins++;
      const bonus = (won ? 1000 : 0) + Math.round(car.gas) * 5 + car.tea * 100;
      g.score += bonus;
      g.beep(520, 0.4, "triangle", 2);
      g.talk([[road.host, `${(won ? road.win : road.lose)(they())} Bonus: ${bonus}.`]], () =>
        car.n < 2 ? begin(g, car.n + 1) : g.end(`You won ${car.wins} of 3 races.`));
      return scene(g, time);
    }
    bits = bits.filter((b) => (b.t -= dt) > 0);
    for (const b of bits) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }

    scene(g, time);
    if (hot) {
      ctx.strokeStyle = "rgb(255 240 200 / 0.7)";
      ctx.lineWidth = 3;
      for (let n = 0; n < 9; n++) {
        const y = 90 + ((n * 97) % (h - 200));
        const x = w - ((time * 1900 + n * 311) % (w + 300));
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 130, y);
        ctx.stroke();
      }
    }
    g.text(`Score ${g.score}`, 18, 34, 26, "#fff");
    const ahead = car.x >= rival.x && !rival.done;
    g.text(ahead ? "1st" : "2nd", 18, 72, 34, ahead ? "#ffe04a" : "#dcc6a4");
    g.text("Gas", w - 178, 34, 20, "#fff");
    ctx.fillStyle = "#150c0a";
    ctx.fillRect(w - 128, 18, 110, 18);
    ctx.fillStyle = car.gas > 25 ? "#f0a51e" : "#e8433a";
    ctx.fillRect(w - 125, 21, 104 * (car.gas / 100), 12);
    g.text("Tea", w - 178, 70, 20, "#fff");
    for (let n = 0; n < 3; n++) {
      ctx.globalAlpha = n < car.tea ? 1 : 0.25;
      cup(ctx, w - 110 + n * 38, 66, 0.75);
    }
    ctx.globalAlpha = 1;
    // Both cars on the way from one city to the other.
    ctx.fillStyle = "#150c0a";
    ctx.fillRect(w / 2 - 130, 22, 260, 8);
    for (const [v, color] of [[rival, "#e8433a"], [car, "#f0a51e"]]) {
      ctx.fillStyle = color;
      ctx.strokeStyle = "#150c0a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(w / 2 - 130 + 260 * clamp(v.x / road.len), 26, 9, 0, 7);
      ctx.fill();
      ctx.stroke();
    }
    g.text(road.from[1], w / 2 - 134, 54, 17, "#fff");
    g.text(road.to[1], w / 2 + 134, 54, 17, "#fff", "right");
    // An arrow when the other car is off the screen.
    const rx = rival.x - (car.x - w * 0.3);
    if (rx < -60 || rx > w + 60) {
      const right = rx > 0;
      const px = right ? w - 46 : 46;
      g.draw(heads[rival.driver], px, h * 0.42, 46);
      g.text(right ? ">" : "<", px + (right ? 32 : -32), h * 0.42 + 10, 30, "#ffe04a", "center");
    }
    if (car.ready > 0) g.text(String(Math.ceil(car.ready / 0.8)), w / 2, 190, 90, "#ffe04a", "center");
    if ((quip.t -= dt) > 0) {
      ctx.font = '700 19px "Courier Prime", monospace';
      const wide = Math.min(w - 40, 600);
      const rows = g.wrap(quip.text, wide - 120);
      const tall = rows.length * 24 + 26;
      const x = (w - wide) / 2;
      ctx.fillStyle = "#dcc6a4";
      ctx.strokeStyle = "#150c0a";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(x, 150, wide, tall, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#150c0a";
      ctx.textAlign = "left";
      rows.forEach((row, n) => ctx.fillText(row, x + 104, 150 + 32 + n * 24));
      const face = { lizard, skull, cactus }[quip.host];
      g.draw(face, x + 52, 150 + tall / 2, quip.host === "cactus" ? 38 : 80);
    }
    const next = things.find((t) => t.block && !t.got && t.x > car.x && t.x - car.x < 520);
    if (car.n === 0 && next && say.t <= 0) g.text(g.touch ? "Jump!" : "Space!", w / 2, 130, 38, "#ffe04a", "center");
    if ((say.t -= dt) > 0) g.text(say.text, w / 2, 130, 38, "#ffe04a", "center");
    if (g.touch)
      for (const name in BUTTONS) {
        const [x, y] = spot(g, BUTTONS[name]);
        ctx.globalAlpha = pressed(g, name) ? 0.95 : 0.6;
        ctx.fillStyle = name === "tea" ? "#3f8f86" : "#8f2412";
        ctx.strokeStyle = "#150c0a";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(x, y, 58, 0, 7);
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha = 1;
        g.text(BUTTONS[name].text, x, y + 8, 25, "#fff", "center");
      }
  },
});
