const art = Object.fromEntries(["duck", "butterfly", "bear", "skull", "creature", "room", "drape", "iv", "cart", "clippers", "stomach", "pillow"].map((n) => [n, sprite(n)]));
const docs = Object.fromEntries(Object.keys(MEMBERS).map((m) => [m, sprite(`doc-${m}`)]));
const patients = Object.fromEntries(Object.keys(MEMBERS).map((m) => [m, sprite(`patient-${m}`)]));
const SCRUBS = { nik: "#6b9a5e", quaid: "#b3b092", andrew: "#5f9f94" };
const INK = "#150c0a";

// Each cut runs from deep inside to the opening, in the body's own space.
// half is half its width. Every item needs its own tool.
const CUTS = [
  { name: "Rubber duck", img: "duck", tool: "Forceps", hint: "The duck is slippery. Forceps.", pts: [[62, 172], [62, 108], [112, 74]], half: 31, size: 36, worth: 100 },
  { name: "Butterfly", img: "butterfly", tool: "Tweezers", hint: "Careful with the wings. Tweezers.", pts: [[178, 184], [146, 146], [180, 106], [178, 62]], half: 27, size: 34, worth: 200 },
  { name: "Honey bear", img: "bear", tool: "Spoon", hint: "Honey everywhere. You want the spoon.", pts: [[262, 74], [306, 98], [306, 162], [260, 188]], half: 26, size: 27, worth: 250 },
  { name: "Skull", img: "skull", tool: "Pliers", hint: "That skull is wedged. Pliers.", pts: [[402, 66], [370, 110], [416, 150], [384, 194]], half: 24, size: 32, worth: 300 },
  { name: "Tiny creature", img: "creature", tool: "Clamp", hint: "It bites. Clamp it.", pts: [[480, 192], [538, 174], [490, 134], [538, 96], [508, 58]], half: 21, size: 32, worth: 400 },
];
const TOOLS = CUTS.map((c) => c.tool);

// Where everything sits, for wide and tall screens.
const WIDE = { size: [1000, 660], doc: [335, 118, 262], helper: [672, 118, 262], body: [180, 338, 1], pass: [612, 322], tray: [300, 596, 370, 58], tools: [836, 372, 158, 50], iv: [52, 190, 270], gas: [112, 80, 190], hold: [96, 306], clippers: [120, 622] };
const TALL = { size: [640, 1190], doc: [182, 150, 290], helper: [458, 150, 290], body: [68, 414, 0.9], pass: [520, 372], tray: [130, 686, 380, 66], tools: [30, 846, 400, 60], iv: [560, 985, 300], gas: [476, 846, 290], hold: [534, 1164], clippers: [250, 805] };
const BODY = [620, 250];

const near = ([ax, ay], [bx, by], x, y) => {
  const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
  return Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t);
};
const offPath = (cut, x, y) => Math.min(...cut.pts.slice(1).map((p, i) => near(cut.pts[i], p, x, y)));

// One line in ink with colour on top, the way the cover is drawn.
function inked(c, color, wide, pts, curve) {
  for (const [ink, w] of [[INK, wide + 5], [color, wide]]) {
    c.strokeStyle = ink;
    c.lineWidth = w;
    c.beginPath();
    if (curve) {
      c.moveTo(...pts[0]);
      c.quadraticCurveTo(...pts[1], ...pts[2]);
    } else pts.forEach((p) => c.lineTo(...p));
    c.stroke();
  }
}
function blob(c, color, ...shapes) {
  c.fillStyle = color;
  c.strokeStyle = INK;
  c.lineWidth = 3;
  for (const s of shapes) {
    c.beginPath();
    c.ellipse(...s, 0, 7);
    c.fill();
    c.stroke();
  }
}

