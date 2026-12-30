// Shared by every game: canvas, loop, input, sound and best score.
const MEMBERS = { nik: "Nik", quaid: "Quaid", andrew: "Andrew" };
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const rand = (a, b) => a + Math.random() * (b - a);
const sprite = (name) => Object.assign(new Image(), { src: `../assets/img/games/${name}.webp` });
const heads = Object.fromEntries(Object.keys(MEMBERS).map((m) => [m, sprite(`head-${m}`)]));

function game({ id, start, frame }) {
  const canvas = document.querySelector("main > canvas");
  const ctx = canvas.getContext("2d");
  const menu = document.querySelector(".menu");
  const note = document.querySelector("#note");
  const go = document.querySelector(".go");
  const g = { ctx, w: 0, h: 0, keys: {}, pointer: { x: 0, y: 0, down: false, used: false }, playing: false, score: 0 };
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

  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    g.pointer.x = (e.clientX - r.left) / g.unit;
    g.pointer.y = (e.clientY - r.top) / g.unit;
    g.pointer.used = true;
  };
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    at(e);
    g.pointer.down = true;
  });
  canvas.addEventListener("pointermove", at);
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => (g.pointer.down = false));
  addEventListener("keydown", (e) => {
    if (!g.playing || e.target.closest?.("header")) return;
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    g.keys[e.code] = true;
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
    g.pointer.down = g.pointer.used = false;
    start(g, Object.fromEntries(new FormData(menu)));
    g.playing = true;
  });
  const loop = (now) => {
    const dt = Math.min((now - last) / 1000, 0.033);
    last = now;
    if (g.playing) frame(g, dt, now / 1000);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  window.shockGame = g;
}
