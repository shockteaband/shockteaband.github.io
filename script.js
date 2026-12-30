const BANDSINTOWN = "https://www.bandsintown.com/a/15545246-shock-tea";
const EVENTS =
  "https://rest.bandsintown.com/artists/id_15545246/events?app_id=js_shocktea";

// Some Bandsintown listings have the lineup where the venue should be.
const VENUES = {
  "2026-02-06": "Moe Joe Coffee",
  "2026-02-28": "The Dishwashers Union",
  "2026-04-07": "Aisle 5",
  "2026-06-27": "Color Club",
  "2026-07-23": "The Drunken Unicorn",
  "2026-08-07": "Georgia Theatre rooftop",
  "2026-08-21": "Moe Joe Coffee",
  "2026-08-22": "Betsy's Barn",
  "2026-09-05": "Vinyl at Center Stage",
  "2026-09-26": "Snug Harbor",
};

const el = (tag, text, props = {}) =>
  Object.assign(document.createElement(tag), { textContent: text }, props);

// The feed gives venue-local time with no offset, so use only the date part.
const when = ({ datetime }) => {
  const [y, m, d] = datetime.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};
const where = ({ datetime, venue }) => {
  let name = VENUES[datetime.slice(0, 10)] || venue.name.replace(/^shock tea.*? (at|@) /i, "");
  if (/shock tea/i.test(name)) name = "";
  return [name, venue.city, venue.region].filter(Boolean).join(", ");
};

function renderShows(events) {
  const box = document.getElementById("shows");

  if (!events.length) {
    const p = el("p", "No dates on the books right now. ");
    p.append(
      el("a", "Follow us on Bandsintown", { href: BANDSINTOWN }),
      " to hear first, or ",
      el("a", "book us", { href: "#booking" }),
      "."
    );
    box.replaceChildren(p);
    return;
  }

  box.replaceChildren(
    ...events.map((event) => {
      const row = el("div", "", { className: "gig" });
      const link = /^https:\/\//.test(event.url) ? event.url : BANDSINTOWN;
      row.append(el("strong", when(event)), el("span", where(event)), el("a", "Tickets", { href: link }));
      return row;
    })
  );
}

function renderPast(events) {
  const shows = events
    .filter((e) => !/\bprivate\b|not a public/i.test(e.description || ""))
    .sort((a, b) => b.datetime.localeCompare(a.datetime));
  if (!shows.length) return;
  const year = shows[0].datetime.slice(0, 4);
  document.getElementById("past").replaceChildren(
    ...shows.map((e) => {
      const y = e.datetime.slice(0, 4);
      const li = el("li", "");
      li.append(el("span", y === year ? when(e) : `${when(e)}, ${y}`), el("span", where(e)));
      return li;
    })
  );
}

// If the feed is down, what is already in the page stays put.
const feed = (url, render) =>
  fetch(url)
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((events) => Array.isArray(events) && render(events))
    .catch(() => {});
feed(EVENTS, renderShows);
feed(`${EVENTS}&date=past`, renderPast);

const signup = document.querySelector(".signup");
signup.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    // Google does not let the page read the reply, so only a network failure shows here.
    await fetch(signup.action, { method: "POST", mode: "no-cors", body: new URLSearchParams(new FormData(signup)) });
    signup.replaceChildren(el("p", "Thanks, you're on the list.", { role: "status" }));
  } catch {
    signup.replaceChildren(el("p", "That didn't send. Email shockteaband@gmail.com and we'll add you.", { role: "status" }));
  }
});

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (n) => Math.min(1, Math.max(0, n));

