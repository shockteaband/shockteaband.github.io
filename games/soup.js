const pic = Object.fromEntries(["tub", "bowl", "duck", "bear", "butterfly", "spider", "skull", "creature", "orb", "fossil", "desert-skull"].map((n) => [n, sprite(n)]));
// way is the side the drawing faces.
const EATERS = {
  orb: { w: 1.75, way: 1 },
  fossil: { w: 1.6, way: -1 },
  creature: { w: 2, way: -1 },
};
// Left half of the maze plus the middle column. # noodle, . eyeball, o honey,
// = pen door, _ empty. The right half is a mirror.
const HALF = [
  "##########",
  "#........#",
  "#o##.###.#",
  "#.........",
  "#.##.#.###",
  "#....#...#",
  "####.###.#",
  "####.#....",
  "####.#.##=",
  "____.__#__",
  "####.#.###",
  "####.#....",
  "####.#.###",
  "#........#",
  "#.##.###.#",
  "#o.#......",
  "##.#.#.###",
  "#....#...#",
  "#.######.#",
  "#.........",
  "##########",
];
const MAZE = HALF.map((r) => r + [...r.slice(0, 9)].reverse().join(""));
const COLS = 19;
const ROWS = MAZE.length;
const cell = (i, j) => MAZE[j]?.[(i + COLS) % COLS] ?? "#";
const open = (i, j) => !"#=".includes(cell(i, j));
const DIRS = [[0, -1], [-1, 0], [0, 1], [1, 0]];
const DOOR = [9, 7];
const PEN = [9, 9];
// aim picks the square each one heads for.
const HUNTERS = [
  { img: "spider", w: 1.9, wait: 0, corner: [17, 1], aim: (p) => [p.i, p.j] },
  { img: "butterfly", w: 1.6, wait: 4, corner: [1, 1], aim: (p) => [p.i + p.dir[0] * 4, p.j + p.dir[1] * 4] },
  { img: "skull", w: 1.4, wait: 9, corner: [17, 19], aim: (p, me) => (Math.hypot(p.i - me.i, p.j - me.j) > 6 ? [p.i, p.j] : me.corner) },
  { img: "desert-skull", w: 1.4, wait: 14, corner: [1, 19], aim: () => [rand(0, COLS), rand(0, ROWS)] },
];

let s;

function place() {
  s.me = { i: 9, j: 15, dir: [-1, 0], want: [-1, 0], t: 0, moving: true };
  s.others = HUNTERS.map((h, n) => ({ ...h, i: DOOR[0], j: DOOR[1], x: PEN[0] + (n - 1.5) * 0.7, y: PEN[1], dir: [-1, 0], t: 0, mode: "pen" }));
  s.honey = 0;
  s.ready = 1.6;
  s.clock = 0;
}
function fill() {
  s.eyes = new Map();
  MAZE.forEach((row, j) => [...row].forEach((c, i) => {
    if (c === "." || c === "o") s.eyes.set(j * COLS + i, c);
  }));
  s.eyes.delete(15 * COLS + 9);
  s.total = s.eyes.size;
  s.duck = null;
  s.ducks = 0;
  place();
}

// Walk along the squares, asking for a direction at each one.
function walk(e, dist, choose) {
  while (dist > 0) {
    if (e.t === 0) {
      const d = choose(e);
      if (!d) return (e.moving = false);
      e.dir = d;
    }
    e.moving = true;
    const step = Math.min(dist, 1 - e.t);
    e.t += step;
    dist -= step;
    if (e.t > 0.9999) {
      e.i = (e.i + e.dir[0] + COLS) % COLS;
      e.j += e.dir[1];
      e.t = 0;
    }
  }
}
const at = (e) => [e.i + e.dir[0] * e.t, e.j + e.dir[1] * e.t];

function hunt(o) {
  const [ti, tj] = s.honey > 0 ? [rand(0, COLS), rand(0, ROWS)] : s.clock % 27 < 6 ? o.corner : o.aim(s.me, o);
  const ways = DIRS.filter(([x, y]) => open(o.i + x, o.j + y) && !(x === -o.dir[0] && y === -o.dir[1]));
  if (!ways.length) return [-o.dir[0], -o.dir[1]];
  return ways.reduce((a, b) => (Math.hypot(o.i + b[0] - ti, o.j + b[1] - tj) < Math.hypot(o.i + a[0] - ti, o.j + a[1] - tj) ? b : a));
}

