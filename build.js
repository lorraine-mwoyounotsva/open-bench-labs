#!/usr/bin/env node
/* Static site builder: node build.js writes the website into ./dist. No packages needed (Node 16+). */
"use strict";
const fs = require("fs"),
  path = require("path"),
  vm = require("vm");
/* ============ CONFIG ============ */
const CONFIG = {
  name: "Open Bench Labs",
  tagline: "Free virtual science and maths labs",
  url: "https://www.example.com",
  email: "hello@example.com",
  formspree: "https://formspree.io/f/YOUR_FORM_ID",
  business: {
    legalName: "[Your legal business name]",
    address: "[Your registered business address]",
    governingLaw: "[Country whose laws govern the Terms]",
  },
  year: new Date().getFullYear(),
};
/* ================================================================ */

const SRC = path.join(__dirname, "src"),
  OUT = path.join(__dirname, "dist");
const read = (f) => fs.readFileSync(path.join(SRC, f), "utf8");
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const slug = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const cap = (s) =>
  /^[a-z][A-Z]/.test(s) ? s : s[0].toUpperCase() + s.slice(1);
function write(rel, content) {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, content);
}

/* ---------- load the simulation engines in a sandbox to read control and readout labels ---------- */
const stubCtx = () =>
  new Proxy(
    {},
    {
      get: (t, k) =>
        k === "measureText"
          ? (s) => ({ width: String(s).length * 7 })
          : k in t
            ? t[k]
            : () => ({ addColorStop() {}, data: new Uint8ClampedArray(4) }),
      set: (t, k, v) => ((t[k] = v), true),
    },
  );
const sandbox = {
  console,
  Math,
  Number,
  String,
  Array,
  Object,
  JSON,
  Uint8Array,
  Uint8ClampedArray,
  Set,
  Map,
  Infinity,
  NaN,
  isFinite,
  parseFloat,
  document: { createElement: () => ({ getContext: () => stubCtx() }) },
  matchMedia: () => ({ matches: false }),
};
sandbox.window = sandbox;
vm.createContext(sandbox);
const ENG = [
    "engines1.js",
    "engines2.js",
    "interact.js",
    "heart.js",
    "builders.js",
  ],
  DATA = [
    "featured.js",
    "labs-physics.js",
    "labs-chemistry.js",
    "labs-biology.js",
    "labs-math.js",
    "labs-engineering.js",
  ];
[...ENG, ...DATA].forEach((f) =>
  vm.runInContext(read(f), sandbox, { filename: f }),
);
const OB = sandbox.OB,
  FE = sandbox.FEATURED;

/* ---------- curriculum ---------- */
function split(r) {
  if (r.includes(";"))
    return r
      .split(";")
      .map((x) => x.trim())
      .filter(Boolean);
  const o = [];
  let d = 0,
    c = "";
  for (const ch of r) {
    if (ch === "(") d++;
    if (ch === ")") d--;
    if (ch === "," && !d) {
      o.push(c.trim());
      c = "";
    } else c += ch;
  }
  if (c.trim()) o.push(c.trim());
  return o;
}
const SUBJECTS = [
    "Physics",
    "Chemistry",
    "Biology",
    "Mathematics",
    "Engineering",
  ],
  SUBS = [];
{
  let cur = null,
    grp = null;
  read("curriculum.txt")
    .split(/\r?\n/)
    .forEach((l) => {
      l = l.trim();
      if (!l) return;
      if (SUBJECTS.includes(l)) {
        cur = { n: l, slug: slug(l), topics: [] };
        SUBS.push(cur);
        grp = null;
        return;
      }
      const i = l.indexOf(":"),
        name = i > 0 ? l.slice(0, i).trim() : l,
        rest = i > 0 ? l.slice(i + 1).trim() : "";
      if (i > 0 && !rest) {
        grp = { n: name, slug: slug(name), subs: [] };
        cur.topics.push(grp);
        return;
      }
      if (grp) {
        grp.subs.push({ n: name, d: rest ? cap(rest) : "" });
        return;
      }
      cur.topics.push({
        n: name,
        slug: slug(name),
        subs: split(rest).map((x) => ({ n: cap(x) })),
      });
    });
}
/* subtopics that use one of the nine featured simulations */
const MAP = {
  physics: {
    "projectile and circular motion": "projectile",
    "simple harmonic motion": "pendulum",
    "ohm's law": "ohm",
    resistance: "ohm",
    power: "ohm",
    "gas laws": "gas",
    "kinetic theory": "gas",
  },
  chemistry: {
    "gravimetric and volumetric analysis": "titration",
    "gas laws": "gas",
    ph: "titration",
    "strong and weak acids": "titration",
    titration: "titration",
    neutralisation: "titration",
  },
  biology: {
    "mendelian inheritance": "punnett",
    "genetic disorders": "punnett",
    populations: "ecology",
  },
  mathematics: {
    "graphs and equations": "waves",
    functions: "waves",
    "differential equations": "ecology",
    "mathematical modelling": "ecology",
  },
  engineering: { "mechanisms (gears, cams, linkages)": "gears" },
};
const HOME_FEAT = {
  pendulum: "physics/oscillations-and-waves/simple-harmonic-motion.html",
  projectile: "physics/mechanics/projectile-and-circular-motion.html",
  ohm: "physics/electricity/ohm-s-law.html",
  titration: "chemistry/acids-bases-and-salts/titration.html",
  gas: "physics/thermal-physics/gas-laws.html",
  punnett: "biology/genetics/mendelian-inheritance.html",
  ecology: "biology/ecology/populations.html",
  waves: "mathematics/trigonometry/graphs-and-equations.html",
  gears: "engineering/mechanical/mechanisms-gears-cams-linkages.html",
};

