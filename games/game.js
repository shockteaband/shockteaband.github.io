// Shared by every game: canvas, loop, input, sound, cut scenes and best score.
const MEMBERS = { nik: "Nik", quaid: "Quaid", andrew: "Andrew" };
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const rand = (a, b) => a + Math.random() * (b - a);
const sprite = (name) => Object.assign(new Image(), { src: `../assets/img/games/${name}.webp` });
const heads = Object.fromEntries(Object.keys(MEMBERS).map((m) => [m, sprite(`head-${m}`)]));

// still() draws the backdrop while people talk. cast maps a speaker to a name
// and, if they are not already in the backdrop, a picture and its width.
function game({ id, start, frame, still, cast = {} }) {
  const canvas = document.querySelector("main > canvas");
  const ctx = canvas.getContext("2d");
  const menu = document.querySelector(".menu");
  const note = document.querySelector("#note");
  const go = document.querySelector(".go");
  const g = { ctx, w: 0, h: 0, keys: {}, pointer: { x: 0, y: 0, down: false, used: false }, fingers: new Map(), hit: false, touch: matchMedia("(pointer: coarse)").matches, dialog: null, playing: false, score: 0 };
  let audio;
  let sound = true;
  let last = 0;

  const size = () => {
    const r = canvas.getBoundingClientRect();
    const d = Math.min(devicePixelRatio || 1, 2);
    // Games draw in a space at least 700 wide and 600 tall, whatever the screen.
    const s = Math.min(r.height / 600, r.width / 700) || 1;
    canvas.width = r.width * d;
    canvas.height = r.height * d;
    g.w = r.width / s;
    g.h = r.height / s;
    g.unit = s;
    ctx.setTransform(s * d, 0, 0, s * d, 0, 0);
  };
  new ResizeObserver(size).observe(canvas);
  size();

  g.beep = (freq, time = 0.12, type = "square", slide = 1) => {
    if (!sound || !audio) return;
    const o = audio.createOscillator();
    const v = audio.createGain();
    const now = audio.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), now + time);
    v.gain.setValueAtTime(0.06, now);
    v.gain.exponentialRampToValueAtTime(0.0001, now + time);
    o.connect(v).connect(audio.destination);
    o.start();
    o.stop(now + time);
  };
  g.text = (t, x, y, px = 22, color = "#dcc6a4", align = "left") => {
    ctx.font = `700 ${px}px "Courier Prime", monospace`;
    ctx.textAlign = align;
    ctx.lineWidth = px / 5;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#150c0a";
    ctx.strokeText(t, x, y);
    ctx.fillStyle = color;
    ctx.fillText(t, x, y);
  };
  g.draw = (img, x, y, w, turn = 0, flip = 1) => {
    if (!img.naturalWidth) return;
    const h = (w * img.naturalHeight) / img.naturalWidth;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(flip, 1);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  };
  g.end = (message) => {
    if (!g.playing) return;
    g.playing = false;
    let best = 0;
    try {
      best = Number(localStorage.getItem(`shocktea-${id}`)) || 0;
      if (g.score > best) localStorage.setItem(`shocktea-${id}`, g.score);
    } catch {}
    note.textContent = `${message} Score ${g.score}. ${g.score > best ? "New best!" : `Best ${best}.`}`;
    go.textContent = "Play again";
    menu.hidden = false;
    go.focus();
  };

  // Cut scenes. lines is [[speaker, text], ...]. Space or a tap moves on, Escape skips.
  g.talk = (lines, done) => (g.dialog = { lines, done, n: 0, shown: 0 });
  const wrap = (t, width) => {
    const rows = [""];
    for (const word of t.split(" ")) {
      const next = rows.at(-1) ? `${rows.at(-1)} ${word}` : word;
      if (ctx.measureText(next).width > width && rows.at(-1)) rows.push(word);
      else rows[rows.length - 1] = next;
    }
    return rows;
  };
  g.wrap = wrap;
  const speak = (dt, time) => {
    const d = g.dialog;
    const [who, words] = d.lines[d.n];
    const typing = d.shown < words.length;
    if (typing && Math.floor(d.shown / 3) !== Math.floor((d.shown + dt * 45) / 3)) g.beep(190 + (who.length * 47) % 160, 0.04, "triangle");
    d.shown += dt * 45;
    if (g.keys.Escape || (g.hit && !typing && d.n === d.lines.length - 1)) {
      g.dialog = null;
      g.hit = false;
      return d.done();
    }
    if (g.hit) {
      if (typing) d.shown = words.length;
      else {
        d.n++;
        d.shown = 0;
      }
    }
    const width = Math.min(g.w - 40, 860);
    const x = (g.w - width) / 2;
    const y = g.h - 185;
    const { name, img, w } = cast[who];
    if (img?.naturalWidth) {
      const tall = (w * img.naturalHeight) / img.naturalWidth;
      const hop = typing ? Math.abs(Math.sin(time * 11)) * 12 : 0;
      g.draw(img, g.w / 2, y - tall / 2 - 16 - hop, w, typing ? Math.sin(time * 7) * 0.05 : 0);
    }
    ctx.fillStyle = "#dcc6a4";
    ctx.strokeStyle = "#150c0a";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(x, y, width, 160, 14);
    ctx.fill();
    ctx.stroke();
    g.text(name, x + 22, y + 10, 30, "#f0a51e");
    ctx.font = '700 23px "Courier Prime", monospace';
    ctx.textAlign = "left";
    ctx.fillStyle = "#150c0a";
    let left = Math.floor(d.shown);
    wrap(words, width - 48).forEach((row, i) => {
      ctx.fillText(row.slice(0, Math.max(0, left)), x + 24, y + 52 + i * 28);
      left -= row.length + 1;
    });
    if (!typing) {
      ctx.textAlign = "right";
      ctx.font = '700 18px "Courier Prime", monospace';
      ctx.fillText(g.touch ? "Tap" : "Space", x + width - 20, y + 146);
    }
  };

  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    g.pointer.x = (e.clientX - r.left) / g.unit;
    g.pointer.y = (e.clientY - r.top) / g.unit;
    g.pointer.used = true;
    g.touch = e.pointerType === "touch";
    if (g.fingers.has(e.pointerId) || e.type === "pointerdown") g.fingers.set(e.pointerId, { x: g.pointer.x, y: g.pointer.y });
  };
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    at(e);
    g.pointer.down = g.hit = true;
    g.from = { x: g.pointer.x, y: g.pointer.y };
  });
  canvas.addEventListener("pointermove", at);
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, (e) => {
    g.fingers.delete(e.pointerId);
    g.pointer.down = g.fingers.size > 0;
  });
  addEventListener("keydown", (e) => {
    if (!g.playing || e.target.closest?.("header")) return;
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    g.keys[e.code] = true;
    if (!e.repeat && /^(Space|Enter)$/.test(e.code)) g.hit = true;
    g.pointer.used = false;
  });
  addEventListener("keyup", (e) => (g.keys[e.code] = false));
  addEventListener("blur", () => (g.keys = {}));

  document.querySelector("#sound").addEventListener("click", (e) => {
    sound = !sound;
    e.target.textContent = sound ? "Sound on" : "Sound off";
  });
  menu.addEventListener("submit", (e) => {
    e.preventDefault();
    audio ||= new AudioContext();
    audio.resume();
    menu.hidden = true;
    g.score = 0;
    g.keys = {};
    g.fingers.clear();
    g.dialog = null;
    g.pointer.down = g.pointer.used = g.hit = false;
    start(g, Object.fromEntries(new FormData(menu)));
    g.playing = true;
  });
  const loop = (now) => {
    const dt = Math.min((now - last) / 1000, 0.033);
    last = now;
    if (g.playing) {
      if (g.dialog) {
        still(g, dt, now / 1000);
        speak(dt, now / 1000);
      } else frame(g, dt, now / 1000);
      g.hit = false;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  window.shockGame = g;
}