function liftHero() {
  const hero = document.querySelector(".hero");
  const pin = hero.querySelector(".pin");
  const stage = hero.querySelector(".stage");
  const shadow = stage.querySelector("[data-fade]");
  const pour = stage.querySelector(".pour");
  const ctx = pour.getContext("2d");
  // data-move: x, y, tilt, scale when spread out, then the same four when gone.
  // Measured on the 2900 px wide artwork.
  const objects = [...stage.querySelectorAll("[data-move]")].map((node) => ({
    node,
    name: node.dataset.name,
    move: node.dataset.move.split(" ").map(Number),
    x: (parseFloat(node.style.left) + parseFloat(node.style.width) / 2) * 29,
    y: parseFloat(node.style.top) * 13.65 + (node.getAttribute("height") * 1) / 2,
  }));
  const logo = objects.find((o) => o.name === "logo");
  const vessels = objects.filter((o) => o.name === "teapot" || o.name === "mug");
  const [LW, LH] = [1178, 385];
  const coat = Object.assign(document.createElement("canvas"), { width: pour.width, height: pour.height });
  const wet = coat.getContext("2d");
  let spread = 0;
  let gone = 0;
  let running = false;

  // Where the letters start and end in each column of the logo.
  let tops, ends;
  const measure = () => {
    const c = Object.assign(document.createElement("canvas"), { width: LW, height: LH }).getContext("2d", { willReadFrequently: true });
    c.drawImage(logo.node, 0, 0, LW, LH);
    const { data } = c.getImageData(0, 0, LW, LH);
    tops = Array(LW).fill(LH / 2);
    ends = Array(LW).fill(LH / 2);
    for (let x = 0; x < LW; x++) {
      const solid = (y) => data[(y * LW + x) * 4 + 3] > 140;
      for (let y = 0; y < LH; y++) if (solid(y)) { tops[x] = y; break; }
      for (let y = LH - 1; y >= 0; y--) if (solid(y)) { ends[x] = y; break; }
    }
  };
  const place = () => {
    const s = logo.now[3];
    return { s, left: logo.x + logo.now[0] - (LW / 2) * s, top: logo.y + logo.now[1] - (LH / 2) * s };
  };
  const edge = (list, x, at) => at.top + list[Math.round(Math.min(LW - 1, Math.max(0, (x - at.left) / at.s)))] * at.s;

  const line = (c, points, wide) => {
    c.lineCap = c.lineJoin = "round";
    for (const [color, width] of [["#6b2a0a", wide], ["#c8741c", wide * 0.42]]) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      for (const [x, y] of points) c.lineTo(x, y);
      c.stroke();
    }
  };

  // First the tea lands on the table. As everything clears, the pot and the mug
  // rise over the logo and pour onto the letters.
  const tea = (time) => {
    ctx.clearRect(0, 0, pour.width, pour.height);
    const box = pin.getBoundingClientRect();
    running = spread > 0.25 && gone < 1 && box.bottom > 0 && box.top < innerHeight;
    if (!running) return;
    if (!tops && logo.node.complete && logo.node.naturalWidth) measure();
    const at = place();
    const onTable = gone < 0.05;
    const onLogo = tops && gone > 0.3 && gone < 0.92;
    wet.clearRect(0, 0, coat.width, coat.height);
    vessels.forEach(({ move, x, y, now }, v) => {
      const side = Math.sign(move[2]);
      const sx = x + now[0] + side * 22 * now[3];
      const sy = y + now[1] + 12 * now[3];
      const hit = sx + side * 28;
      const floor = onTable ? 956 : tops ? edge(tops, hit, at) + 8 : sy;
      const flow = onTable ? clamp((spread - 0.25) / 0.3) : clamp((gone - 0.3) / 0.1);
      const end = sy + (floor - sy) * flow;
      if (onTable || onLogo) {
        const points = [];
        for (let t = 0; t <= 1.001; t += 0.05)
          points.push([(sx + side * 28 * Math.sqrt(t)) / 2 + Math.sin(t * 9 - time / 90) * 1.6 * t, (sy + (end - sy) * t) / 2]);
        line(ctx, points, 7);
        if (flow === 1) {
          ctx.fillStyle = "#8a3b0c";
          ctx.beginPath();
          ctx.ellipse(hit / 2, floor / 2, 24 + Math.sin(time / 130) * 3, 5, 0, 0, 7);
          ctx.fill();
          for (let n = 0; n < 5; n++) {
            const k = (time / 420 + n / 5) % 1;
            ctx.fillRect(hit / 2 + (n - 2) * 13 * k, floor / 2 - 52 * k * (1 - k) - 3, 3, 3);
          }
        }
      }
      if (!tops || gone < 0.36) return;
      // It runs down the letters in one sheet with a dripping edge, then drains
      // away and leaves the logo clean.
      const soak = clamp((gone - 0.36) / 0.44);
      const drain = clamp((gone - 0.84) / 0.15);
      const reach = (120 + 260 * soak) * at.s;
      const front = [];
      const back = [];
      for (let dx = -reach; dx <= reach; dx += 6) {
        const rx = hit + dx;
        const from = edge(tops, rx, at);
        const long = edge(ends, rx, at) - from;
        const finger = 0.62 + 0.38 * Math.abs(Math.sin((dx / at.s) * 0.032 + v * 2)) ** 3 + 0.04 * Math.sin((dx / at.s) * 0.11);
        const depth = Math.min(1.1, soak * 1.9 * finger) * (1 - (dx / reach) ** 4);
        front.push([rx / 2, (from + long * Math.max(depth, drain)) / 2]);
        back.push([rx / 2, (from - 12 + (long + 12) * drain * (0.7 + finger * 0.45)) / 2]);
      }
      const fill = wet.createLinearGradient(0, at.top / 2, 0, (at.top + LH * at.s) / 2);
      fill.addColorStop(0, "rgb(200 112 30 / 0.55)");
      fill.addColorStop(1, "rgb(122 48 10 / 0.95)");
      wet.fillStyle = fill;
      wet.beginPath();
      for (const [px, py] of front) wet.lineTo(px, py);
      for (const [px, py] of back.reverse()) wet.lineTo(px, py);
      wet.fill();
      wet.strokeStyle = "rgb(255 190 96 / 0.8)";
      wet.lineWidth = 2.5 * at.s;
      wet.beginPath();
      for (const [px, py] of front) wet.lineTo(px, py - 4 * at.s);
      wet.stroke();
      // Drops off the bottom of the letters.
      if (soak < 0.6 || drain > 0.8) return;
      for (let n = -2; n <= 2; n++) {
        const seed = Math.abs(Math.sin(n * 12.9 + v * 7.3));
        const rx = hit + n * 98 * at.s;
        const k = (time / (900 + seed * 700) + seed) % 1;
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = "#8a3b0c";
        ctx.beginPath();
        ctx.ellipse(rx / 2, edge(ends, rx, at) / 2 + k * k * 150, 4 * at.s, (5 + k * 5) * at.s, 0, 0, 7);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    });
    if (gone > 0.36) {
      // Keep the tea on the letters.
      wet.globalCompositeOperation = "destination-in";
      wet.drawImage(logo.node, at.left / 2, at.top / 2, (LW * at.s) / 2, (LH * at.s) / 2);
      wet.globalCompositeOperation = "source-over";
      ctx.drawImage(coat, 0, 0);
    }
    requestAnimationFrame(tea);
  };

  // The path of the pot and mug: hold, rise above the letters, pour, leave.
  const over = (o) => {
    const [x, y, tilt, scale] = o.move;
    const at = place();
    const k = clamp(gone / 0.3) ** 0.8;
    const tx = at.left + LW * at.s * (o.name === "teapot" ? 0.2 : 0.8);
    const ty = (tops ? edge(tops, tx, at) : at.top) - 150 - Math.max(0, gone - 0.92) * 12000;
    const size = Math.min(2.3, 1.5 * at.s + 0.4);
    return [
      x * spread + (tx - o.x - x) * k,
      y * spread + (ty - o.y - y) * k,
      tilt * spread * (1 - Math.sin(k * Math.PI) * 0.9),
      1 + (scale - 1) * spread + (size - scale) * k,
    ];
  };

  return () => {
    const { top, height } = hero.getBoundingClientRect();
    if (top + height < 0) return;
    const p = clamp(-top / Math.max(1, height - pin.offsetHeight));
    spread = 1 - (1 - clamp(p / 0.45)) ** 2;
    gone = clamp((p - 0.5) / 0.38) ** 1.5;
    shadow.style.opacity = clamp(1 - spread * 1.8);
    const unit = stage.offsetWidth / 2900;
    // On tall screens everything has farther to go before it is out of sight.
    const far = 1 + (Math.max(1, pin.offsetHeight / stage.offsetHeight) - 1) * gone;
    for (const o of objects) {
      const m = o.move;
      o.now = [0, 1, 2, 3].map((n) => {
        const rest = n === 3 ? 1 : 0;
        return (rest + (m[n] - rest) * spread) * (1 - gone) + m[n + 4] * gone;
      });
      if (o === logo) o.now[3] = Math.min(o.now[3], (pin.offsetWidth * 0.94) / o.node.offsetWidth);
      else if (vessels.includes(o)) o.now = over(o);
      else o.now[1] *= far;
      const [x, y, tilt, scale] = o.now;
      if (o.name === "andrew") o.node.style.opacity = 1 - gone;
      o.node.style.transform = `translate(${x * unit}px, ${y * unit}px) rotate(${tilt}deg) scale(${scale})`;
    }
    if (!running && spread > 0.25 && gone < 1) {
      running = true;
      requestAnimationFrame(tea);
    }
  };
}