/* resolve every subtopic to a lab definition */
const missing = [];
SUBS.forEach((S) =>
  S.topics.forEach((T) => {
    T.url = `${S.slug}/${T.slug}/index.html`;
    T.subs.forEach((x) => {
      const k = x.n.toLowerCase();
      x.slug = slug(x.n);
      x.url = `${S.slug}/${T.slug}/${x.slug}.html`;
      const f = (MAP[S.slug] || {})[k];
      if (f) {
        x.f = f;
        x.def = FE.find((d) => d.id === f);
        return;
      }
      const sp = ((OB.L[S.slug] || {})[T.slug] || {})[k];
      if (!sp) {
        missing.push(x.url);
        return;
      }
      x.spec = sp;
      x.key = k;
      x.def = OB.make(sp, x.url, x.n, S.n);
    });
  }),
);
if (missing.length) {
  console.error("No lab configured for:\n" + missing.join("\n"));
  process.exit(1);
}
const total = (S) => S.topics.reduce((a, T) => a + T.subs.length, 0),
  ALL = SUBS.reduce((a, S) => a + total(S), 0);

/* ---------- shared look ---------- */
const COL = {
  physics: ["var(--phy)", "#fff", "var(--phy)"],
  chemistry: ["var(--che)", "#fff", "var(--che)"],
  biology: ["var(--bio)", "#fff", "var(--bio)"],
  mathematics: ["var(--mat)", "#111", "light-dark(#7a5a00,#ffd257)"],
  engineering: ["var(--eng)", "#fff", "var(--eng)"],
};
const sty = (s) => `--c:${COL[s][0]};--on:${COL[s][1]};--t:${COL[s][2]}`;
const ICON = {
  physics:
    '<circle cx="40" cy="40" r="5" fill="currentColor"/><ellipse cx="40" cy="40" rx="32" ry="12"/><ellipse cx="40" cy="40" rx="32" ry="12" transform="rotate(60 40 40)"/><ellipse cx="40" cy="40" rx="32" ry="12" transform="rotate(-60 40 40)"/>',
  chemistry:
    '<path d="M31 8h18M34 8v22L16 64a6 6 0 0 0 5 9h38a6 6 0 0 0 5-9L46 30V8"/><path d="M22 52h36"/><circle cx="36" cy="62" r="3" fill="currentColor"/><circle cx="47" cy="58" r="2" fill="currentColor"/>',
  biology:
    '<path d="M26 6c0 18 28 18 28 34S26 56 26 74M54 6c0 18-28 18-28 34s28 16 28 34"/><path d="M30 16h20M28 40h24M30 64h20M34 28h12M34 52h12"/>',
  mathematics:
    '<path d="M10 70h62M14 74V8"/><path d="M18 62C30 10 46 10 58 40s10 20 14 6"/><circle cx="38" cy="18" r="3" fill="currentColor"/>',
  engineering:
    '<circle cx="40" cy="40" r="22" stroke-width="10" stroke-dasharray="7 6.8"/><circle cx="40" cy="40" r="15"/><circle cx="40" cy="40" r="5" fill="currentColor"/>',
};
const svg = (s) =>
  `<svg viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[s]}</svg>`;
const DESC = {
  physics:
    "Motion, forces, energy, waves and electricity, down to the quantum and out to the cosmos.",
  chemistry:
    "Atoms, bonding and reactions, and the chemistry behind materials, medicines and industry.",
  biology:
    "Cells, genetics, evolution, the human body and the ecosystems that connect all life.",
  mathematics:
    "Number, algebra, geometry, statistics and calculus: the language every science runs on.",
  engineering:
    "Mechanical, electrical, civil, chemical and control systems: science put to work.",
};
const LOGO =
  '<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><path d="M11 3h8v2h-1v7l7 11a3 3 0 0 1-2.6 4.5H7.6A3 3 0 0 1 5 23l7-11V5h-1z" fill="#fff"/><path d="M8.5 21h13l1.6 2.6c.4.7-.1 1.4-.8 1.4H7.7c-.8 0-1.2-.8-.8-1.4z" fill="#ffcc33"/><circle cx="14" cy="17" r="1.4" fill="#2b3cff"/></svg>';

