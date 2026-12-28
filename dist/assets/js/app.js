/* OpenBench site runtime: renders labs, thumbnails, the home-page bench and search */
(function () {
  "use strict";
  const OB = window.OB,
    FE = window.FEATURED || [],
    ROOT = document.body.dataset.root || "";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  function pal() {
    const t = document.documentElement.dataset.theme;
    const dk =
      t === "dark" ||
      (t !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
    return dk
      ? {
          bg: "#11141b",
          ink: "#eef0f4",
          mut: "#a2a9b5",
          line: "#2a2f3a",
          grid: "#1b1f29",
          acc: "#7d8bff",
          yel: "#ffd257",
          cor: "#ff7a5f",
          pk: "#ff6fb0",
          grn: "#3ccf8a",
          pp: "#1a1e28",
        }
      : {
          bg: "#ffffff",
          ink: "#0f1115",
          mut: "#585e68",
          line: "#cfd3d9",
          grid: "#eef0f3",
          acc: "#2b3cff",
          yel: "#f2b705",
          cor: "#e8452a",
          pk: "#ff4f9a",
          grn: "#138a52",
          pp: "#f3f4f1",
        };
  }
  function fit(cv) {
    const r = cv.getBoundingClientRect(),
      d = devicePixelRatio || 1,
      w = Math.max(1, r.width | 0),
      h = Math.max(1, r.height | 0);
    if (cv.width !== w * d || cv.height !== h * d) {
      cv.width = w * d;
      cv.height = h * d;
    }
    const x = cv.getContext("2d");
    x.setTransform(d, 0, 0, d, 0, 0);
    return [x, w, h];
  }
  const TINT = {
    physics: "#2b3cff",
    chemistry: "#e8452a",
    biology: "#138a52",
    mathematics: "#7a1fa2",
    engineering: "#d97706",
  };
  function render(cv, lab, K) {
    const [x, w, h] = fit(cv);
    if (w < 10) return;
    x.clearRect(0, 0, w, h);
    const sn = (
      lab.def.sub ||
      (cv.closest("[data-sn]") || { dataset: {} }).dataset.sn ||
      ""
    )
      .toLowerCase()
      .split(" ")[0];
    K = Object.assign({}, K, {
      tint: TINT[sn],
      pur: "#7a1fa2",
      tea: "#0891b2",
    });
    try {
      lab.def.draw(x, w, h, lab.s, lab.p, K);
    } catch (e) {
      console.error(e);
    }
  }
  const cache = {};
  function getDef(el) {
    if (!el) return null;
    const d = el.dataset;
    if (d.f) return FE.find((q) => q.id === d.f) || null;
    const key = d.s + "|" + d.t + "|" + d.k;
    if (cache[key]) return cache[key];
    const sp = ((OB.L[d.s] || {})[d.t] || {})[d.k];
    if (!sp) return null;
    return (cache[key] = OB.make(sp, key, d.n || "", d.sn || ""));
  }
  function Lab(def) {
    const p = {};
    def.c.forEach((c) => (p[c[0]] = c[2] === "sel" ? c[4] : c[5]));
    return { def, p, s: def.init(p), run: true };
  }
  function warm(lab) {
    if (lab.def.step) {
      const n = lab.def.id === "ecology" ? 480 : lab.def.warm || 40;
      for (let i = 0; i < n; i++) lab.def.step(lab.s, lab.p, 0.03);
    }
  }
  /* typed values may go beyond the slider (question papers rarely match slider ranges), within limits that keep each model stable */
  function hard(c) {
    if (Array.isArray(c[7])) return c[7];
    const mn = c[2],
      mx = c[3],
      sp = mx - mn,
      u = (c[6] || "").trim(),
      lb = c[1].toLowerCase();
    if (u === "°") {
      const cap = mx <= 90 ? 90 : mx <= 180 ? 180 : 360;
      return [mn >= 0 ? 0 : -cap, cap];
    }
    if (u.startsWith("%")) return [mn >= 0 ? 0 : mn, mx <= 100 ? 100 : mx * 4];
    if (/\bph\b/.test(lb)) return [0, 14];
    if (!u && mn >= 0 && mx <= 1)
      return [mn > 0 ? mn / 4 : 0, lb.includes("friction") ? 1.5 : 1];
    let lo = mn > 0 ? mn / 4 : mn < 0 ? mn - sp * 0.5 : 0,
      hi = mx > 0 ? mx * 4 : mx + sp * 0.5;
    if (c[4] >= 1 && Number.isInteger(mn)) lo = Math.ceil(lo);
    return [lo, hi];
  }
  function reinit(lab) {
    if (
      !(
        lab.def.keep ||
        ["titration", "ohm", "waves", "gears"].includes(lab.def.id)
      )
    )
      lab.s = lab.def.init(lab.p);
  }
  function setVal(lab, c, v, after) {
    const [lo, hi] = hard(c);
    if (!isFinite(v)) return false;
    v = Math.min(hi, Math.max(lo, v));
    lab.p[c[0]] = v;
    reinit(lab);
    after && after();
    return true;
  }
  const NUM = /-?\d+(?:[.,]\d+)?/g;
  function matchCtl(def, p, str) {
    str = String(str);
    const nums = (str.match(NUM) || []).map((n) =>
      parseFloat(n.replace(",", ".")),
    );
    if (!nums.length) return null;
    let best = null,
      bs = -1;
    def.c.forEach((c) => {
      if (c[2] === "sel") return;
      const v = +p[c[0]],
        u = (c[6] || "").trim(),
        tol = Math.max(Math.abs(v) * 0.006, c[4] * 0.5 + 1e-9);
      if (!nums.some((n) => Math.abs(n - v) <= tol)) return;
      let sc = 1;
      if (u) {
        const tok = u.split(" ")[0];
        if (str.includes(tok)) sc += 3;
        else if (!/^(?:-?\d+(?:\.\d+)?)$/.test(str.trim())) return;
      } else if (
        str.trim() !== String(nums[0]) &&
        !c[1]
          .split(" ")
          .some(
            (wd) =>
              wd.length > 3 && str.toLowerCase().includes(wd.toLowerCase()),
          )
      )
        return;
      c[1].split(" ").forEach((wd) => {
        if (wd.length > 3 && str.toLowerCase().includes(wd.toLowerCase())) sc++;
      });
      if (sc > bs) {
        bs = sc;
        best = c;
      }
    });
    return best;
  }
  const SW = (t) =>
    String(t)
      .toLowerCase()
      .replace(/\(.*?\)/g, " ")
      .split(/[^a-z0-9²³]+/)
      .filter(
        (w) =>
          w.length > 2 &&
          !["the", "and", "for", "from", "with", "per", "one"].includes(w),
      );
  function matchRead(def, p, lab, val) {
    const c = matchCtl(def, p, val);
    if (!c) return null;
    const cw = SW(c[1]),
      lw = SW(lab),
      sh = cw.filter((w) =>
        lw.some(
          (v) =>
            v === w ||
            v.startsWith(w.slice(0, 5)) ||
            w.startsWith(v.slice(0, 5)),
        ),
      ).length;
    return sh >= Math.min(2, cw.length) ? c : null;
  }
  const fmt = (c, v) =>
    c[2] === "sel"
      ? c[3][v]
      : (+v).toFixed(c[4] < 1 ? (c[4] < 0.1 ? 2 : 1) : 0) +
        (c[6] ? " " + c[6] : "");
  function controls(el, lab, pre, keys) {
    const cs = lab.def.c.filter((c) => !keys || keys.includes(c[0]));
    el.innerHTML = cs
      .map((c) =>
        c[2] === "sel"
          ? `<div class="ctl"><label for="${pre}-${c[0]}">${esc(c[1])}</label><select id="${pre}-${c[0]}">${c[3].map((o, i) => `<option value="${i}"${i === lab.p[c[0]] ? " selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`
          : `<div class="ctl"><label for="${pre}-${c[0]}">${esc(c[1])}<span class="nv"><input type="number" id="${pre}-${c[0]}-o" min="${c[2]}" max="${c[3]}" step="${c[4]}" value="${lab.p[c[0]]}" aria-label="${esc(c[1])} exact value">${c[6] ? `<i>${esc(c[6])}</i>` : ""}</span></label><input type="range" id="${pre}-${c[0]}" min="${c[2]}" max="${c[3]}" step="${c[4]}" value="${lab.p[c[0]]}"></div>`,
      )
      .join("");
    const re = () => {
      if (
        !(
          lab.def.keep ||
          ["titration", "ohm", "waves", "gears"].includes(lab.def.id)
        )
      )
        lab.s = lab.def.init(lab.p);
    };
    cs.forEach((c) => {
      const i = el.querySelector("#" + pre + "-" + c[0]),
        o = c[2] !== "sel" && el.querySelector("#" + pre + "-" + c[0] + "-o");
      i.addEventListener("input", () => {
        lab.p[c[0]] = +i.value;
        if (o) o.value = i.value;
        re();
      });
      if (o) {
        const [lo, hi] = hard(c);
        o.min = lo;
        o.max = hi;
        const ap = () => {
          let v = parseFloat(o.value);
          if (!isFinite(v)) return;
          v = Math.min(hi, Math.max(lo, v));
          lab.p[c[0]] = v;
          i.value = v;
          re();
        };
        o.addEventListener("change", () => {
          ap();
          o.value = lab.p[c[0]];
        });
        o.addEventListener("keydown", (e) => {
          if (e.key === "Enter") o.blur();
        });
      }
    });
  }
  function reads(el, lab) {
    if (!el || el._ed) return;
    let r = [];
    try {
      r = lab.def.read(lab.s, lab.p);
    } catch (e) {}
    const h = r
      .map((q) => {
        const c = matchRead(lab.def, lab.p, q[0], q[1]);
        return `<div class="read"><span>${esc(q[0])}</span><b${c ? ` class="ed" tabindex="0" data-k="${c[0]}" title="Click to type a new value"` : ""}>${esc(q[1])}</b></div>`;
      })
      .join("");
    if (el._h !== h) {
      el.innerHTML = h;
      el._h = h;
    }
    if (!el._wired) {
      el._wired = 1;
      const go = (b) => {
        const c = lab.def.c.find((q) => q[0] === b.dataset.k);
        if (!c) return;
        el._ed = 1;
        const inp = document.createElement("input");
        inp.type = "number";
        inp.step = c[4];
        inp.value = +(+lab.p[c[0]]).toFixed(4);
        inp.className = "edin";
        b.replaceWith(inp);
        inp.focus();
        inp.select();
        let done = 0;
        const fin = (ok) => {
          if (done) return;
          done = 1;
          if (ok) setVal(lab, c, parseFloat(inp.value), el._after);
          el._ed = 0;
          el._h = "";
          reads(el, lab);
        };
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") fin(1);
          if (e.key === "Escape") fin(0);
        });
        inp.addEventListener("blur", () => fin(1));
      };
      el.addEventListener("pointerdown", (e) => {
        const b = e.target.closest && e.target.closest("b.ed");
        if (b) {
          e.preventDefault();
          go(b);
        }
      });
      el.addEventListener("keydown", (e) => {
        const b = e.target.closest && e.target.closest("b.ed");
        if (b && e.key === "Enter") go(b);
      });
    }
  }

  function syncUI(el, lab, pre) {
    if (!el) return;
    lab.def.c.forEach((c) => {
      const i = el.querySelector("#" + pre + "-" + c[0]);
      if (!i) return;
      const v = lab.p[c[0]];
      if (+i.value !== v) {
        i.value = v;
        const o = el.querySelector("#" + pre + "-" + c[0] + "-o");
        if (o && document.activeElement !== o) o.value = +(+v).toFixed(4);
      }
    });
  }
  /* pointer + touch: drag, tap and hover on the diagram */
  function attach(cv, L) {
    let down = false;
    const pos = (e) => {
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top, r.width, r.height];
    };
    L.style = () => {
      const d = L.lab.def;
      cv.style.touchAction = d.drag ? "none" : "pan-y";
      cv.style.cursor = d.drag ? "grab" : d.click ? "pointer" : "crosshair";
    };
    L.style();
    const sync = () => L.sync && L.sync();
    let lt = 0,
      lx = 0,
      ly = 0;
    const hotAt = (X, Y) => {
      const hs = L.hot || [];
      for (let i = hs.length - 1; i >= 0; i--) {
        const h = hs[i],
          x0 =
            h.al === "center"
              ? h.x - h.w / 2
              : h.al === "right"
                ? h.x - h.w
                : h.x;
        if (
          X >= x0 - 6 &&
          X <= x0 + h.w + 6 &&
          Y >= h.y - h.h - 4 &&
          Y <= h.y + 6
        ) {
          const c = matchCtl(L.lab.def, L.lab.p, h.s);
          if (c) return { h, c, x0 };
        }
      }
      return null;
    };
    L.edit = (hit) => {
      const par = cv.parentElement;
      if (getComputedStyle(par).position === "static")
        par.style.position = "relative";
      const r = cv.getBoundingClientRect(),
        pr = par.getBoundingClientRect(),
        inp = document.createElement("input");
      inp.type = "number";
      inp.step = hit.c[4];
      inp.value = +(+L.lab.p[hit.c[0]]).toFixed(4);
      inp.className = "cvedit";
      inp.style.left = r.left - pr.left + hit.x0 - 8 + "px";
      inp.style.top = r.top - pr.top + hit.h.y - hit.h.h - 10 + "px";
      inp.setAttribute("aria-label", hit.c[1]);
      par.appendChild(inp);
      inp.focus();
      inp.select();
      const tip = document.createElement("div");
      tip.className = "cvtip";
      tip.textContent = hit.c[1] + (hit.c[6] ? " (" + hit.c[6] + ")" : "");
      tip.style.left = inp.style.left;
      tip.style.top = parseFloat(inp.style.top) - 26 + "px";
      par.appendChild(tip);
      let done = 0;
      const fin = (ok) => {
        if (done) return;
        done = 1;
        if (ok)
          setVal(L.lab, hit.c, parseFloat(inp.value), () => {
            L.sync && L.sync();
            L.resync && L.resync();
          });
        inp.remove();
        tip.remove();
      };
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") fin(1);
        if (e.key === "Escape") fin(0);
      });
      inp.addEventListener("blur", () => fin(1));
    };
    cv.addEventListener("dblclick", (e) => {
      const [X, Y] = pos(e),
        hit = hotAt(X, Y);
      if (hit) {
        e.preventDefault();
        L.edit(hit);
      }
    });
    cv.addEventListener("pointerdown", (e) => {
      const d = L.lab.def,
        s = L.lab.s,
        [X, Y, W, H] = pos(e);
      if (e.pointerType !== "mouse") {
        const now = performance.now();
        if (now - lt < 380 && Math.hypot(X - lx, Y - ly) < 26) {
          const hit = hotAt(X, Y);
          if (hit) {
            lt = 0;
            e.preventDefault();
            L.edit(hit);
            return;
          }
        }
        lt = now;
        lx = X;
        ly = Y;
      }
      s._ptr = [X, Y];
      s._px = X;
      s._py = Y;
      if (d.drag) {
        down = true;
        try {
          cv.setPointerCapture(e.pointerId);
        } catch (_) {}
        cv.style.cursor = "grabbing";
        d.drag(s, L.lab.p, X, Y, W, H, "down");
      } else if (d.click) d.click(s, L.lab.p, X, Y, W, H);
      sync();
    });
    cv.addEventListener("pointermove", (e) => {
      const d = L.lab.def,
        s = L.lab.s,
        [X, Y, W, H] = pos(e);
      s._ptr = [X, Y];
      s._px = X;
      s._py = Y;
      if (down && d.drag) {
        d.drag(s, L.lab.p, X, Y, W, H, "move");
        sync();
      } else if (e.pointerType === "mouse") {
        const ht = hotAt(X, Y);
        if (ht) {
          cv.style.cursor = "text";
          cv.title = "Double-click to type a new " + ht.c[1].toLowerCase();
        } else if (cv.title) {
          cv.title = "";
          L.style();
        }
      }
    });
    const up = (e) => {
      if (!down) return;
      down = false;
      const d = L.lab.def,
        [X, Y, W, H] = pos(e);
      if (d.drag) d.drag(L.lab.s, L.lab.p, X, Y, W, H, "up");
      L.style();
      sync();
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("pointerleave", () => {
      if (!down && L.lab.s) L.lab.s._ptr = null;
    });
  }
  const showHint = (el, def) => {
    if (!el) return;
    el.hidden = false;
    el.textContent =
      (def.hint ? "Try it: " + def.hint + " " : "") +
      "To use your own numbers, double-click (or double-tap) a value on the diagram, click an underlined readout, or type into the boxes beside the sliders.";
  };

  /* animation loop for live labs */
  const active = new Set();
  let last = 0;
  function loop(t) {
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0);
    last = t;
    if (active.size) {
      const K = pal();
      active.forEach((a) => {
        if (a.lab.run && a.lab.def.step) a.lab.def.step(a.lab.s, a.lab.p, dt);
        if (a.rec) OB.H.rec = [];
        render(a.cv, a.lab, K);
        if (a.rec) {
          a.hot = OB.H.rec;
          OB.H.rec = null;
        }
        a.after && a.after();
      });
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* static thumbnails on cards and tiles */
  const thumbs = [];
  document.querySelectorAll("canvas[data-thumb]").forEach((cv) => {
    const d = getDef(cv.closest("[data-f],[data-k]"));
    if (!d) return;
    const lab = Lab(d);
    try {
      warm(lab);
    } catch (e) {}
    thumbs.push([cv, lab]);
  });
  const paint = () => {
    const K = pal();
    thumbs.forEach(([cv, l]) => render(cv, l, K));
  };
  if (thumbs.length) {
    paint();
    new ResizeObserver(paint).observe(document.body);
    document.fonts && document.fonts.ready.then(paint);
    new MutationObserver(paint).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
  }

  /* home page bench */
  const hcv = document.getElementById("heroCv");
  if (hcv) {
    const tabs = document.getElementById("heroTabs"),
      play = document.getElementById("heroPlay"),
      open = document.getElementById("heroOpen"),
      hero = {
        cv: hcv,
        lab: null,
        after() {
          reads(document.getElementById("heroRead"), hero.lab);
        },
      };
    const set = (b) => {
      hero.lab = Lab(FE.find((d) => d.id === b.dataset.id));
      showHint(document.getElementById("heroHint"), hero.lab.def);
      hero.style && hero.style();
      hero.lab.run = !reduce;
      play.textContent = hero.lab.run ? "Pause" : "Play";
      open.href = b.dataset.url;
      controls(
        document.getElementById("heroCtl"),
        hero.lab,
        "h",
        hero.lab.def.c.slice(0, 3).map((c) => c[0]),
      );
      tabs
        .querySelectorAll("button")
        .forEach((x) => x.setAttribute("aria-pressed", x === b));
    };
    tabs.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (b) set(b);
    });
    play.addEventListener("click", () => {
      hero.lab.run = !hero.lab.run;
      play.textContent = hero.lab.run ? "Pause" : "Play";
    });
    hero.sync = () => syncUI(document.getElementById("heroCtl"), hero.lab, "h");
    set(tabs.querySelector("button"));
    attach(hcv, hero);
    active.add(hero);
  }

  /* lab page */
  const lcv = document.getElementById("labCv");
  if (lcv) {
    const host = document.getElementById("lab"),
      def = getDef(host);
    if (def) {
      const L = {
          cv: lcv,
          rec: true,
          lab: Lab(def),
          trials: [],
          after() {
            const rd = document.getElementById("rd");
            if (rd)
              rd._after = () => {
                L.sync && L.sync();
              };
            reads(rd, L.lab);
          },
        },
        play = document.getElementById("play"),
        tab = document.getElementById("tab"),
        hyp = document.getElementById("hyp"),
        key = "ob-h-" + location.pathname;
      controls(document.getElementById("ctl"), L.lab, "c");
      if (!def.step) play.hidden = true;
      const drawT = () => {
        if (!L.trials.length) {
          tab.innerHTML =
            '<p class="note">No trials yet. Set your variables, then press Record trial to log the readings.</p>';
          return;
        }
        const hs = [
          "Trial",
          ...def.c.map((c) => c[1]),
          ...L.trials[0].r.map((r) => r[0]),
        ];
        tab.innerHTML = `<table><thead><tr>${hs.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${L.trials.map((t, i) => `<tr><td>${i + 1}</td>${def.c.map((c) => `<td>${esc(fmt(c, t.p[c[0]]))}</td>`).join("")}${t.r.map((r) => `<td>${esc(r[1])}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
      };
      drawT();
      document.getElementById("rec").addEventListener("click", () => {
        L.trials.push({ p: { ...L.lab.p }, r: def.read(L.lab.s, L.lab.p) });
        drawT();
      });
      document.getElementById("clr").addEventListener("click", () => {
        L.trials = [];
        drawT();
      });
      document.getElementById("rst").addEventListener("click", () => {
        L.lab.s = def.init(L.lab.p);
      });
      play.addEventListener("click", () => {
        L.lab.run = !L.lab.run;
        play.textContent = L.lab.run ? "Pause" : "Play";
      });
      document.getElementById("cpy").addEventListener("click", async (e) => {
        const rows = [...tab.querySelectorAll("tr")]
          .map((r) => [...r.cells].map((c) => c.textContent).join("\t"))
          .join("\n");
        try {
          await navigator.clipboard.writeText(rows);
          e.target.textContent = "Copied";
        } catch (_) {
          e.target.textContent = "Copy blocked";
        }
        setTimeout(() => (e.target.textContent = "Copy table"), 1500);
      });
      try {
        hyp.value = localStorage.getItem(key) || "";
      } catch (e) {}
      hyp.addEventListener("input", () => {
        try {
          localStorage.setItem(key, hyp.value);
        } catch (e) {}
      });
      L.sync = () => syncUI(document.getElementById("ctl"), L.lab, "c");
      attach(lcv, L);
      showHint(document.getElementById("hint"), def);
      if (reduce && def.step && def.id !== "sort") {
        L.lab.run = false;
        play.textContent = "Play";
      }
      active.add(L);
    }
  }

  /* search across every lab */
  const q = document.getElementById("q");
  if (q && window.CATALOG) {
    const out = document.getElementById("hits"),
      only = q.dataset.subject;
    q.addEventListener("input", () => {
      const v = q.value.trim().toLowerCase();
      if (v.length < 2) {
        out.innerHTML = "";
        return;
      }
      const h = window.CATALOG.filter(
        (c) =>
          (!only || c[0] === only) &&
          (c[2] + " " + c[1]).toLowerCase().includes(v),
      ).slice(0, 30);
      out.innerHTML = h.length
        ? h
            .map(
              (c) =>
                `<a class="hit" href="${esc(ROOT + c[3])}"><span>${esc(c[0])} › ${esc(c[1])}</span><b>${esc(c[2])}</b></a>`,
            )
            .join("")
        : `<p class="note">No labs match “${esc(q.value)}”. Try a broader word, like “cells” or “energy”.</p>`;
    });
  }

  /* contact form: send through Formspree when configured, otherwise explain */
  const form = document.getElementById("contactForm");
  if (form)
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = document.getElementById("formMsg"),
        act = form.getAttribute("action") || "";
      msg.hidden = false;
      if (!act || act.includes("YOUR_FORM_ID")) {
        msg.textContent =
          "This form is not connected yet. Please email us at the address above.";
        return;
      }
      try {
        const r = await fetch(act, {
          method: "POST",
          body: new FormData(form),
          headers: { Accept: "application/json" },
        });
        msg.textContent = r.ok
          ? "Thanks, your message has been sent."
          : "Sorry, something went wrong. Please email us instead.";
        if (r.ok) form.reset();
      } catch (err) {
        msg.textContent =
          "Sorry, the message could not be sent. Please email us instead.";
      }
    });
})();