// Tools point down with the tip at 0,0 and the handle at 0,-96.
const DRAW_TOOL = {
  Forceps(c, shut) {
    for (const d of [-1, 1]) {
      inked(c, "#cfd8d8", 5, [[d * (shut ? 2 : 9), 0], [d * 5, -40], [-d * 9, -82]]);
      blob(c, "#cfd8d8", [-d * 13, -92, 9, 9, 0]);
      blob(c, "#7d2f28", [-d * 13, -92, 4, 4, 0]);
    }
  },
  Tweezers(c, shut) {
    for (const d of [-1, 1]) inked(c, "#e8edf0", 5, [[d * (shut ? 1 : 7), 0], [d * 7, -50], [0, -98]]);
  },
  Spoon(c) {
    inked(c, "#d8b04a", 6, [[0, -14], [0, -98]]);
    blob(c, "#d8b04a", [0, 0, 12, 17, 0]);
    blob(c, "#f3da8c", [-2, -1, 6, 10, 0]);
  },
  Pliers(c, shut) {
    for (const d of [-1, 1]) {
      inked(c, "#97a3a6", 9, [[d * (shut ? 4 : 10), 0], [d * 5, -34]]);
      inked(c, "#c8343f", 8, [[-d * 3, -38], [-d * 13, -68], [-d * 8, -98]]);
    }
    blob(c, "#97a3a6", [0, -36, 9, 9, 0]);
  },
  Clamp(c, shut) {
    for (const d of [-1, 1]) {
      inked(c, "#b9c4c4", 6, [[d * (shut ? 2 : 10), 2], [d * 7, -30], [-d * 6, -80]]);
      blob(c, "#e9ab45", [-d * 11, -92, 10, 8, 0]);
    }
    inked(c, "#b9c4c4", 4, [[-9, -70], [9, -70]]);
  },
};
function tool(c, name, x, y, turn, shut, k = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(k, k);
  DRAW_TOOL[name](c, shut);
  c.restore();
}