function page({
  rel,
  title,
  desc,
  body,
  current,
  scripts = [],
  crumbs,
  tail = "",
}) {
  const root = "../".repeat(rel.split("/").length - 1),
    canon = CONFIG.url + "/" + rel.replace(/index\.html$/, "");
  const ld = crumbs
    ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c[0], item: CONFIG.url + "/" + c[1].replace(/index\.html$/, "") })) }).replace(/</g, "\\u003c")}</script>`
    : "";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canon)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${esc(canon)}">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30"><rect width="30" height="30" rx="7" fill="#2b3cff"/>' + LOGO.replace(/<\/?svg[^>]*>/g, "") + "</svg>")}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${root}assets/css/site.css">

${ld}
</head>
<body data-root="${root}">
<header class="top"><div class="in">
 <a class="logo" href="${root}index.html">${LOGO}${esc(CONFIG.name)}</a>
 <button class="menu" type="button" aria-expanded="false" aria-controls="nav" onclick="var o=this.parentNode.classList.toggle('open');this.setAttribute('aria-expanded',o)"><span class="bars" aria-hidden="true"></span>Menu</button>
 <nav class="links" id="nav" aria-label="Subjects">${SUBS.map((S) => `<a href="${root}${S.slug}/index.html"${current === S.slug ? ' aria-current="page"' : ""}>${S.n}</a>`).join("")}<a href="${root}about.html"${current === "about" ? ' aria-current="page"' : ""}>About</a><a class="m-only" href="${root}terms.html">Terms &amp; Conditions</a><a class="m-only" href="${root}privacy.html">Privacy Policy</a></nav>
</div></header>
${body}
<footer class="band"><div class="wrap">
 <div><b>${esc(CONFIG.name)}</b><p style="margin-top:8px">${esc(CONFIG.tagline)}. ${ALL} interactive labs for every learner and teacher.</p><p style="margin-top:12px">© ${CONFIG.year} ${esc(CONFIG.name)}</p></div>
 <div><b>Subjects</b><ul>${SUBS.map((S) => `<li><a href="${root}${S.slug}/index.html">${S.n}</a></li>`).join("")}</ul></div>
 <div><b>Site</b><ul><li><a href="${root}about.html">About</a></li><li><a href="${root}contact.html">Contact &amp; support</a></li></ul></div>
 <div><b>Legal</b><ul><li><a href="${root}terms.html">Terms &amp; Conditions</a></li><li><a href="${root}privacy.html">Privacy Policy</a></li></ul></div>
</div></footer>
<script src="${root}assets/js/engines.js"></script><script src="${root}assets/js/labs.js"></script>${scripts.map((s) => `<script src="${root}assets/js/${s}"></script>`).join("")}<script src="${root}assets/js/app.js"></script>${tail}
</body>
</html>
`;
}
const crumbsHtml = (root, items) =>
  `<nav class="crumbs" aria-label="Breadcrumb">${items.map((c, i) => (i === items.length - 1 ? `<b>${esc(c[0])}</b>` : `<a href="${root}${c[1]}">${esc(c[0])}</a><span>›</span>`)).join("")}</nav>`;
const labAttrs = (S, T, x) =>
  x.f
    ? `data-f="${x.f}" data-sn="${S.n}"`
    : `data-s="${S.slug}" data-t="${T.slug}" data-k="${esc(x.key)}" data-n="${esc(x.n)}" data-sn="${S.n}"`;