function eye(ctx, x, y, r, look) {
  const dot = (color, dx, size) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + Math.cos(look) * r * dx, y + Math.sin(look) * r * dx, r * size, 0, 7);
    ctx.fill();
  };
  dot("#150c0a", 0, 1.18);
  dot("#f3c6cb", 0, 0.95);
  dot("#f6efdc", 0.18, 0.74);
  dot("#150c0a", 0.34, 0.42);
}

function broth(g, time) {
  const { ctx, w, h } = g;
  ctx.fillStyle = "#d9500f";
  ctx.fillRect(0, 0, w, h);
  ctx.lineCap = "round";
  for (let n = 0; n < h / 26; n++) {
    ctx.strokeStyle = n % 3 ? "#b83c08" : "#f07a22";
    ctx.lineWidth = n % 3 ? 3 : 5;
    ctx.beginPath();
    for (let x = -20; x <= w + 20; x += 22) ctx.lineTo(x, n * 26 + Math.sin(x / 60 + time * 0.9 + n * 1.7) * 9);
    ctx.stroke();
  }
}

// Draw the noodles once per size.
let noodles;
function maze(g, size) {
  const px = Math.round(size * g.unit * Math.min(devicePixelRatio || 1, 2));
  if (noodles?.px === px) return noodles;
  const c = Object.assign(document.createElement("canvas"), { width: px * COLS, height: px * ROWS, px });
  const x = c.getContext("2d");
  x.scale(px, px);
  x.translate(0.5, 0.5);
  x.lineCap = x.lineJoin = "round";
  const wall = (i, j) => i >= 0 && i < COLS && MAZE[j]?.[i] === "#";
  // Only edges next to open soup are drawn, so solid blocks become loops.
  const solid = (i, j, u, v) => wall(i, j) && wall(i + u, j + v);
  const edge = (i, j, u, v) => solid(i, j, u, v) && !(solid(i + v, j + u, u, v) && solid(i - v, j - u, u, v));
  const stroke = (color, wide, dy = 0) => {
    x.strokeStyle = color;
    x.lineWidth = wide;
    x.beginPath();
    for (let j = 0; j < ROWS; j++)
      for (let i = 0; i < COLS; i++) {
        if (edge(i, j, 1, 0)) {
          x.moveTo(i, j + dy);
          x.lineTo(i + 1, j + dy);
        }
        if (edge(i, j, 0, 1)) {
          x.moveTo(i, j + dy);
          x.lineTo(i, j + 1 + dy);
        }
      }
    x.stroke();
  };
  stroke("rgb(80 20 0 / 0.45)", 0.62, 0.12);
  stroke("#150c0a", 0.62);
  stroke("#c98f2a", 0.48);
  stroke("#f2c84b", 0.36, -0.03);
  stroke("#fbe7a1", 0.09, -0.1);
  return (noodles = c);
}

