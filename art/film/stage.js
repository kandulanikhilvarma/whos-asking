/**
 * Draws the film. `draw(t)` sets the whole picture from the time alone, so any frame can be made on its own and in any order.
 * make.ts opens this page, hands it the script and the captured screens, then takes one picture for each frame.
 */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const part = (t, from, long) => clamp((t - from) / long);
const soft = (x) => x * x * (3 - 2 * x);
const out = (x) => 1 - (1 - x) ** 4;
const mix = (a, b, x) => a + (b - a) * x;
/** Past the mark and back: for things that land. */
const land = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2);

let W, H, T, stage;
const scenes = [];
let waits = [];

function add(parent, kind, name = "", html = "", style = {}) {
  const e = document.createElement(kind);
  if (name) e.className = name;
  e.innerHTML = html;
  for (const [k, v] of Object.entries(style)) e.style[k] = typeof v === "number" ? `${v}px` : v;
  parent.append(e);
  return e;
}

/** A rendered shot. `at` picks the frame, `push` is the camera moving in on a point of the picture. */
function shot(parent, name, crop = "50%") {
  const e = add(parent, "img", "shot", "", { objectPosition: `${T ? crop : "50%"} 50%` });
  let shown = -1;
  return {
    e,
    at(i) {
      const frame = Math.round(clamp(i, 0, FILM.frames[name] - 1));
      if (frame === shown) return;
      shown = frame;
      e.src = `../out/film/frames/${name}/${String(frame).padStart(4, "0")}.jpg`;
      waits.push(e.decode());
    },
    push(scale, x = "50%", y = "50%") {
      e.style.transformOrigin = `${x} ${y}`;
      e.style.transform = `scale(${scale})`;
    },
  };
}
const shade = (parent, css) => add(parent, "div", "shade", "", { background: css });

/** Big words that arrive as they are spoken. Words between * are lit. */
function say(parent, text, { x, y, w, size, who, agent }) {
  const box = add(parent, "p", `say ${agent ? "agent" : ""}`, who ? `<b>${who}</b>` : "", { left: x, top: y, width: w, fontSize: size });
  let lit = false;
  let seen = 0;
  const words = text.split(" ").map((raw) => {
    if (raw.startsWith("*")) lit = true;
    const word = raw.replaceAll("*", "");
    const span = add(box, "span", "", lit ? `<em>${word}</em>` : word);
    box.append(" ");
    if (raw.endsWith("*") || /\*[.,?]$/.test(raw)) lit = false;
    const from = seen;
    seen += word.length + 1;
    return { span, from };
  });
  return (t, { from, long, until = Infinity }) => {
    const gone = soft(part(t, until - 0.12, 0.12));
    box.style.visibility = t < from - 0.1 || gone === 1 ? "hidden" : "inherit";
    box.style.opacity = 1 - gone;
    for (const { span, from: f } of words) {
      const p = out(part(t, from + (f / seen) * long - 0.06, 0.26));
      span.style.opacity = p;
      span.style.transform = `translateY(${mix(0.32, 0, p)}em)`;
    }
  };
}