/* ---------- home ---------- */
function home() {
  const rel = "index.html",
    root = "";
  const body = `<section class="band hero"><div class="wrap">
 <div class="hero-top"><h1>Science labs that run in a browser tab</h1><div><p>${ALL} free interactive simulations where learners form a hypothesis, change the variables and measure what happens. Physics, chemistry, biology, maths and engineering, for schools without a lab, and for university and technical training. No sign-up, nothing to install.</p>
 <div class="cta"><a class="btn solid" href="#subjects">Explore subjects</a><a class="btn" href="#how">How it works</a></div></div></div>
 <div class="bench"><div class="fig"><canvas id="heroCv" aria-label="Live simulation"></canvas></div><div class="side">
  <p class="hint" id="heroHint" hidden></p><div class="tabs" id="heroTabs">${[
    ["pendulum", "Pendulum"],
    ["projectile", "Projectile"],
    ["ohm", "Circuit"],
  ]
    .map(
      ([id, l], i) =>
        `<button data-id="${id}" data-url="${HOME_FEAT[id]}" aria-pressed="${!i}">${l}</button>`,
    )
    .join("")}</div>
  <div id="heroCtl" style="display:grid;gap:10px"></div><div class="reads" id="heroRead"></div>
  <div class="row"><button class="sbtn" id="heroPlay">Pause</button><a class="sbtn pri" id="heroOpen" href="${HOME_FEAT.pendulum}" style="display:inline-flex;align-items:center;text-decoration:none">Open full lab</a></div></div></div>
</div></section>
<div class="strip">${SUBS.map((S) => `<a href="${S.slug}/index.html"><b>${S.n}</b><span>${S.topics.length} topics · ${total(S)} labs</span></a>`).join("")}</div>
<section class="band" id="subjects"><div class="wrap">
 <div class="head"><h2>Choose a subject</h2><div class="search"><input type="search" id="q" placeholder="Search all ${ALL} labs, e.g. osmosis" aria-label="Search labs"><div class="hits" id="hits"></div></div></div>
 <div class="subjects">${SUBS.map((S) => `<a class="subj" href="${S.slug}/index.html" style="${sty(S.slug)}"><div class="sart gridbg">${svg(S.slug)}</div><div class="sbody"><h3 style="font-size:22px">${S.n}</h3><p>${DESC[S.slug]}</p><div class="meta"><span>${S.topics.length} topics</span><span class="ready">${total(S)} labs</span></div></div></a>`).join("")}</div>
 
</div></section>
<section class="band paper" id="how"><div class="wrap">
 <div class="head"><h2>Every lab works like a real one</h2><p>Each simulation follows the same inquiry loop, and every diagram can be dragged, tapped and explored directly, so learners experiment instead of just watching.</p></div>
 <div class="steps">
  <div class="step"><i>?</i><h3>Ask a question</h3><p>Every lab opens with a guiding question, from “What sets a pendulum’s period?” to “Where is the equivalence point?”</p></div>
  <div class="step"><i>H</i><h3>Write a hypothesis</h3><p>Learners note a prediction in the lab notebook before touching a slider.</p></div>
  <div class="step"><i>Δ</i><h3>Get hands-on</h3><p>Drag the pendulum, aim the launcher, move charges and lenses, or stir the particles. Sliders and live readings follow along.</p></div>
  <div class="step"><i>✓</i><h3>Record and conclude</h3><p>Each trial is logged to a data table that can be copied into a lab report.</p></div>
 </div>
</div></section>
<section class="band"><div class="wrap">
 <div class="head"><h2>Build your own experiment</h2><p>Set up exactly what your question shows, then measure it.</p></div>
 <div class="grid">${[
   [
     "physics/electricity/series-and-parallel-circuits.html",
     "Circuit builder",
     "Place cells, bulbs, resistors, switches, ammeters and voltmeters anywhere. A real circuit solver gives every current and voltage.",
     "physics",
     "electricity",
     "series and parallel circuits",
     "Series and parallel circuits",
     "Physics",
   ],
   [
     "mathematics/geometry/circle-theorems.html",
     "Circle theorem builder",
     "Add points, chords, radii and tangents to match any exam diagram. Every angle is measured and the theorem is named.",
     "mathematics",
     "geometry",
     "circle theorems",
     "Circle theorems",
     "Mathematics",
   ],
   [
     "biology/the-heart/blood-flow-through-the-heart.html",
     "The beating heart",
     "A pumping heart with timed valves, real pressures, an ECG and lub-dub heart sounds.",
     "biology",
     "the-heart",
     "blood flow through the heart",
     "Blood flow through the heart",
     "Biology",
   ],
 ]
   .map(
     ([u, t, d, s1, t1, k1, n1, sn1]) =>
       `<a class="card" href="${u}" data-s="${s1}" data-t="${t1}" data-k="${k1}" data-n="${n1}" data-sn="${sn1}"><div class="fig"><canvas data-thumb></canvas></div><div class="body"><h3>${t}</h3><p>${d}</p></div></a>`,
   )
   .join("")}</div>
</div></section>
<section class="band"><div class="wrap">
 <div class="head"><h2>Featured labs</h2><p>Nine flagship simulations. Each thumbnail is the simulation itself, running on your device.</p></div>
 <div class="grid">${FE.map((d) => `<a class="card" href="${HOME_FEAT[d.id]}" data-f="${d.id}"><div class="fig"><canvas data-thumb></canvas></div><div class="body"><span class="meta"><span>${d.sub}</span></span><h3>${esc(d.t)}</h3><p>${esc(d.d)}</p></div></a>`).join("")}</div>
</div></section>
<section class="band free"><div class="wrap">
 <div class="head"><h2>Free for everyone</h2><p>Every lab is free to use, for students, teachers and trainers anywhere.</p></div>
 <div class="feat">
  <div><h3>No sign-up</h3><p>Open any lab and start experimenting. There are no accounts or passwords.</p></div>
  <div><h3>Works on any device</h3><p>Phones, tablets, Chromebooks and laptops, in any modern browser.</p></div>
  <div><h3>Share a link</h3><p>Every lab has its own page, so teachers can send students straight to it.</p></div>
  <div><h3>Safe experiments</h3><p>Acids, radiation and high voltages without any of the risk or the cost.</p></div>
  <div><h3>Notebook built in</h3><p>Hypotheses and trial tables stay on the page for writing up.</p></div>
  <div><h3>From school to university</h3><p>Labs cover K-12, higher education and technical training.</p></div>
 </div>
</div></section>`;
  write(
    rel,
    page({
      rel,
      title: `${CONFIG.name}: ${ALL} free interactive science and maths simulations`,
      desc: `${ALL} free virtual lab simulations for physics, chemistry, biology, maths and engineering. Change variables, run experiments and record results in your browser.`,
      body,
      scripts: ["catalog.js"],
    }),
  );
}