// The open body: skin, ribs and organs with ink hatching. Drawn once.
let inside;
function body() {
  if (inside) return inside;
  const c = Object.assign(document.createElement("canvas"), { width: BODY[0] * 2, height: BODY[1] * 2 });
  const x = c.getContext("2d");
  x.scale(2, 2);
  x.lineCap = x.lineJoin = "round";
  let seed = 7;
  const rnd = (a, b) => a + (((seed = (seed * 16807) % 2147483647) % 1000) / 1000) * (b - a);
  const hatch = (n, [x0, y0, x1, y1], color, lean, long) => {
    x.strokeStyle = color;
    for (let i = 0; i < n; i++) {
      const a = rnd(x0, x1);
      const b = rnd(y0, y1);
      const l = rnd(long * 0.4, long);
      x.lineWidth = rnd(0.8, 2.2);
      x.beginPath();
      x.moveTo(a, b);
      x.quadraticCurveTo(a + l / 2, b + rnd(-3, 3), a + l * Math.cos(lean), b + l * Math.sin(lean));
      x.stroke();
    }
  };
  const shape = (color, draw, marks) => {
    x.beginPath();
    draw();
    x.closePath();
    x.fillStyle = color;
    x.fill();
    if (marks) {
      x.save();
      x.clip();
      marks();
      x.restore();
      x.beginPath();
      draw();
      x.closePath();
    }
    x.strokeStyle = INK;
    x.lineWidth = 3.5;
    x.stroke();
  };
  // Skin, then the opening.
  shape("#e8a37c", () => x.roundRect(4, 4, 612, 242, 60), () => {
    hatch(150, [4, 4, 616, 246], "#8a4a30", 0.25, 16);
    hatch(40, [4, 200, 616, 246], "#c4764f", 0, 40);
  });
  shape("#7a1a1c", () => x.roundRect(22, 20, 576, 210, 48), () => {
    hatch(260, [22, 20, 600, 230], "#3a0a0d", 0.9, 20);
    hatch(70, [22, 20, 600, 230], "#b8322c", 0.9, 14);
    // Lungs and ribs.
    for (const [cy, r] of [[74, 1], [178, -1]])
      shape("#e58a9b", () => x.ellipse(128, cy, 100, 48, 0.06 * r, 0, 7), () => {
        hatch(70, [30, cy - 50, 230, cy + 50], "#8c3550", 0.2, 22);
        hatch(26, [30, cy - 50, 230, cy], "#f7c3c4", 0.2, 26);
      });
    for (let n = 0; n < 5; n++)
      for (const [y0, y1, bend] of [[16, 62, 10], [234, 190, 10]]) inked(x, "#efe2c4", 8, [[40 + n * 40, y0], [40 + n * 40 + bend, (y0 + y1) / 2], [52 + n * 40, y1]], true);
    // Liver, guts, and the stomach from the poster on the wall.
    shape("#8e3b2a", () => {
      x.moveTo(262, 40);
      x.quadraticCurveTo(350, 14, 446, 44);
      x.quadraticCurveTo(452, 96, 384, 112);
      x.quadraticCurveTo(310, 128, 258, 92);
    }, () => {
      hatch(90, [255, 20, 450, 120], "#4a1812", 0.5, 20);
      hatch(20, [270, 28, 430, 60], "#c86a4a", 0.1, 24);
    });
    const gut = [];
    for (let n = 0; n < 6; n++) gut.push([n % 2 ? 588 : 446, 52 + n * 30], [n % 2 ? 446 : 588, 52 + n * 30]);
    for (const [color, wide] of [[INK, 30], ["#ef8f86", 25], ["#f7b7a6", 7]]) {
      x.strokeStyle = color;
      x.lineWidth = wide;
      x.beginPath();
      x.moveTo(...gut[0]);
      for (let n = 1; n < gut.length; n++) x.lineTo(...gut[n]);
      x.stroke();
    }
    hatch(110, [436, 40, 600, 220], "#7d2f33", 1.4, 11);
    const st = art.stomach;
    if (st.naturalWidth) {
      x.save();
      x.translate(342, 166);
      x.rotate(-0.5);
      x.drawImage(st, -48, -78, 96, (96 * st.naturalHeight) / st.naturalWidth);
      x.restore();
    }
  });
  // The cuts.
  for (const cut of CUTS) {
    for (const [wide, color] of [[cut.half * 2 + 13, INK], [cut.half * 2 + 8, "#f0b08e"], [cut.half * 2, INK], [cut.half * 2 - 4, "#470d10"]]) {
      x.beginPath();
      cut.pts.forEach((p) => x.lineTo(...p));
      x.lineWidth = wide;
      x.strokeStyle = color;
      x.stroke();
    }
    x.save();
    x.setLineDash([3, 9]);
    x.lineWidth = cut.half * 2 - 14;
    x.strokeStyle = "rgb(150 34 34 / 0.55)";
    x.beginPath();
    cut.pts.forEach((p) => x.lineTo(...p));
    x.lineCap = "butt";
    x.stroke();
    x.restore();
    const [ex, ey] = cut.pts.at(-1);
    x.setLineDash([5, 6]);
    x.lineWidth = 3;
    x.strokeStyle = "#ffe04a";
    x.beginPath();
    x.arc(ex, ey, cut.half * 0.7, 0, 7);
    x.stroke();
    x.setLineDash([]);
  }
  // Steel holding it all open.
  for (const px of [230, 330, 455]) for (const [y0, y1] of [[2, 26], [248, 224]]) inked(x, "#b9c4c4", 9, [[px, y0], [px, y1]]);
  if (art.stomach.naturalWidth) inside = c;
  return c;
}