// Once the scene is moving and the visitor lets go, carry it through to the
// logo. Any touch, key or wheel hands control straight back.
function glide() {
  const hero = document.querySelector(".hero");
  const pin = hero.querySelector(".pin");
  let frame = 0;
  let timer = 0;
  let touching = false;
  let done = false;
  let last = scrollY;

  const stop = () => {
    if (frame) done = true;
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const start = () => {
    const length = hero.offsetHeight - pin.offsetHeight;
    const from = scrollY;
    const to = length * 0.97;
    if (done || touching || from < length * 0.05 || from > to - 40) return;
    const time = 1200 + 5000 * (1 - from / to);
    let begun;
    const step = (now) => {
      begun ??= now;
      const t = clamp((now - begun) / time);
      const ease = t < 0.15 ? (t * t) / 0.255 : t > 0.85 ? 1 - ((1 - t) * (1 - t)) / 0.255 : (t - 0.075) / 0.85;
      scrollTo({ top: from + (to - from) * ease, behavior: "instant" });
      if (t < 1) frame = requestAnimationFrame(step);
      else stop();
    };
    frame = requestAnimationFrame(step);
  };

  addEventListener("scroll", () => {
    const down = scrollY > last;
    last = scrollY;
    if (frame) return;
    if (scrollY < 10) done = false;
    clearTimeout(timer);
    if (down) timer = setTimeout(start, 180);
  }, { passive: true });
  for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) addEventListener(type, stop, { passive: true });
  addEventListener("touchstart", () => (touching = true), { passive: true });
  for (const type of ["touchend", "touchcancel"])
    addEventListener(type, (e) => {
      touching = e.touches.length > 0;
      clearTimeout(timer);
      timer = setTimeout(start, 250);
    }, { passive: true });
}