/* ---------- subject pages ---------- */
function subjectPage(S) {
  const rel = `${S.slug}/index.html`,
    root = "../";
  const body = `<main class="band"><div class="wrap">${crumbsHtml(root, [
    ["Home", "index.html"],
    [S.n, rel],
  ])}
 <div class="sban gridbg" style="${sty(S.slug)}">${svg(S.slug)}<div><h1>${S.n} simulations</h1><p>${DESC[S.slug]} ${S.topics.length} topics and ${total(S)} free interactive labs.</p></div></div>
 <div class="head"><h2>Topics</h2><div class="search"><input type="search" id="q" data-subject="${S.n}" placeholder="Search ${S.n.toLowerCase()} labs" aria-label="Search ${S.n} labs"><div class="hits" id="hits"></div></div></div>
 <div class="topics">${S.topics
   .map(
     (T) =>
       `<a class="topic" href="${T.slug}/index.html" style="${sty(S.slug)}"><h3>${esc(T.n)}</h3><p>${esc(
         T.subs
           .slice(0, 4)
           .map((x) => x.n)
           .join(" · "),
       )}${T.subs.length > 4 ? " …" : ""}</p><div class="meta"><span class="ready">${T.subs.length} lab${T.subs.length > 1 ? "s" : ""}</span></div></a>`,
   )
   .join("")}</div>
 
</div></main>`;
  write(
    rel,
    page({
      rel,
      title: `Free ${S.n} Simulations and Virtual Labs | ${CONFIG.name}`,
      desc: `${total(S)} free interactive ${S.n.toLowerCase()} simulations across ${S.topics.length} topics. ${DESC[S.slug]}`,
      body,
      current: S.slug,
      scripts: ["catalog.js"],
      crumbs: [
        ["Home", "index.html"],
        [S.n, rel],
      ],
    }),
  );
}

/* ---------- topic pages ---------- */
function topicPage(S, T, i) {
  const rel = T.url,
    root = "../../",
    pr = S.topics[i - 1],
    nx = S.topics[i + 1];
  const body = `<main class="band"><div class="wrap">${crumbsHtml(root, [
    ["Home", "index.html"],
    [S.n, `${S.slug}/index.html`],
    [T.n, rel],
  ])}
 <div class="sban gridbg" style="${sty(S.slug)}">${svg(S.slug)}<div><div class="k">${S.n}</div><h1>${esc(T.n)}</h1><p>${T.subs.length} interactive lab${T.subs.length > 1 ? "s" : ""} for ${esc(T.n.toLowerCase())}. Pick one to start experimenting.</p></div></div>
 <div class="tiles" style="${sty(S.slug)}">${T.subs.map((x) => `<a class="tile" href="${x.slug}.html" ${labAttrs(S, T, x)}><div class="fig"><canvas data-thumb></canvas></div><b>${esc(x.n)}</b>${x.d ? `<span style="color:var(--mut);font-weight:400">${esc(x.d)}</span>` : ""}<span>Open lab →</span></a>`).join("")}</div>
 
 <div class="pn">${pr ? `<a class="btn" href="../${pr.slug}/index.html">← ${esc(pr.n)}</a>` : "<span></span>"}${nx ? `<a class="btn" href="../${nx.slug}/index.html">${esc(nx.n)} →</a>` : `<a class="btn" href="../index.html">All ${S.n} topics</a>`}</div>
</div></main>`;
  write(
    rel,
    page({
      rel,
      title: `${T.n}: ${S.n} Simulations | ${CONFIG.name}`,
      desc: `Free interactive ${T.n.toLowerCase()} simulations: ${T.subs.map((x) => x.n).join(", ")}.`.slice(
        0,
        300,
      ),
      body,
      current: S.slug,
      crumbs: [
        ["Home", "index.html"],
        [S.n, `${S.slug}/index.html`],
        [T.n, rel],
      ],
    }),
  );
}