// The elbow bends toward out, to keep it off people's faces.
function arm(c, from, to, scrub, out) {
  const mx = (from[0] + to[0]) / 2;
  const my = (from[1] + to[1]) / 2;
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  const side = [(to[1] - from[1]) / long, (from[0] - to[0]) / long];
  const reach = Math.max(18, 95 - long * 0.25) * (side[0] * out[0] + side[1] * out[1] < 0 ? -1 : 1);
  const elbow = [mx + side[0] * reach, my + side[1] * reach];
  const cuff = [from[0] + (elbow[0] - from[0]) * 0.8, from[1] + (elbow[1] - from[1]) * 0.8];
  c.lineCap = c.lineJoin = "round";
  inked(c, "#eda578", 25, [cuff, elbow, to]);
  inked(c, scrub, 46, [from, cuff]);
  // No ink at the shoulder, so the sleeve joins the scrubs.
  c.fillStyle = scrub;
  c.beginPath();
  c.arc(...from, 26, 0, 7);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2;
  for (let n = 1; n < 6; n++) {
    const t = n / 6;
    const a = [from[0] + (cuff[0] - from[0]) * t, from[1] + (cuff[1] - from[1]) * t];
    const b = [elbow[0] + (to[0] - elbow[0]) * t, elbow[1] + (to[1] - elbow[1]) * t];
    c.beginPath();
    c.moveTo(a[0] - 13, a[1] - 5);
    c.quadraticCurveTo(a[0] - 2, a[1] + 5, a[0] + 9, a[1] + 1);
    c.moveTo(b[0] - 6, b[1] + 2);
    c.lineTo(b[0] + 5, b[1] + 6);
    c.stroke();
  }
}
function glove(c, x, y, turn) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  for (const dx of [-13, -4, 5]) inked(c, "#f1ece0", 8, [[dx, -4], [dx + 3, 17]]);
  blob(c, "#f1ece0", [0, -8, 19, 17, 0]);
  inked(c, "#f1ece0", 8, [[15, -8], [15, 12]]);
  inked(c, "#7fb0ab", 7, [[-14, -24], [14, -24]]);
  c.restore();
}

let s;
const L = (g) => (g.h > g.w ? TALL : WIDE);
const TURN = 0.35;
// Fit the scene to the screen: scale and top left corner.
function view(g) {
  const [vw, vh] = L(g).size;
  const k = Math.min(g.w / vw, g.h / vh);
  return { k, ox: (g.w - vw * k) / 2, oy: (g.h - vh * k) / 2 };
}

function ask(g, name) {
  if (s.held || s.tool === name || s.ask?.name === name) return;
  s.ask = { name, t: 0 };
  s.doc = { text: `${name}!`, t: 1.4 };
  s.helper = { text: `${name}. Here.`, t: 1.8 };
  g.beep(420, 0.08, "triangle", 1.3);
}
// The gas fills for as long as you hold it.
function gas(g, dt) {
  if (s.gas >= 1) {
    if (s.puff > 0) s.helper = { text: "That is plenty.", t: 1.6 };
    s.puff = 0;
    return;
  }
  if (s.puff <= 0) s.helper = { text: "Sweet dreams.", t: 1.4 };
  if (s.puff < 0.1) {
    s.puff = 0.3;
    g.beep(150 + s.gas * 160, 0.3, "sine", 1.2);
  }
  s.gas = Math.min(1, s.gas + dt * 0.45);
}
const gasBox = (at) => {
  const [ix, iy, ih] = at.iv;
  const left = Math.min(ix - 48, at.gas[0] - 12, at.hold[0] - 66);
  const top = Math.min(iy - ih / 2, at.gas[1] - 30);
  return [left, top, Math.max(ix + 48, at.gas[0] + 34, at.hold[0] + 66) - left, at.hold[1] + 26 - top];
};