const MAKE = {
  ring(s) {
    const phone = shot(s, "night-ring", "88%");
    shade(s, T ? "linear-gradient(#06281d88, #06281d00 55%)" : "linear-gradient(90deg, #06281d77, #06281d00 62%)");
    const words = say(s, "Would you *answer* *this?*", T ? { x: 72, y: 110, w: 900, size: 148 } : { x: 110, y: 130, w: 860, size: 168 });
    return (t) => {
      phone.at(t < 1.5 ? Math.floor(t * 30) % 8 : 0);
      phone.push(1.02 + 0.05 * t, "68%", "78%");
      words(t, { from: -0.35, long: 0.6 });
    };
  },

  caller(s, { lines }) {
    const door = shot(s, "night-push", "76%");
    const near = shot(s, "night-near", "76%");
    shade(s, T ? "linear-gradient(#06281d80, #06281d00 60%)" : "linear-gradient(90deg, #06281d55, #06281d00 58%)");
    const place = T ? { x: 72, y: 100, w: 936, size: 132 } : { x: 110, y: 250, w: 800, size: 128 };
    const text = ["This is the *electricity* *office.*", "Your power goes off *tonight.*", "*Pay* *me* *now,* and I can stop it."];
    const say3 = text.map((x) => say(s, x, { ...place, who: "Caller" }));
    return (t) => {
      const [one, two, three] = lines;
      const close = t >= three.at - 0.1;
      door.at((t < two.at ? part(t, one.at + 0.35, 1) : 1 + part(t, two.at + 0.35, 1)) * 30);
      door.push(1.01 + 0.012 * t, "72%", "45%");
      near.at((t - three.at - 0.2) * 30);
      near.e.style.visibility = close ? "inherit" : "hidden";
      near.push(1 + 0.03 * (t - three.at), "60%", "45%");
      say3.forEach((words, i) => words(t, { from: lines[i].at, long: lines[i].len, until: lines[i + 1]?.at ?? Infinity }));
    };
  },

  cost(s) {
    const flood = add(s, "div", "fill cost");
    const size = T ? 262 : 470;
    const x = T ? 66 : 104;
    const big = add(flood, "p", "big", "", { left: x - size * 0.02, top: T ? 280 : 170, fontSize: size });
    const unit = add(flood, "p", "big", "billion", { left: x, top: T ? 560 : 650, fontSize: T ? 240 : 210 });
    const what = add(flood, "p", "note", "reported lost to imposter scams in 2025.<br />Nearly three times what it was in 2020.", T ? { left: 72, top: 850, width: 900, fontSize: 62 } : { left: 960, top: 664, width: 860, fontSize: 60 });
    const from = add(flood, "p", "note", "Source: US Federal Trade Commission, June 2026", { left: x + 6, bottom: T ? 90 : 84, fontSize: T ? 34 : 30 });
    return (t) => {
      // The light round the door opens out until it fills the picture.
      const open = out(part(t, 0, 0.45));
      const crack = T ? 68 : 71;
      flood.style.clipPath = `inset(0 ${mix(100 - crack - 2, 0, open)}% 0 ${mix(crack - 2, 0, open)}%)`;
      big.textContent = `$${mix(0, 3.5, out(part(t, 0.3, 1.9))).toFixed(1)}`;
      unit.style.opacity = part(t, 0.45, 0.2);
      for (const [e, at] of [[what, 2.3], [from, 2.7]]) {
        const p = out(part(t, at, 0.4));
        e.style.opacity = p;
        e.style.transform = `translateY(${mix(26, 0, p)}px)`;
      }
      flood.style.transform = `scale(${1 + 0.004 * t})`;
    };
  },

  meet(s) {
    const back = add(s, "div", "fill");
    const room = shot(back, "night-shut", "55%");
    const card = screen(s);
    const door = add(s, "div", "fill", "", { perspective: "2600px" });
    const leaf = add(door, "div", "leaf");
    const [px, pw] = [[W * 0.07, W * 0.52], W * 0.41];
    for (const x of px) for (const [y, h] of [[H * 0.08, H * 0.47], [H * 0.63, H * 0.29]]) add(leaf, "i", "", "", { left: x, top: y, width: pw, height: h });
    add(leaf, "i", "knob", "", { right: W * 0.018, top: H * 0.55 });
    const name = say(leaf, "Who’s Asking", T ? { x: 72, y: 330, w: 1000, size: 146 } : { x: W * 0.07 + 70, y: H * 0.19, w: W * 0.9, size: 232 });
    const what = say(leaf, "listens with you, and shows you the trick.", { ...(T ? { x: 76, y: 510, w: 900, size: 78 } : { x: W * 0.07 + 70, y: H * 0.45, w: 1500, size: 74 }), agent: true });
    return (t, { lines: [line] }) => {
      room.at(26);
      room.push(1.2);
      room.e.style.filter = "blur(26px)";
      name(t, { from: 0, long: 0.6 });
      what(t, { from: line.at + 0.95, long: line.len - 1.1 });
      const swing = soft(part(t, line.at + line.len - 0.1, 1.05));
      leaf.style.transform = `rotateY(${-96 * swing}deg)`;
      leaf.style.visibility = swing === 1 ? "hidden" : "inherit";
      card.at(FILM.scenes.find((x) => x.id === "call").from);
      card.look("all", mix(0.8, 1, out(part(t, line.at + line.len, 1.3))));
    };
  },

  call(s) {
    const room = shot(s, "night-shut", "55%");
    const card = screen(s);
    return (t, { from }) => {
      room.at(26);
      room.push(1.2);
      room.e.style.filter = "blur(26px)";
      card.at(t + from);
      card.film(t + from);
    };
  },

  bell(s, { lines: [line] }) {
    const bell = shot(s, "night-bell", "88%");
    shade(s, T ? "linear-gradient(#06281d88, #06281d00 55%)" : "linear-gradient(90deg, #06281dd9, #06281d00 60%)");
    const words = say(s, "Before we go on, *who’s* *asking?*", { ...(T ? { x: 72, y: 110, w: 930, size: 140 } : { x: 110, y: 170, w: 1000, size: 158 }), who: "The Interrupter", agent: true });
    return (t) => {
      bell.at(t * 30);
      bell.push(1.02 + 0.03 * t, "69%", "78%");
      words(t, { from: line.at, long: line.len });
    };
  },

  shut(s, { lines: [line] }) {
    const door = shot(s, "night-shut", "55%");
    shade(s, T ? "linear-gradient(#06281d70, #06281d00 60%)" : "linear-gradient(90deg, #06281d55, #06281d00 50%)");
    const words = say(s, "*Hang* *up.* Call back on a number you already have.", T ? { x: 72, y: 110, w: 936, size: 118 } : { x: 110, y: 110, w: 800, size: 118 });
    const wide = T ? 520 : 940;
    const bar = add(s, "div", "", FILM.screens.steps[8].outcome, { position: "absolute", left: "0px", bottom: "0px", width: wide, transformOrigin: "0 100%" });
    pose(bar.firstChild, 2);
    return (t) => {
      door.at(t * 30);
      // The frame shakes once as the door meets it.
      const knock = t < 0.72 ? 0 : Math.sin((t - 0.72) * 70) * Math.exp(-(t - 0.72) * 11);
      door.e.style.transformOrigin = "55% 45%";
      door.e.style.transform = `scale(${1.03 + 0.012 * t}) translate(${knock * 9}px, ${knock * 4}px)`;
      words(t, { from: line.at, long: line.len });
      const p = land(part(t, 2.25, 0.4));
      bar.style.visibility = t < 2.25 ? "hidden" : "inherit";
      bar.style.transform = `translateY(${(1 - p) * 110}%) scale(${W / wide})`;
    };
  },

  family(s, { lines }) {
    const chain = shot(s, "night-strain", "64%");
    shade(s, "linear-gradient(90deg, #06281d70, #06281d00 62%)");
    const place = { x: 110, y: 250, w: 740, size: 106 };
    const text = ["Mum, *it’s* *me.* I’ve had an *accident.*", "Before we talk, what’s our *family* *word?*", "I can’t remember."];
    const all = text.map((x, i) => say(s, x, { ...place, who: i === 1 ? "The Verifier" : "Caller", agent: i === 1 }));
    return (t) => {
      const back = soft(part(t, lines[2].at + 0.7, 0.9));
      chain.at(back ? mix(35, 0, back) : (t - 0.35) * 30);
      chain.push(1.02 + 0.014 * t, "62%", "45%");
      all.forEach((words, i) => words(t, { from: lines[i].at, long: lines[i].len, until: lines[i + 1]?.at ?? Infinity }));
    };
  },

  six(s) {
    const [w, h] = [W / 3, H / 2];
    const tiles = FILM.agents.map((a, i) => {
      const box = add(s, "div", "tile", "", { left: (i % 3) * w, top: Math.floor(i / 3) * h, width: w, height: h });
      const clip = shot(box, a.shot);
      add(box, "p", "", `<strong>${a.name}</strong>${a.stands}`, { fontSize: 34 });
      return { box, clip };
    });
    return (t) =>
      tiles.forEach(({ box, clip }, i) => {
        const at = i * 0.375;
        const p = out(part(t, at, 0.3));
        box.style.visibility = t < at ? "hidden" : "inherit";
        box.style.clipPath = `inset(${(1 - p) * 100}% 0 0 0)`;
        clip.at((t - at + 0.15) * 24);
        clip.push(1.14 - 0.02 * (t - at), "50%", "40%");
      });
  },

  proof(s, { lines: [line] }) {
    add(s, "div", "fill", "", { background: "var(--door)" });
    const rows = [
      { big: "9 of 13", note: "scams: warned before the dangerous request", marks: FILM.screens.marks.scams, y: 130, at: 0.8 },
      { big: "0 of 11", note: "honest callers cut off. 4 were told to slow down.", marks: FILM.screens.marks.honest, y: 510, at: line.len * 0.8 },
    ].map((r) => {
      const big = add(s, "p", "big", r.big, { left: 104, top: r.y, fontSize: 210 });
      const note = add(s, "p", "note agent", r.note, { left: 112, top: r.y + 215, fontSize: 40 });
      const card = add(s, "div", "marks", `<div>${r.marks.join("")}</div>`, { left: 1090, top: r.y + 4, width: 730 });
      Object.assign(card.firstChild.style, { gap: "22px 24px" });
      const cells = [...card.querySelectorAll("svg")];
      for (const c of cells) Object.assign(c.style, { width: "66px", height: "66px" });
      return { ...r, big, note, card, cells };
    });
    const own = add(s, "p", "note", "We wrote these test calls ourselves, and we were aiming for 12.", { left: 112, bottom: 84, fontSize: 44 });
    return (t) => {
      for (const { big, note, card, cells, at } of rows) {
        const p = out(part(t, at - 0.1, 0.4));
        for (const e of [big, note]) {
          e.style.opacity = p;
          e.style.transform = `translateY(${mix(40, 0, p)}px)`;
        }
        const c = out(part(t, at - 0.75, 0.4));
        card.style.opacity = c;
        card.style.transform = `translateX(${mix(60, 0, c)}px)`;
        cells.forEach((e, i) => (e.style.transform = `scale(${land(part(t, at - 0.55 + i * 0.075, 0.3))})`));
      }
      own.style.opacity = part(t, 2, 0.3);
    };
  },

  close(s, { lines: [one, two] }) {
    const door = shot(s, "night-shut", "55%");
    shade(s, T ? "linear-gradient(#06281d00, #06281d88 45%, #06281d00)" : "linear-gradient(90deg, #06281d99, #06281d00 72%)");
    const first = say(s, "Next time, let *them* *answer* *first.*", T ? { x: 72, y: 380, w: 936, size: 140 } : { x: 110, y: 270, w: 1000, size: 150 });
    const name = say(s, "Who’s Asking", T ? { x: 68, y: 430, w: 1000, size: 146 } : { x: 104, y: 250, w: 1700, size: 216 });
    const what = add(s, "p", "note agent", "Try it on a call. Free, no account.", T ? { left: 74, top: 600, fontSize: 56 } : { left: 116, top: 520, fontSize: 64 });
    const go = add(s, "p", "try", FILM.address, { position: "absolute", ...(T ? { left: 72, top: 710, fontSize: 52 } : { left: 114, top: 640, fontSize: 64 }) });
    return (t) => {
      door.at(26);
      door.push(1.08 + 0.012 * t, "55%", "45%");
      first(t, { from: one.at, long: one.len, until: two.at });
      name(t, { from: two.at, long: 0.5 });
      [what, go].forEach((e, i) => {
        const p = out(part(t, two.at + 0.4 + i * 0.2, 0.4));
        e.style.opacity = p;
        e.style.transform = `translateY(${mix(28, 0, p)}px)`;
      });
    };
  },
};