/* ---------- lab pages ---------- */
function describeControls(def) {
  return def.c
    .map((c) =>
      c[2] === "sel"
        ? `<li><b>${esc(c[1])}:</b> ${esc(c[3].join(", "))}</li>`
        : `<li><b>${esc(c[1])}:</b> from ${c[2]} to ${c[3]}${c[6] ? " " + esc(c[6]) : ""}</li>`,
    )
    .join("");
}
function readLabels(def) {
  try {
    const p = {};
    def.c.forEach((c) => (p[c[0]] = c[2] === "sel" ? c[4] : c[5]));
    const s = def.init(p);
    if (def.step) for (let i = 0; i < 20; i++) def.step(s, p, 0.03);
    return def.read(s, p).map((r) => r[0]);
  } catch (e) {
    return [];
  }
}
function labPage(S, T, x, i) {
  const rel = x.url,
    root = "../../",
    def = x.def,
    q = x.spec ? x.spec.q : def.q,
    isSort = x.spec && x.spec.e === "sort",
    prev = T.subs[i - 1],
    next = T.subs[i + 1];
  const about = isSort
    ? `<h3>What you’ll do</h3><p>Sort ${x.spec.items.length} items into ${x.spec.cats.length} groups: ${esc(x.spec.cats.join(", "))}. Tap an item, then tap the group it belongs to. Correct answers lock into place, and your accuracy is tracked.</p>
  <h3>Try this</h3><ol><li>Before you start, predict which group will be the hardest.</li><li>Sort every item, then press Record trial to log your score.</li><li>Press Reset and try again to beat your accuracy, or switch the mode to Show answers to check.</li></ol>`
    : `<h3>What you can change</h3><ul>${describeControls(def)}</ul><h3>What you can measure</h3><ul>${readLabels(
        def,
      )
        .map((l) => `<li>${esc(l)}</li>`)
        .join("")}</ul>
  <h3>Try this</h3><ol><li>Write your hypothesis in the notebook before you change anything.</li><li>Change one control at a time, and press Record trial after each change.</li><li>Compare the trial table with your prediction. Was your hypothesis right? What pattern do you see?</li></ol>`;
  const body = `<main class="band"><div class="wrap">${crumbsHtml(root, [
    ["Home", "index.html"],
    [S.n, `${S.slug}/index.html`],
    [T.n, T.url],
    [x.n, rel],
  ])}
 <header class="labhead"><span class="chip">${S.n} · ${esc(T.n)}</span><h1>${esc(x.n)}</h1><p class="q">${esc(q)}</p></header>
 <section class="lab" id="lab" ${labAttrs(S, T, x)}>
  <div class="fig"><canvas id="labCv" aria-label="${esc(x.n)} simulation"></canvas><noscript><p style="padding:20px">This simulation needs JavaScript turned on.</p></noscript></div>
  <div class="side">
   <p class="hint" id="hint" hidden></p>
   <label style="font-size:14px;font-weight:500;display:grid;gap:4px">Your hypothesis<textarea id="hyp" rows="2" placeholder="I predict that…"></textarea></label>
   <div id="ctl" style="display:grid;gap:10px"></div><div class="reads" id="rd"></div>
   <div class="row"><button class="sbtn" id="play">Pause</button><button class="sbtn" id="rst">Reset</button><button class="sbtn pri" id="rec">Record trial</button></div>
  </div>
 </section>
 <section class="trials"><div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px"><h2 style="font-size:20px">Trial data</h2><div class="row"><button class="sbtn" id="cpy">Copy table</button><button class="sbtn" id="clr">Clear</button></div></div><div class="scroll" id="tab"></div></section>
 
 <div class="cols">
  <section class="prose"><h2>About this lab</h2><p>${esc(x.n)} is a free, hands-on ${S.n.toLowerCase()} simulation in the ${esc(T.n.toLowerCase())} topic. ${esc(q)}${x.d ? " It covers " + esc(x.d.toLowerCase()) + "." : ""}</p>${def.hint ? `<h3>Hands-on</h3><p>${esc(def.hint)}</p>` : ""}${about}</section>
  <aside><h2 style="font-size:22px;margin-bottom:12px">More in ${esc(T.n)}</h2><ul class="more">${T.subs.map((y) => `<li><a href="${y.slug}.html"${y === x ? ' aria-current="page"' : ""}>${esc(y.n)}</a></li>`).join("")}</ul></aside>
 </div>
 <div class="pn">${prev ? `<a class="btn" href="${prev.slug}.html">← ${esc(prev.n)}</a>` : "<span></span>"}${next ? `<a class="btn" href="${next.slug}.html">${esc(next.n)} →</a>` : `<a class="btn" href="index.html">All ${esc(T.n)} labs</a>`}</div>
 
</div></main>`;
  write(
    rel,
    page({
      rel,
      title: `${x.n}: Free Interactive ${S.n} Simulation | ${CONFIG.name}`,
      desc: q,
      body,
      current: S.slug,
      crumbs: [
        ["Home", "index.html"],
        [S.n, `${S.slug}/index.html`],
        [T.n, T.url],
        [x.n, rel],
      ],
    }),
  );
}