function scene(g, time) {
  const { ctx, w, h } = g;
  const at = L(g);
  const [vw] = at.size;
  const { k, ox, oy } = view(g);
  // The cover's room, filling the screen.
  const r = art.room;
  if (r.naturalWidth) {
    const q = Math.max(w / r.naturalWidth, h / r.naturalHeight);
    const rw = r.naturalWidth * q;
    const rh = r.naturalHeight * q;
    ctx.drawImage(r, (w - rw) * (h > w ? 0.34 : 0.5), (h - rh) * 0.35, rw, rh);
  }
  ctx.save();
  ctx.translate(ox + (s.zap ? rand(-6, 6) : 0), oy + (s.zap ? rand(-6, 6) : 0));
  ctx.scale(k, k);
  ctx.lineCap = ctx.lineJoin = "round";
  const [bx, by, bk] = at.body;
  const [jx, jy] = s.sway;

  // The two standing behind the table.
  const people = [[s.doctor, at.doc], [s.assistant, at.helper]];
  for (const [who, [x, y, wide]] of people) {
    const img = docs[who];
    if (img.naturalWidth) g.draw(img, x, y + (wide * img.naturalHeight) / img.naturalWidth / 2 + Math.sin(time * 1.6 + x) * 2, wide);
  }

  // Table, pillow, patient, drape.
  ctx.save();
  ctx.translate(bx, by);
  ctx.scale(bk, bk);
  ctx.fillStyle = "#e3c52c";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.fillRect(190, 250, 260, 90);
  ctx.strokeRect(190, 250, 260, 90);
  g.draw(art.pillow, -46, 196, 300);
  const nod = s.gas < 0.4 ? Math.sin(time * 9) * (0.4 - s.gas) * 0.5 : Math.sin(time * 1.3) * 0.015;
  g.draw(patients[s.patient], -62 + jx, 116 + jy, 200, nod);
  ctx.translate(jx, jy);
  ctx.beginPath();
  ctx.moveTo(-8, 20);
  ctx.quadraticCurveTo(80, -20, 310, -12);
  ctx.quadraticCurveTo(560, -20, 652, 14);
  ctx.lineTo(664, 292);
  for (let n = 0; n <= 8; n++) ctx.quadraticCurveTo(664 - n * 84 + 42, 318 - (n % 2) * 12, 664 - n * 84 - 0, 296);
  ctx.closePath();
  const d = art.drape;
  ctx.fillStyle = d.naturalWidth ? (d.fill ||= ctx.createPattern(d, "repeat")) : "#5f9f94";
  ctx.fill();
  ctx.stroke();
  ctx.drawImage(body(), 0, 0, ...BODY);
  // The heart keeps time, and speeds up when the gas runs low.
  const beat = Math.max(0, Math.sin(time * (s.gas < 0.4 ? 13 : 6))) ** 6;
  ctx.save();
  ctx.translate(226, 126);
  ctx.scale(1 + beat * 0.16, 1 + beat * 0.16);
  inked(ctx, "#5b7fc0", 7, [[4, -14], [12, -30]]);
  inked(ctx, "#d6403a", 7, [[-6, -14], [-8, -30]]);
  ctx.fillStyle = "#d6403a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.bezierCurveTo(-30, 4, -20, -24, 0, -12);
  ctx.bezierCurveTo(20, -24, 30, 4, 0, 22);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();
  for (const i of s.items) if (!i.done && !i.free) g.draw(art[i.cut.img], i.x, i.y, i.cut.size, i === s.held ? Math.sin(time * 9) * 0.1 : 0);
  if (s.zap) {
    ctx.strokeStyle = "#ffe04a";
    ctx.lineWidth = 6;
    for (let n = 0; n < 5; n++) {
      ctx.beginPath();
      for (let q = 0; q < 7; q++) ctx.lineTo(-30 + q * 105 + rand(-20, 20), 120 + rand(-90, 90));
      ctx.stroke();
    }
  }
  ctx.restore();

  // The lamp is on.
  ctx.fillStyle = `rgb(255 250 205 / ${s.zap ? rand(0, 0.35) : 0.1})`;
  ctx.beginPath();
  ctx.moveTo(bx + 190, by - 200);
  ctx.lineTo(bx + 330, by - 200);
  ctx.lineTo(bx + 600 * bk, by + 240 * bk);
  ctx.lineTo(bx + 10, by + 240 * bk);
  ctx.fill();

  // Clippers on the floor, still plugged in.
  const [cx, cy] = at.clippers;
  inked(ctx, "#d8b92c", 5, [[cx + 60, cy], [cx + 130, cy + 30], [cx + 190, cy + 4]], true);
  g.draw(art.clippers, cx, cy, 120, s.zap ? rand(-0.1, 0.1) : 0);
  if (s.zap) g.text("BZZZT!", cx, cy - 26, 26, "#ffe04a", "center");

  const [tx, ty, tw, th] = at.tray;
  ctx.fillStyle = "#cfd6d3";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(tx, ty, tw, th, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#97a3a6";
  ctx.beginPath();
  ctx.roundRect(tx + 9, ty + 9, tw - 18, th - 18, 9);
  ctx.fill();
  s.items.forEach((i, n) => i.done && g.draw(art[i.cut.img], tx + 44 + n * (tw - 88) / 4, ty + th / 2, 44));
  if (!s.items.some((i) => i.done)) g.text("Tray", tx + tw / 2, ty + th / 2 + 7, 22, "#dcc6a4", "center");

  // The yellow trolley and its tools.
  const [ux, uy, uw, uh] = at.tools;
  g.draw(art.cart, ux + uw / 2, uy - 4, uw * 1.3);
  TOOLS.forEach((name, n) => {
    const y = uy + 22 + n * (uh + 3);
    const mine = s.tool === name || s.ask?.name === name;
    ctx.fillStyle = mine ? "#f0a51e" : "#ead94a";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(ux, y, uw, uh, 8);
    ctx.fill();
    ctx.stroke();
    if (!mine) tool(ctx, name, ux + 62, y + uh / 2, -Math.PI / 2, false, 0.52);
    ctx.font = '700 17px "Courier Prime", monospace';
    ctx.textAlign = "left";
    ctx.fillStyle = INK;
    ctx.fillText(name, ux + (mine ? 14 : 72), y + uh / 2 + 6);
  });

  // Drip and gas gauge.
  const [ix, iy, ih] = at.iv;
  if (art.iv.naturalWidth) g.draw(art.iv, ix, iy, (ih * art.iv.naturalWidth) / art.iv.naturalHeight, s.puff > 0 ? Math.sin(time * 30) * 0.03 : 0);
  const [gx, gy, gh] = at.gas;
  ctx.fillStyle = INK;
  ctx.fillRect(gx - 3, gy - 3, 26, gh + 6);
  ctx.fillStyle = s.gas < 0.4 && Math.sin(time * 10) > 0 ? "#ffe04a" : s.gas < 0.4 ? "#e8433a" : "#4d9bd6";
  ctx.fillRect(gx, gy + gh * (1 - s.gas), 20, gh * s.gas);
  ctx.fillStyle = "#fff";
  ctx.fillRect(gx - 6, gy + gh * 0.6, 32, 3);
  g.text("Gas", gx + 10, gy - 12, 20, "#fff", "center");
  // What to press: the G key, or a finger.
  const [hx, hy] = at.hold;
  const low = s.gas < 0.4;
  const grow = low ? 1 + Math.sin(time * 10) * 0.06 : 1;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.scale(grow, grow);
  ctx.fillStyle = s.puff > 0 ? "#4d9bd6" : low ? "#ffe04a" : "#ead94a";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-62, -21, 124, 42, 10);
  ctx.fill();
  ctx.stroke();
  ctx.font = '700 20px "Courier Prime", monospace';
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.fillText("Hold", g.touch ? 14 : -20, 7);
  if (g.touch) {
    // A fingertip.
    ctx.lineWidth = 3;
    ctx.fillStyle = "#f1ece0";
    ctx.beginPath();
    ctx.roundRect(-42, -9, 14, 26, 7);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-35, -4, 13, Math.PI, 0);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#f6efdc";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(18, -15, 32, 28, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillText("G", 34, 6);
  }
  ctx.restore();
  if (s.gas > 0.4) for (let n = 0; n < 3; n++) g.text("z", bx - 90 + n * 16 + Math.sin(time * 2 + n) * 5, by + 40 - ((time * 22 + n * 24) % 72), 20 + n * 5, "#fff");

  // The assistant holds the tool out until you take it.
  const [px, py] = at.pass;
  if (s.ask) {
    const t = clamp(s.ask.t / 0.5);
    const from = [at.helper[0] - at.helper[2] * 0.33, at.helper[1] + at.helper[2] * 0.6];
    const to = [ux + 20 + (px - ux - 20) * t, uy + (py - uy) * t];
    arm(ctx, from, [to[0], to[1] - 96], SCRUBS[s.assistant], [-0.4, 1]);
    tool(ctx, s.ask.name, ...to, 0, false);
    glove(ctx, to[0], to[1] - 92, 0);
    if (t === 1) {
      ctx.setLineDash([7, 8]);
      ctx.strokeStyle = "#ffe04a";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(px, py - 10, 40 + Math.sin(time * 6) * 4, 0, 7);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // The operator's arm follows your hand.
  const { x, y } = s.hand;
  const grip = [x + 96 * Math.sin(TURN), y - 96 * Math.cos(TURN)];
  arm(ctx, [at.doc[0] + at.doc[2] * 0.34, at.doc[1] + at.doc[2] * 0.58], grip, SCRUBS[s.doctor], [1, 0.4]);
  if (s.held?.free) g.draw(art[s.held.cut.img], x, y + 6, s.held.cut.size * 1.25, Math.sin(time * 9) * 0.1);
  if (s.tool) tool(ctx, s.tool, x, y, TURN, Boolean(s.held));
  glove(ctx, ...grip, TURN);

  // Speech.
  people.forEach(([, [x0, y0]], n) => {
    const say = n ? s.helper : s.doc;
    if (!(say.t > 0)) return;
    ctx.font = '700 19px "Courier Prime", monospace';
    const wide = ctx.measureText(say.text).width + 28;
    const left = clamp(x0 - wide / 2 + (n ? 40 : -40), 6, vw - wide - 6);
    ctx.fillStyle = "#f6efdc";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(left, y0 - 46, wide, 38, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = "left";
    ctx.fillText(say.text, left + 14, y0 - 21);
  });
  ctx.restore();

  g.text(`Score ${g.score}`, 18, 34, 26, "#fff");
  g.text(`Shocks ${s.shocks} of 3`, w - 18, 34, 24, s.shocks ? "#ffe04a" : "#fff", "right");
}

game({
  id: "biopsy",
  cast: Object.fromEntries(Object.entries(MEMBERS).map(([m, name]) => [m, { name }])),
  start(g, pick) {
    const all = Object.keys(MEMBERS);
    if (pick.patient === pick.doctor) pick.patient = all.find((m) => m !== pick.doctor);
    const assistant = all.find((m) => m !== pick.doctor && m !== pick.patient);
    s = {
      ...pick, assistant, shocks: 0, zap: 0, time: 0, gas: 1, puff: 0, sway: [0, 0], tool: null, ask: null, held: null, lock: false,
      hand: g.h > g.w ? { x: 180, y: 640 } : { x: 420, y: 330 }, doc: { t: 0 }, helper: { t: 0 },
      items: CUTS.map((cut) => ({ cut, x: cut.pts[0][0], y: cut.pts[0][1], free: false, done: false })),
    };
    g.talk([
      [assistant, `${MEMBERS[pick.patient]} swallowed half the studio. It all has to come out.`],
      [assistant, "Ask me for a tool, then take it out of my hand. Everything in there needs a different one."],
      [assistant, `${g.touch ? "Hold your finger on the drip" : "Hold G, or hold the mouse on the drip,"} to fill up the gas. Let it run low and the patient starts to dance.`],
    ], () => (s.helper = { text: CUTS[0].hint, t: 5 }));
  },
  still: (g, dt, time) => scene(g, time),
  frame(g, dt, time) {
    const { pointer, keys } = g;
    const at = L(g);
    s.time += dt;
    s.zap = Math.max(0, s.zap - dt);
    s.puff -= dt;
    s.doc.t -= dt;
    s.helper.t -= dt;
    if (s.ask) s.ask.t += dt;

    // As the gas wears off, the body moves more and more.
    const before = s.gas;
    s.gas = Math.max(0, s.gas - dt / 26);
    if (before >= 0.4 && s.gas < 0.4) {
      s.helper = { text: `${MEMBERS[s.patient]} is moving! Hold ${g.touch ? "the drip" : "G"}!`, t: 3 };
      g.beep(700, 0.3, "square", 0.8);
    }
    const amp = s.gas < 0.4 ? ((0.4 - s.gas) / 0.4) * 16 : 0;
    s.sway = [Math.sin(time * 5.2) * amp, Math.cos(time * 7.1) * amp * 0.6];

    const { k, ox, oy } = view(g);
    const toScene = (p) => ({ x: (p.x - ox) / k, y: (p.y - oy) / k });
    const mouse = toScene(pointer);
    const within = (p, [x, y, w, h]) => p.x > x && p.x < x + w && p.y > y && p.y < y + h;
    const inBox = (...box) => within(mouse, box);
    // One finger can hold the gas while another works.
    const box = gasBox(at);
    const fingers = [...g.fingers.values()].map(toScene);
    const worker = g.touch ? fingers.find((f) => !within(f, box)) : mouse;
    if (keys.KeyG || (!s.held || g.touch) && fingers.some((f) => within(f, box))) gas(g, dt);
    const [ux, uy, uw, uh] = at.tools;
    let busy = false;
    if (g.hit && pointer.used) {
      TOOLS.forEach((name, n) => {
        if (inBox(ux, uy + 22 + n * (uh + 3), uw, uh)) {
          ask(g, name);
          busy = true;
        }
      });
      if (!g.touch && within(mouse, box)) busy = true;
      if (!s.held) s.lock = busy;
    }
    TOOLS.forEach((name, n) => keys[`Digit${n + 1}`] && ask(g, name));

    if (pointer.used) {
      // On a phone the tip sits above the finger, so you can see it.
      if (!g.touch) s.hand = mouse;
      else if (worker && !s.lock) s.hand = { x: worker.x, y: worker.y - 54 };
    } else {
      const v = 150 * dt;
      s.hand.x = clamp(s.hand.x + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * v, 0, at.size[0]);
      s.hand.y = clamp(s.hand.y + ((keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0)) * v, 0, at.size[1]);
    }
    const grab = (g.touch ? Boolean(worker) : pointer.down) || keys.Space;
    if (!grab) s.lock = false;

    if (s.ask?.t > 0.5 && !s.held && Math.hypot(s.hand.x - at.pass[0], s.hand.y - at.pass[1]) < 52) {
      s.tool = s.ask.name;
      s.ask = null;
      s.lock = grab;
      g.beep(620, 0.1, "triangle", 1.4);
    }

    // The tool tip in the body's own space, which moves when the patient does.
    const [bx, by, bk] = at.body;
    const x = (s.hand.x - bx) / bk - s.sway[0];
    const y = (s.hand.y - by) / bk - s.sway[1];
    if (!s.held && grab && !s.lock && !s.zap) {
      const i = s.items.find((q) => !q.done && Math.hypot(q.x - x, q.y - y) < 30);
      if (i && i.cut.tool === s.tool) s.held = i;
      else if (i) {
        s.lock = true;
        s.helper = { text: i.cut.hint, t: 3 };
        g.beep(160, 0.12);
      }
      if (s.held) s.grip = { x: i.x - x, y: i.y - y };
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
          s.helper = { text: "Got it. In the tray!", t: 2 };
          g.beep(700, 0.08, "triangle");
        } else if (offPath(cut, i.x, i.y) > cut.half - 9) {
          s.shocks++;
          s.zap = 0.7;
          [i.x, i.y] = cut.pts[0];
          s.held = null;
          s.lock = true;
          s.helper = { text: ["Watch the sides!", "Steady!", "That is three."][s.shocks - 1], t: 2 };
          g.beep(140, 0.6, "sawtooth", 0.7);
        }
      }
    }
    if (!grab && s.held) {
      const i = s.held;
      const [tx, ty, tw, th] = at.tray;
      if (i.free && s.hand.x > tx - 14 && s.hand.x < tx + tw + 14 && s.hand.y > ty - 24 && s.hand.y < ty + th + 40) {
        i.done = true;
        const pts = i.cut.worth + Math.max(0, 90 - Math.floor(s.time)) * 2;
        g.score += pts;
        const next = s.items.find((q) => !q.done);
        s.doc = { text: `${i.cut.name}! +${pts}`, t: 2 };
        if (next) s.helper = { text: next.cut.hint, t: 5 };
        g.beep(520, 0.25, "triangle", 1.8);
      } else {
        // Let go anywhere else and it slips back in.
        [i.x, i.y] = i.cut.pts[0];
        i.free = false;
      }
      s.held = null;
    }

    scene(g, time);
    if (s.shocks >= 3 && s.zap < 0.1) g.end(`${MEMBERS[s.patient]} woke up.`);
    else if (s.items.every((i) => i.done)) {
      g.score += (3 - s.shocks) * 200;
      g.end(`${MEMBERS[s.patient]} will live.`);
    }
  },
});