function board(g, time) {
  const { ctx, w, h } = g;
  const size = Math.min((h - 76) / ROWS, (w - 16) / COLS);
  const ox = (w - size * COLS) / 2;
  const oy = 62 + (h - 76 - size * ROWS) / 2;
  const X = (i) => ox + (i + 0.5) * size;
  const Y = (j) => oy + (j + 0.5) * size;
  broth(g, time);
  for (let n = 0; n < 10; n++) {
    const y = 110 + ((n * 173 + time * 12) % (h - 60));
    if (ox > 90) eye(ctx, n % 2 ? ox / 2 + Math.sin(n * 9) * ox * 0.28 : w - ox / 2 + Math.cos(n * 7) * ox * 0.28, y, 20 + (n % 4) * 5, time * 0.4 + n);
  }
  ctx.fillStyle = "rgb(120 28 0 / 0.5)";
  ctx.fillRect(ox, oy, size * COLS, size * ROWS);
  ctx.drawImage(maze(g, size), ox, oy, size * COLS, size * ROWS);
  ctx.strokeStyle = "#e8433a";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(X(8.6), Y(8));
  ctx.lineTo(X(9.4), Y(8));
  ctx.stroke();

  const [mx, my] = at(s.me);
  for (const [k, c] of s.eyes) {
    const i = k % COLS;
    const j = Math.floor(k / COLS);
    if (c === "o") g.draw(pic.bear, X(i), Y(j) + Math.sin(time * 5) * 2, size * 0.85, Math.sin(time * 4 + i) * 0.12);
    else eye(ctx, X(i), Y(j), size * 0.17, Math.atan2(my - j, mx - i));
  }
  if (s.duck) g.draw(pic.duck, X(9), Y(11) + Math.sin(time * 4) * 3, size * 1.15, Math.sin(time * 3) * 0.15);

  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, size * COLS, size * ROWS);
  ctx.clip();
  const twice = (x, fn) => {
    fn(x);
    if (x < 1) fn(x + COLS);
    if (x > COLS - 2) fn(x - COLS);
  };
  for (const o of s.others) {
    const [x, y] = o.mode === "out" ? at(o) : [o.x, o.y];
    const scared = s.honey > 0 && o.mode !== "home";
    twice(x, (q) => {
      if (o.mode === "home") {
        eye(ctx, X(q) - 7, Y(y), 8, time * 6);
        eye(ctx, X(q) + 7, Y(y), 8, time * 6);
        return;
      }
      if (scared) {
        ctx.fillStyle = s.honey < 2 && Math.sin(time * 16) > 0 ? "#f6efdc" : "#f0a51e";
        ctx.strokeStyle = "#150c0a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let n = 0; n <= 20; n++) {
          const a = (n / 20) * 6.283;
          const r = size * (0.72 + Math.sin(a * 4 + time * 5) * 0.06);
          ctx.lineTo(X(q) + Math.cos(a) * r, Y(y) + Math.sin(a) * r);
        }
        ctx.fill();
        ctx.stroke();
      }
      g.draw(pic[o.img], X(q), Y(y) + Math.sin(time * 9 + o.wait) * 1.5, size * o.w * (scared ? 0.75 : 1), Math.sin(time * 7 + o.wait) * 0.12, o.dir[0] < 0 ? -1 : 1);
    });
  }
  const { w: wide, way } = EATERS[s.eater];
  const gone = s.dying > 0 ? s.dying / 1.2 : 1;
  const chomp = s.me.moving && !s.dying ? Math.abs(Math.sin(time * 14)) * 0.14 : 0;
  const [dx, dy] = s.me.dir;
  if (dx) s.face = dx;
  twice(mx, (q) => {
    ctx.save();
    ctx.translate(X(q), Y(my));
    ctx.rotate(dy * 0.35 * s.face + (s.dying ? (1 - gone) * 9 : 0));
    ctx.scale((1 + chomp) * gone, (1 - chomp) * gone);
    g.draw(pic[s.eater], 0, 0, size * wide, 0, s.face * way);
    ctx.restore();
  });
  ctx.restore();

  g.text(`Score ${g.score}`, 18, 40, 28, "#fff");
  g.text(`Bowl ${s.level}`, w / 2, 40, 24, "#fff", "center");
  for (let n = 0; n < s.lives; n++) g.draw(pic[s.eater], w - 34 - n * 48, 32, 42, 0, way);
  if (s.ready > 0) g.text(s.lives === 3 && s.level === 1 ? "Eat!" : "Again!", w / 2, Y(11) + 8, 30, "#ffe04a", "center");
  if ((s.say.t -= 1 / 60) > 0) g.text(s.say.text, X(s.say.i), Y(s.say.j) - 14, 26, "#ffe04a", "center");
}