/* ---------- info pages ---------- */
function info(rel, title, desc, html, current) {
  write(
    rel,
    page({
      rel,
      title: `${title} | ${CONFIG.name}`,
      desc,
      current,
      body: `<main class="band"><div class="wrap prose">${crumbsHtml("", [
        ["Home", "index.html"],
        [title, rel],
      ])}${html}</div></main>`,
    }),
  );
}
/* ---------- legal pages ---------- */
const BIZ = () => CONFIG.business,
  TODAY = new Date().toISOString().slice(0, 10);
const legalNote = `<p class="note">Last updated ${TODAY}</p>`;
function termsPage() {
  const b = BIZ();
  info(
    "terms.html",
    "Terms & Conditions",
    `The terms that apply when you use ${CONFIG.name}.`,
    `<h1>Terms &amp; Conditions</h1>${legalNote}
 <h2>1. Who we are</h2><p>${esc(CONFIG.name)} is operated by ${esc(b.legalName)}, ${esc(b.address)} (“we”, “us”). You can contact us at <b>${esc(CONFIG.email)}</b>.</p>
 <h2>2. Accepting these terms</h2><p>By using ${esc(CONFIG.name)} you agree to these Terms &amp; Conditions and to our <a href="privacy.html">Privacy Policy</a>. If you do not agree, please do not use the site.</p>
 <h2>3. The service</h2><p>${esc(CONFIG.name)} is a free library of interactive digital laboratory simulations for learning. It is for students, teachers and schools, especially schools that do not have access to a physical laboratory. Simulations are educational models: some use simplified equations, and they complement rather than replace real practical work and professional advice.</p>
 <h2>4. Free access</h2><p>The site and its labs are provided free of charge. You do not need an account, and we do not take payments for access.</p>
 <h2>5. Acceptable use</h2><p>You must not use the site to break the law; commit fraud or send spam; copy, resell or redistribute the simulations or their code for profit; infringe anyone’s intellectual property; or interfere with the site’s security, including by uploading malware, probing for weaknesses, overloading the service, or scraping it with automated tools.</p>
 <h2>6. Intellectual property</h2><p>We own ${esc(CONFIG.name)}, its simulations, text, graphics and code, and all intellectual property in them. You may use the labs for personal study, classroom teaching and other non-commercial educational purposes. Using the site does not transfer any ownership to you.</p>
 <h2>7. Availability</h2><p>We work to keep the site running and accurate, but we do not guarantee that it will always be available, uninterrupted or free of errors. We may change, add or remove labs and features.</p>
 <h2>8. Suspension and termination</h2><p>We may suspend or restrict access to the site if you materially breach these terms, if there is a security or abuse risk, or after repeated or serious violations.</p>
 <h2>9. Liability</h2><p>To the extent the law allows, we are not liable for indirect or consequential loss arising from your use of the site, because the service is provided free of charge. Nothing in these terms limits liability that cannot be limited by law, or your statutory rights as a consumer.</p>
 <h2>10. Changes to these terms</h2><p>We may update these terms. We will post the new version here with a new date.</p>
 <h2>11. Governing law</h2><p>These terms are governed by the laws of ${esc(b.governingLaw)}, without affecting any mandatory consumer protections in the country where you live.</p>
 <h2>12. Contact</h2><p>For questions about these terms, email <b>${esc(CONFIG.email)}</b> or use our <a href="contact.html">contact form</a>.</p>`,
    "terms",
  );
}
function privacyPage() {
  const b = BIZ();
  info(
    "privacy.html",
    "Privacy Policy",
    "How " + CONFIG.name + " collects, uses and protects personal data.",
    `<h1>Privacy Policy</h1>${legalNote}
 <h2>Who we are</h2><p>${esc(CONFIG.name)} is operated by ${esc(b.legalName)}, ${esc(b.address)}. We are the data controller for the personal data described here. Privacy contact: <b>${esc(CONFIG.email)}</b>.</p>
 <h2>What we collect and why</h2><ul>
 <li><b>Messages you send us</b> (name, email and message through the contact form or email): to reply to you. Legal basis: our legitimate interest in answering enquiries.</li>
 <li><b>Technical data</b> (IP address, browser type and pages requested, recorded by our hosting provider): to keep the site secure and working. Legal basis: legitimate interest.</li>
 <li><b>Lab notes</b> you type into a lab are saved only in your own browser’s local storage and are never sent to us.</li></ul>
 <p>We do not require accounts, we do not take payments, and we do not collect payment details.</p>
 <h2>Who we share data with</h2><p>We share personal data only with: our website hosting provider; ${CONFIG.formspree.includes("YOUR_FORM_ID") ? "our email provider" : "Formspree (to deliver contact-form messages) and our email provider"}; Google Fonts, which receives your IP address when the site loads its typefaces; professional advisers where needed; and authorities where the law requires it. We do not sell personal data.</p>
 <h2>International transfers</h2><p>Some of these providers process data outside your country. Where data leaves the UK or EEA, we rely on adequacy decisions or standard contractual clauses (or the UK IDTA) to protect it.</p>
 <h2>How long we keep data</h2><p>Contact messages are kept for up to 24 months. Hosting logs are kept for a short period, usually under 90 days.</p>
 <h2>Your rights</h2><p>Depending on where you live, you can ask to access, correct or delete your personal data, restrict or object to how we use it, receive a copy in a portable format, and withdraw consent where we rely on it. You can also complain to your data protection authority. Email <b>${esc(CONFIG.email)}</b> and we will respond within one month.</p>
 <h2>Security</h2><p>We use HTTPS throughout the site and limit who can access personal data.</p>
 <h2>Cookies</h2><p>We don’t use advertising or tracking cookies. The site uses your browser’s local storage to keep your lab notes on your own device.</p>
 <h2>Children</h2><p>The site is free and designed for learners of all ages, and no account is needed. We do not knowingly collect personal data from children. If a young person sends us a message, a parent, guardian or teacher can ask us to delete it.</p>
 <h2>Changes</h2><p>If we change this policy, we will post the new version here with a new date.</p>`,
    "privacy",
  );
}