function livePhoto(canvas) {
  const count = Number(canvas.dataset.frames);
  const ctx = canvas.getContext("2d");
  const frames = [];
  let shown = -1;

  const draw = () => {
    if (!canvas.isConnected || !frames.length) return;
    const box = canvas.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) return;
    const p = clamp((innerHeight - box.top) / (innerHeight + box.height));
    const i = Math.round(p * (count - 1));
    if (i === shown || !frames[i].complete || !frames[i].naturalWidth) return;
    shown = i;
    ctx.drawImage(frames[i], 0, 0, canvas.width, canvas.height);
  };

  new IntersectionObserver(
    (entries, watcher) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      watcher.disconnect();
      for (let i = 0; i < count; i++) {
        const img = new Image();
        img.onload = draw;
        img.src = `assets/img/live-photo/${canvas.dataset.live}/${String(i).padStart(2, "0")}.webp`;
        frames.push(img);
      }
    },
    { rootMargin: "120% 0px" }
  ).observe(canvas);
  return draw;
}

function roll(strip) {
  const list = strip.querySelector("ul");
  const originals = [...list.children];
  for (const item of originals) {
    const copy = item.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    for (const a of copy.querySelectorAll("a")) a.tabIndex = -1;
    list.append(copy);
  }
  // Let people see what is there before it starts to move.
  let wait = Number(strip.dataset.wait || 0) * 1000;
  let held = false;
  let visible = false;
  let last = 0;
  let x = 0;
  // Hovering, touching or tabbing into a strip stops it.
  for (const [on, off] of [["pointerenter", "pointerleave"], ["focusin", "focusout"], ["touchstart", "touchend"]]) {
    strip.addEventListener(on, () => (held = true), { passive: true });
    strip.addEventListener(off, () => (held = false), { passive: true });
  }
  const step = (now) => {
    if (!visible) return;
    const loop = list.children[originals.length].offsetLeft - list.children[0].offsetLeft;
    if (held || Math.abs(strip.scrollLeft - x) > 3) x = strip.scrollLeft;
    else if (wait > 0) wait -= now - last;
    else x += (Math.min(now - last, 50) / 1000) * 45;
    if (x >= loop) x -= loop;
    if (!held) strip.scrollLeft = x;
    last = now;
    requestAnimationFrame(step);
  };
  new IntersectionObserver(([e]) => {
    const start = e.isIntersecting && !visible;
    visible = e.isIntersecting;
    if (start) requestAnimationFrame((now) => ((last = now), step(now)));
  }).observe(strip);
}

const player = document.querySelector(".player");
player.addEventListener("close", () => player.querySelector("div").replaceChildren());
document.addEventListener("click", (e) => {
  const link = e.target.closest("[data-play]");
  if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  player.querySelector("div").replaceChildren(
    el("iframe", "", {
      src: `https://www.youtube-nocookie.com/embed/${link.dataset.play}?autoplay=1`,
      title: link.innerText.trim(),
      allow: "autoplay; encrypted-media; picture-in-picture; fullscreen",
      referrerPolicy: "strict-origin-when-cross-origin",
    })
  );
  player.showModal();
});

if (!still) {
  const updates = [liftHero(), ...[...document.querySelectorAll("[data-live]")].map(livePhoto)];
  let queued = false;
  const update = () => {
    queued = false;
    for (const run of updates) run();
  };
  const queue = () => {
    if (!queued) requestAnimationFrame(update);
    queued = true;
  };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  addEventListener("load", queue);
  update();
  glide();
  document.querySelectorAll(".strip").forEach(roll);
}