// The opening: the three of them and the duck in the tub, then somebody picks
// up the soup and we fall in.
const TUB = 1600;
const INTRO = [
  ["andrew", "Is it me, or is this bath getting warmer?"],
  ["nik", "It is a hot tub. That is the whole idea."],
  ["quaid", "It is a pot. We are on a fire."],
  ["duck", "Quack."],
  ["nik", "The duck says we should eat something."],
  ["quaid", "There is soup. It is looking at me."],
];
function tub(g, time, zoom = 0, lift = 0) {
  const { ctx, w, h } = g;
  // Fit the tub and all three heads, whatever the screen shape.
  const k = Math.max(w / 1240, Math.min(h / 1500, (w / 900) * 1.2), (h - 120) / TUB) * (1 + zoom * 0.25);
  const ox = w / 2 - (h > w ? 720 : 800) * k;
  const oy = Math.min(0, h * 0.42 - 760 * k);
  const X = (x) => ox + x * k;
  const Y = (y) => oy + y * k;
  ctx.fillStyle = "#0d0f33";
  ctx.fillRect(0, 0, w, h);
  if (pic.tub.naturalWidth) ctx.drawImage(pic.tub, ox, oy, TUB * k, TUB * k);
  g.draw(pic.duck, X(769 + Math.sin(time * 0.8) * 26), Y(878 + Math.sin(time * 2.2) * 5), 58 * k, Math.sin(time * 1.7) * 0.14);
  const e = lift * lift * (3 - 2 * lift);
  const bx = X(1028) + (w / 2 - X(1028)) * e;
  const by = Y(1385) + (h * 0.42 - Y(1385)) * e;
  if (lift > 0) {
    // Quaid's arm, reaching over the side.
    const hand = [bx + 88 * k * (1 + e * 1.4), by - 26 * k * (1 + e * 1.4)];
    const from = [X(1090), Y(850)];
    ctx.lineCap = "round";
    for (const [color, wide] of [["#150c0a", 58], ["#d98d68", 50]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = wide * k;
      ctx.beginPath();
      ctx.moveTo(...from);
      ctx.quadraticCurveTo(X(1290), Y(900) + (by - Y(1385)) * 0.3, ...hand);
      ctx.stroke();
    }
    ctx.strokeStyle = "#150c0a";
    ctx.lineWidth = 2;
    for (let n = 1; n < 9; n++) {
      const t = n / 9;
      const q = (a, b, c) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c;
      const x = q(from[0], X(1290), hand[0]);
      const y = q(from[1], Y(900) + (by - Y(1385)) * 0.3, hand[1]);
      ctx.beginPath();
      ctx.moveTo(x - 9 * k, y + 5 * k);
      ctx.lineTo(x + 7 * k, y + 11 * k);
      ctx.stroke();
    }
  }
  g.draw(pic.bowl, bx, by, 190 * k * (1 + e * 1.4) * (1 + zoom ** 3 * 14), Math.sin(time * 2) * 0.05 * e);
  if (lift > 0 && !zoom)
    for (let n = 0; n < 4; n++) {
      // Fingers over the rim.
      const x = bx + (74 + n * 5) * k * (1 + e * 1.4);
      const y = by - (46 - n * 13) * k * (1 + e * 1.4);
      for (const [color, wide] of [["#150c0a", 19], ["#d98d68", 14]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = wide * k;
        ctx.beginPath();
        ctx.moveTo(x + 12 * k, y);
        ctx.lineTo(x - 26 * k, y + 4 * k);
        ctx.stroke();
      }
    }
}

game({
  id: "soup",
  cast: { nik: { name: "Nik" }, quaid: { name: "Quaid" }, andrew: { name: "Andrew" }, duck: { name: "Rubber duck", img: pic.duck, w: 150 } },
  start(g, pick) {
    s = { eater: pick.eater, level: 1, lives: 3, face: -1, dying: 0, say: { t: 0, text: "", i: 9, j: 9 }, intro: 0 };
    fill();
    g.talk(INTRO, () => (s.intro = 0.001));
  },
  still: (g, dt, time) => tub(g, time),
  frame(g, dt, time) {
    const { ctx, w, h, keys } = g;
    if (s.intro) {
      s.intro += dt;
      const zoom = clamp((s.intro - 1.5) / 1.6);
      tub(g, time, zoom, clamp(s.intro / 1.4));
      if (zoom > 0.6) {
        ctx.globalAlpha = clamp((zoom - 0.6) / 0.4);
        broth(g, time);
        ctx.globalAlpha = 1;
      }
      if (s.intro > 3.2 || g.hit || keys.Escape) s.intro = 0;
      return;
    }
    const { me } = s;

    // Steering: keys, or the direction of a swipe.
    for (const [code, d] of [["ArrowUp", 0], ["KeyW", 0], ["ArrowLeft", 1], ["KeyA", 1], ["ArrowDown", 2], ["KeyS", 2], ["ArrowRight", 3], ["KeyD", 3]]) if (keys[code]) me.want = DIRS[d];
    if (g.hit && g.pointer.down) s.swipe = g.from;
    if (g.pointer.down && s.swipe) {
      const x = g.pointer.x - s.swipe.x;
      const y = g.pointer.y - s.swipe.y;
      if (Math.hypot(x, y) > 22) {
        me.want = Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)];
        s.swipe = { x: g.pointer.x, y: g.pointer.y };
      }
    }

    if (s.dying > 0) {
      s.dying -= dt;
      board(g, time);
      if (s.dying <= 0) {
        s.dying = 0;
        if (--s.lives) place();
        else g.end(`You sank in bowl ${s.level}.`);
      }
      return;
    }
    if (s.ready > 0) {
      s.ready -= dt;
      return board(g, time);
    }
    s.clock += dt;
    s.honey = Math.max(0, s.honey - dt);

    // Turning back is allowed anywhere, other turns only on a square.
    if (me.t && me.want[0] === -me.dir[0] && me.want[1] === -me.dir[1]) {
      me.i = (me.i + me.dir[0] + COLS) % COLS;
      me.j += me.dir[1];
      me.dir = me.want;
      me.t = 1 - me.t;
    }
    const pace = Math.min(9, 6.6 + s.level * 0.3);
    walk(me, pace * dt, (e) => {
      const k = e.j * COLS + e.i;
      const got = s.eyes.get(k);
      if (got) {
        s.eyes.delete(k);
        g.score += got === "o" ? 50 : 10;
        g.beep(got === "o" ? 220 : s.eyes.size % 2 ? 330 : 390, got === "o" ? 0.4 : 0.06, "square", got === "o" ? 3 : 1.3);
        if (got === "o") {
          s.honey = Math.max(3, 7.5 - s.level * 0.6);
          s.streak = 0;
          for (const o of s.others) if (o.mode === "out" && o.t) {
            o.i = (o.i + o.dir[0] + COLS) % COLS;
            o.j += o.dir[1];
            o.dir = [-o.dir[0], -o.dir[1]];
            o.t = 1 - o.t;
          }
        }
      }
      if (open(e.i + e.want[0], e.j + e.want[1])) return e.want;
      return open(e.i + e.dir[0], e.j + e.dir[1]) ? e.dir : null;
    });
    const [mx, my] = at(me);

    if (!s.duck && s.ducks < 2 && s.eyes.size < s.total * (s.ducks ? 0.3 : 0.65)) {
      s.duck = 9;
      s.ducks++;
    }
    if (s.duck) {
      s.duck -= dt;
      if (Math.hypot(mx - 9, my - 11) < 0.7) {
        g.score += 300;
        s.duck = null;
        s.say = { t: 1.2, text: "Duck! +300", i: 9, j: 11 };
        g.beep(700, 0.25, "triangle", 0.6);
      } else if (s.duck <= 0) s.duck = null;
    }

    for (const o of s.others) {
      if (o.mode === "pen") {
        o.y = PEN[1] + Math.sin(time * 4 + o.wait) * 0.15;
        if (s.clock > o.wait * Math.max(0.3, 1.1 - s.level * 0.1)) o.mode = "leave";
      } else if (o.mode === "leave" || o.mode === "home") {
        // Straight lines through the noodles: out of the door, or back to the pen.
        const [tx, ty] = o.mode === "home" ? PEN : Math.abs(o.x - DOOR[0]) > 0.05 ? [DOOR[0], o.y] : DOOR;
        const d = Math.hypot(tx - o.x, ty - o.y);
        const step = (o.mode === "home" ? 13 : 3) * dt;
        if (d <= step) {
          [o.x, o.y] = [tx, ty];
          if (o.mode === "home") o.mode = "leave";
          else if (ty === DOOR[1]) Object.assign(o, { mode: "out", i: DOOR[0], j: DOOR[1], t: 0, dir: [Math.random() < 0.5 ? -1 : 1, 0] });
        } else {
          o.x += ((tx - o.x) / d) * step;
          o.y += ((ty - o.y) / d) * step;
        }
      } else {
        const v = pace * (s.honey > 0 ? 0.55 : Math.min(1.02, 0.7 + s.level * 0.05));
        walk(o, v * dt, hunt);
        [o.x, o.y] = at(o);
      }
      if (o.mode === "home" || o.mode === "pen" || Math.hypot(o.x - mx, o.y - my) > 0.75) continue;
      if (s.honey > 0) {
        const pts = 200 * 2 ** s.streak++;
        g.score += pts;
        o.mode = "home";
        s.say = { t: 1, text: `+${pts}`, i: o.x, j: o.y };
        g.beep(500, 0.3, "triangle", 2.4);
      } else {
        s.dying = 1.2;
        g.beep(300, 1, "sawtooth", 0.15);
        break;
      }
    }
    board(g, time);
    if (!s.eyes.size) {
      g.score += 500;
      s.level++;
      fill();
      s.say = { t: 1.6, text: "Second helping! +500", i: 9, j: 7 };
      g.beep(400, 0.6, "triangle", 2.5);
    }
  },
});