function infoPages() {
  termsPage();
  info(
    "about.html",
    "About",
    "About " +
      CONFIG.name +
      ": free interactive science and maths simulations.",
    `<h1>About ${esc(CONFIG.name)}</h1>
 <p>${esc(CONFIG.name)} is a free library of ${ALL} interactive simulations covering physics, chemistry, biology, mathematics and engineering. Each lab is a small virtual experiment: you ask a question, make a prediction, change the variables and record what happens.</p>
 <p>The labs are built for learners from school through university and technical training, and for teachers who want a quick, safe demonstration or a homework activity. Open Bench Labs is especially for schools that have no laboratory or lack the equipment to run practical work, so students can still test ideas and see results for themselves. Everything runs in the browser on phones, tablets and computers, with nothing to install and no accounts.</p>
 
 <h2>A note on accuracy</h2><p>Simulations are models. Some labs use simplified equations so the key idea is easy to see, and those labs say so in their readings. They complement real practical work rather than replace it.</p>
 <h2>Get in touch</h2><p>Spotted a mistake, or want a lab for a topic we don’t cover yet? <a href="contact.html">Contact us</a>.</p>`,
    "about",
  );
  privacyPage();
  info(
    "contact.html",
    "Contact",
    "Contact " + CONFIG.name + ".",
    `<h1>Contact us</h1><p>Questions, corrections or ideas for new labs are welcome. Email <b>${esc(CONFIG.email)}</b> or use the form below.</p>
 <form class="contact" id="contactForm" action="${esc(CONFIG.formspree)}" method="POST" style="margin-top:20px">
  <label>Name<input type="text" name="name" required autocomplete="name"></label><label>Email<input type="email" name="email" required autocomplete="email"></label>
  <label>Message<textarea name="message" rows="5" required></textarea></label><div><button class="btn solid" type="submit">Send message</button></div><p class="note" id="formMsg" hidden role="status"></p></form>`,
  );
  write(
    "404.html",
    page({
      rel: "404.html",
      title: "Page not found | " + CONFIG.name,
      desc: "Page not found.",
      body: `<main class="band"><div class="wrap prose"><h1>Page not found</h1><p>That lab may have moved. <a href="/index.html">Go to the home page</a> and search for it.</p></div></main>`,
    }),
  );
}

/* ---------- build ---------- */
fs.rmSync(OUT, { recursive: true, force: true });
write("assets/css/site.css", read("site.css"));
write("assets/js/engines.js", ENG.map(read).join("\n"));
write("assets/js/labs.js", DATA.map(read).join("\n"));
write("assets/js/app.js", read("app.js"));
const CAT = [];
SUBS.forEach((S) =>
  S.topics.forEach((T) =>
    T.subs.forEach((x) => CAT.push([S.n, T.n, x.n, x.url])),
  ),
);
write("assets/js/catalog.js", "window.CATALOG=" + JSON.stringify(CAT) + ";\n");
home();
infoPages();
SUBS.forEach((S) => {
  subjectPage(S);
  S.topics.forEach((T, i) => {
    topicPage(S, T, i);
    T.subs.forEach((x, j) => labPage(S, T, x, j));
  });
});
const urls = [
  "",
  "about.html",
  "contact.html",
  "terms.html",
  "privacy.html",
  ...SUBS.map((S) => S.slug + "/"),
  ...SUBS.flatMap((S) => S.topics.map((T) => `${S.slug}/${T.slug}/`)),
  ...CAT.map((c) => c[3]),
];
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${CONFIG.url}/${u}</loc></url>`).join("\n")}\n</urlset>\n`,
);
write(
  "robots.txt",
  `User-agent: *\nAllow: /\nSitemap: ${CONFIG.url}/sitemap.xml\n`,
);
console.log(
  `Built ${CAT.length} lab pages, ${SUBS.reduce((a, S) => a + S.topics.length, 0)} topic pages, ${SUBS.length} subject pages into ./dist`,
);
