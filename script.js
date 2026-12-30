const BANDSINTOWN = "https://www.bandsintown.com/a/15545246-shock-tea";
const EVENTS =
  "https://rest.bandsintown.com/artists/id_15545246/events?app_id=js_shocktea";

const el = (tag, text, props = {}) =>
  Object.assign(document.createElement(tag), { textContent: text }, props);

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
    ...events.map(({ datetime, venue, url }) => {
      const row = el("div", "", { className: "gig" });
      // The feed gives venue-local time with no offset, so format only the date part.
      const [y, m, d] = datetime.slice(0, 10).split("-").map(Number);
      const date = new Date(y, m - 1, d).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      const place = [venue.name, venue.city, venue.region].filter(Boolean).join(", ");
      const link = /^https:\/\//.test(url) ? url : BANDSINTOWN;
      row.append(el("strong", date), el("span", place), el("a", "Tickets", { href: link }));
      return row;
    })
  );
}

// If the feed is down, the Bandsintown link already in the page stays put.
fetch(EVENTS)
  .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
  .then((events) => Array.isArray(events) && renderShows(events))
  .catch(() => {});

for (const link of document.querySelectorAll(".video")) {
  link.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const player = el("div", "", { className: "video playing" });
    player.append(
      el("iframe", "", {
        src: `https://www.youtube-nocookie.com/embed/${link.dataset.video}?autoplay=1`,
        title: link.innerText.trim(),
        allow: "autoplay; encrypted-media; picture-in-picture; fullscreen",
        referrerPolicy: "strict-origin-when-cross-origin",
      })
    );
    link.replaceWith(player);
    player.scrollIntoView({ block: "nearest" });
    player.firstChild.focus({ preventScroll: true });
  });
}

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
  const vessels = objects.filter((o) => o.name === "teapot" || o.name === "mug");
  let spread = 0;
  let gone = 0;
  let running = false;

  const tea = (time) => {
    ctx.clearRect(0, 0, pour.width, pour.height);
    const box = pin.getBoundingClientRect();
    running = spread > 0.25 && gone < 0.9 && box.bottom > 0 && box.top < innerHeight;
    if (!running) return;
    for (const { move, x, y, now } of vessels) {
      const side = Math.sign(move[2]);
      const sx = (x + now[0] + side * 22 * now[3]) / 2;
      const sy = (y + now[1] + 12 * now[3]) / 2;
      // Falls to the table top until the table drops away, then off the bottom.
      const floor = gone > 0 ? 1400 : 478;
      const end = sy + (floor - sy) * clamp((spread - 0.25) / 0.3);
      ctx.beginPath();
      for (let t = 0; t <= 1.001; t += 0.05) {
        const wob = Math.sin(t * 9 - time / 90) * 1.6 * t;
        ctx.lineTo(sx + side * 14 * Math.sqrt(t) + wob, sy + (end - sy) * t);
      }
      ctx.lineCap = "round";
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#6b2a0a";
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#c8741c";
      ctx.stroke();
      if (gone === 0 && end > floor - 2) {
        ctx.fillStyle = "#8a3b0c";
        ctx.beginPath();
        ctx.ellipse(sx + side * 14, floor, 24 + Math.sin(time / 130) * 3, 5, 0, 0, 7);
        ctx.fill();
        for (let n = 0; n < 5; n++) {
          const k = (time / 420 + n / 5) % 1;
          ctx.fillRect(sx + side * 14 + (n - 2) * 13 * k, floor - 26 * k * (1 - k) * 2 - 3, 3, 3);
        }
      }
    }
    requestAnimationFrame(tea);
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
      let [x, y, tilt, scale] = o.now;
      if (o.name !== "logo") y *= far;
      else scale = Math.min(scale, (pin.offsetWidth * 0.94) / o.node.offsetWidth);
      if (o.name === "andrew") o.node.style.opacity = 1 - gone;
      o.node.style.transform = `translate(${x * unit}px, ${y * unit}px) rotate(${tilt}deg) scale(${scale})`;
    }
    if (!running && spread > 0.25 && gone < 0.9) {
      running = true;
      requestAnimationFrame(tea);
    }
  };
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

function fadeRows() {
  const band = document.querySelector(".band");
  const rows = [...band.querySelectorAll(".row")];
  band.classList.add("fades");
  return () => {
    for (const row of rows) {
      const { top, height } = row.getBoundingClientRect();
      if (top > innerHeight || top + height < 0) continue;
      // Heroes flash by as the row comes in; it is all us by the time it is in view.
      const middle = (top + height / 2) / innerHeight;
      row.style.setProperty("--p", clamp((1.12 - middle) / 0.24).toFixed(3));
    }
  };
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
document.querySelector(".videos").addEventListener("click", (e) => {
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
  const updates = [liftHero(), fadeRows(), ...[...document.querySelectorAll("[data-live]")].map(livePhoto)];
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
  update();
  document.querySelectorAll(".strip").forEach(roll);
}