/** Sets the little door on the site's bar by hand: 0 open, 1 on its chain, 2 shut. */
function pose(bar, state) {
  const leaf = bar.querySelector("[class*=leaf]");
  leaf.style.transform = `rotateY(${state < 1 ? mix(-62, -24, state) : mix(-24, 0, state - 1)}deg)`;
  bar.querySelector("[class*=chain]").style.opacity = clamp(1 - Math.abs(state - 1) * 1.6);
}

/** The site's own screen during a call: its bar, its transcript and its list of tricks, moved through time. */
function screen(parent) {
  const steps = FILM.screens.steps;
  const wide = T ? 560 : 1000;
  const [gap, paneH, listH] = T ? [22, 236, 214] : [36, 304, 304];
  const card = add(parent, "div", "card", "", { width: wide });
  const bars = add(card, "div", "bar", "", { height: T ? 296 : 192 });
  const [calm, slow, stop] = [0, 3, 7].map((i) => {
    const b = add(bars, "div", "", steps[i].outcome);
    b.firstChild.style.height = "100%";
    return b;
  });
  const panes = add(card, "div", "panes", "", { gap, gridTemplateColumns: T ? "1fr" : "7fr 5fr" });
  const talk = add(panes, "div", "pane", steps[7].lines, { height: paneH });
  const list = add(panes, "div", "pane", steps[7].ledger, { height: listH });
  const lines = [...talk.querySelectorAll("li")];
  const tricks = [...list.querySelectorAll("li")];
  const marks = lines.map((l) => [...l.querySelectorAll("mark")]);
  const spoken = FILM.lines.call;
  /** When a quoted phrase has just been said. */
  const heard = (i, quote) => spoken[i].at + (spoken[i].len * (spoken[i].text.indexOf(quote) + quote.length)) / spoken[i].text.length;
  const hears = [heard(0, "power will be disconnected"), heard(1, "no time"), heard(2, "pay ten rupees")];
  const lineAt = [-9, -9, spoken[0].at - 0.15, spoken[1].at - 0.75, spoken[1].at - 0.15, spoken[2].at - 0.75, spoken[2].at - 0.15];
  const markAt = [[-9], [], [hears[0]], [], [hears[1]], [], [hears[2], hears[2]]];
  const trickAt = [-9, hears[0] + 0.25, hears[1] + 0.25, hears[2] + 0.2, hears[2] + 0.4];
  const turnAt = [hears[0] + 0.45, hears[2] + 0.45];

  const scroll = (items, times, t, room) => {
    let y = 0;
    items.forEach((e, i) => (y = mix(y, Math.max(0, e.offsetTop + e.offsetHeight - room), soft(part(t, times[i], 0.35)))));
    return y;
  };
  const middle = (e) => {
    let [x, y] = [e.offsetWidth / 2, e.offsetHeight / 2];
    for (let n = e; n !== card; n = n.offsetParent) [x, y] = [x + n.offsetLeft, y + n.offsetTop];
    return [x, y];
  };
  const spots = () => ({
    all: [wide / 2, card.offsetHeight / 2, T ? 1.54 : 1.72],
    bar: [...middle(bars), T ? 1.78 : 1.84],
    talk: [...middle(talk), T ? 1.9 : 2.75],
    list: [...middle(list), T ? 1.9 : 2.75],
  });
  const set = ([x, y, s]) => (card.style.transform = `translate(${W / 2 - x * s}px, ${H / 2 - y * s}px) scale(${s})`);

  return {
    look(name, times) {
      const [x, y, s] = spots()[name];
      set([x, y, s * times]);
    },
    /** The camera goes to what is happening: the words, then the trick they gave away, then the verdict. */
    film(t) {
      const S = spots();
      const path = T
        ? [[0, S.all], [12, S.all]]
        : [
            [0, S.all], [0.75, S.talk], [hears[0] + 0.1, S.talk], [hears[0] + 0.75, S.all], [spoken[1].at - 0.3, S.all], [spoken[1].at + 0.4, S.talk],
            [hears[1] + 0.05, S.talk], [hears[1] + 0.6, S.list], [spoken[2].at - 0.35, S.list], [spoken[2].at + 0.35, S.talk],
            [hears[2] + 0.05, S.talk], [hears[2] + 0.7, S.all], [12, S.all],
          ];
      const i = Math.max(0, path.findLastIndex(([at]) => at <= t));
      const [[a, from], [b, to]] = [path[i], path[Math.min(i + 1, path.length - 1)]];
      const p = b > a ? soft(part(t, a, b - a)) : 0;
      const spot = from.map((v, k) => mix(v, to[k], p));
      set([spot[0], spot[1], spot[2] * (1 + 0.012 * Math.sin(t * 0.8))]);
    },
    at(t) {
      const state = soft(part(t, turnAt[0], 0.4)) + soft(part(t, turnAt[1], 0.25));
      [calm, slow, stop].forEach((b, i) => {
        const now = t < turnAt[0] ? 0 : t < turnAt[1] ? 1 : 2;
        b.style.visibility = i === now ? "inherit" : "hidden";
        pose(b.firstChild, state);
      });
      const hit = t < turnAt[1] ? 0 : Math.exp(-(t - turnAt[1]) * 9);
      bars.style.transform = `scale(${1 + 0.03 * hit})`;
      lines.forEach((e, i) => {
        const p = out(part(t, lineAt[i], 0.35));
        e.style.opacity = p;
        e.style.transform = `translateY(${mix(18, 0, p)}px)`;
        marks[i].forEach((m, k) => {
          const w = soft(part(t, markAt[i][k] - 0.25, 0.4));
          Object.assign(m.style, { background: "linear-gradient(var(--pause), var(--pause)) no-repeat 0 0", backgroundSize: `${w * 100}% 100%` });
        });
      });
      tricks.forEach((e, i) => {
        const p = out(part(t, trickAt[i], 0.4));
        e.style.opacity = p;
        e.style.transform = `translateX(${mix(-28, 0, p)}px)`;
      });
      for (const [pane, y] of [[talk, scroll(lines, lineAt, t, paneH)], [list, scroll(tricks, trickAt, t, listH)]]) {
        pane.firstChild.style.transform = `translateY(${-y}px)`;
        // What has scrolled off fades out at the top edge.
        pane.style.maskImage = `linear-gradient(rgb(0 0 0 / ${1 - clamp(y / 20)}), #000 46px)`;
      }
    },
  };
}

window.ready = async (film) => {
  window.FILM = film;
  [W, H] = film.size;
  T = H > W;
  document.getElementById("site").textContent = film.screens.css;
  document.documentElement.style.setProperty("--sans", film.screens.font);
  await Promise.all([600, 700, 800, 400].map((w) => document.fonts.load(`${w} 40px "Schibsted Grotesk"`)));
  stage = document.getElementById("stage");
  Object.assign(stage.style, { width: `${W}px`, height: `${H}px` });
  for (const scene of film.scenes) {
    const box = add(stage, "div", "scene");
    scenes.push({ scene, box, draw: MAKE[scene.id](box, scene) });
  }
};
window.draw = async (t) => {
  waits = [];
  for (const { scene, box, draw } of scenes) {
    const on = t >= scene.start - 1e-6 && t < scene.start + scene.seconds - 1e-6;
    box.style.visibility = on ? "visible" : "hidden";
    if (on) draw(t - scene.start, scene);
  }
  await Promise.all(waits);
};
