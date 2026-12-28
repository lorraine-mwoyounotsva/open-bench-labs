/* Open Bench Labs: build-your-own experiments.
   circuit: place components on a breadboard grid; solved by nodal analysis (real cell internal resistance, bulbs that blow).
   circle:  add points, chords, radii and tangents; every angle is measured and the circle theorems that apply are named. */
(function () {
  const OB = window.OB,
    { TAU, PI, clamp, sig, f, txt, dot, line, rr, fit, arrow } = OB.H;
  const bgFill = (x, W, H, K, a, b) => {
    if (K.bg !== "#ffffff") {
      x.fillStyle = K.bg;
      x.fillRect(0, 0, W, H);
      return;
    }
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  };
  function toolbar(x, W, tools, cur, cols) {
    const n = tools.length,
      per =
        W < 380 && n > 6 ? Math.ceil(n / 3) : W < 520 ? Math.ceil(n / 2) : n,
      bw = (W - 16 - (per - 1) * 6) / per,
      bh = 30,
      out = [];
    tools.forEach((t, i) => {
      const r = Math.floor(i / per),
        c = i % per,
        X = 8 + c * (bw + 6),
        Y = 8 + r * (bh + 6);
      rr(x, X, Y, bw, bh, 9);
      x.fillStyle = i === cur ? cols[i] : "rgba(255,255,255,.92)";
      x.fill();
      x.strokeStyle = cols[i];
      x.lineWidth = 2;
      x.stroke();
      x.font = "600 12px Inter,sans-serif";
      txt(
        x,
        fit(x, t, bw - 8),
        X + bw / 2,
        Y + 20,
        i === cur ? "#fff" : "#1a1d24",
        12,
        "center",
        600,
      );
      out.push({ i, x: X, y: Y, w: bw, h: bh });
    });
    return { hits: out, h: Math.ceil(n / per) * (bh + 6) + 8 };
  }
  const hitBox = (bs, X, Y) =>
    bs.find((b) => X >= b.x && X <= b.x + b.w && Y >= b.y && Y <= b.y + b.h);

  /* ================= CIRCUIT BUILDER ================= */
  const CT = [
      "Select",
      "Wire",
      "Cell",
      "Bulb",
      "Resistor",
      "Switch",
      "Ammeter",
      "Voltmeter",
      "Erase",
    ],
    CC = [
      "#5a6372",
      "#c87533",
      "#e0262f",
      "#f2b705",
      "#8a5a2b",
      "#138a52",
      "#2b3cff",
      "#7a1fa2",
      "#585e68",
    ];
  const NC = 7,
    NR = 5,
    R_INT = 0.05;
  const key = (i, j, h) => `${i},${j},${h}`,
    ends = (k) => {
      const [i, j, h] = k.split(",").map(Number);
      return h
        ? [
            [i, j],
            [i + 1, j],
          ]
        : [
            [i, j],
            [i, j + 1],
          ];
    };
  function geo(W, H) {
    const tb = W < 380 ? 116 : W < 520 ? 80 : 44,
      gx = (W - 16) / NC,
      gy = (H - tb - 10) / NR;
    return {
      tb,
      gx,
      gy,
      P: (i, j) => [8 + (i + 0.5) * gx, tb + (j + 0.5) * gy],
    };
  }
  const PRE = [
    [],
    [
      [1, 1, 0, "cell"],
      [1, 2, 0, "wire"],
      [1, 3, 1, "wire"],
      [2, 3, 1, "amm"],
      [3, 3, 1, "wire"],
      [4, 3, 1, "wire"],
      [5, 2, 0, "wire"],
      [5, 1, 0, "wire"],
      [1, 1, 1, "switch"],
      [2, 1, 1, "bulb"],
      [3, 1, 1, "bulb"],
      [4, 1, 1, "wire"],
    ],
    [
      [1, 1, 1, "wire"],
      [2, 1, 1, "bulb"],
      [3, 1, 1, "wire"],
      [4, 1, 1, "wire"],
      [2, 3, 1, "bulb"],
      [3, 3, 1, "amm"],
      [4, 3, 1, "wire"],
      [2, 1, 0, "wire"],
      [2, 2, 0, "wire"],
      [5, 1, 0, "wire"],
      [5, 2, 0, "wire"],
      [5, 3, 0, "wire"],
      [1, 1, 0, "wire"],
      [1, 2, 0, "wire"],
      [1, 3, 0, "wire"],
      [1, 4, 1, "wire"],
      [2, 4, 1, "cell"],
      [3, 4, 1, "switch"],
      [4, 4, 1, "amm"],
    ],
    [
      [1, 1, 0, "cell"],
      [1, 2, 0, "wire"],
      [1, 3, 1, "wire"],
      [2, 3, 1, "amm"],
      [3, 3, 1, "wire"],
      [4, 3, 1, "wire"],
      [5, 2, 0, "wire"],
      [5, 1, 0, "wire"],
      [1, 1, 1, "wire"],
      [2, 1, 1, "bulb"],
      [3, 1, 1, "resistor"],
      [4, 1, 1, "wire"],
      [2, 0, 1, "volt"],
      [2, 0, 0, "wire"],
      [3, 0, 0, "wire"],
    ],
    [
      [1, 1, 0, "cell"],
      [1, 2, 0, "wire"],
      [1, 3, 1, "wire"],
      [2, 3, 1, "amm"],
      [3, 3, 1, "wire"],
      [4, 3, 1, "wire"],
      [5, 2, 0, "wire"],
      [5, 1, 0, "wire"],
      [1, 1, 1, "wire"],
      [2, 1, 1, "bulb"],
      [3, 1, 1, "bulb"],
      [4, 1, 1, "wire"],
      [2, 0, 1, "switch"],
      [2, 0, 0, "wire"],
      [3, 0, 0, "wire"],
    ],
  ];
  const TYPE = {
    cell: "Cell",
    wire: "Wire",
    bulb: "Bulb",
    resistor: "Resistor",
    switch: "Switch",
    amm: "Ammeter",
    volt: "Voltmeter",
  };
  function load(s, p) {
    s.comp = {};
    const map = {
      cell: "cell",
      wire: "wire",
      bulb: "bulb",
      resistor: "resistor",
      switch: "switch",
      amm: "amm",
      volt: "volt",
    };
    (PRE[[1, 2, 3, 0, 4][p.pre]] || []).forEach(([i, j, h, t]) => {
      s.comp[key(i, j, h)] = mk(map[t], p);
    });
    s.pre = p.pre;
    s.sel = null;
  }
  function mk(t, p) {
    return {
      t,
      v: p.V,
      r: t === "bulb" ? p.R : t === "resistor" ? p.R : 0,
      on: t === "switch" ? true : undefined,
      dir: 1,
      ph: 0,
      i: 0,
      blown: false,
    };
  }
  function solve(s) {
    const N = NC * NR,
      G = new Float64Array(N * N),
      I = new Float64Array(N),
      id = (q) => q[1] * NC + q[0],
      add = (a, b, g) => {
        G[a * N + a] += g;
        G[b * N + b] += g;
        G[a * N + b] -= g;
        G[b * N + a] -= g;
      };
    for (let n = 0; n < N; n++) G[n * N + n] += 1e-9;
    const list = Object.entries(s.comp);
    list.forEach(([k, c]) => {
      const [e1, e2] = ends(k),
        a = id(e1),
        b = id(e2);
      c.a = a;
      c.b = b;
      c.g = 0;
      if (c.t === "wire" || c.t === "amm" || (c.t === "switch" && c.on))
        c.g = 1e3;
      else if ((c.t === "bulb" && !c.blown) || c.t === "resistor")
        c.g = 1 / Math.max(0.01, c.r);
      else if (c.t === "cell") {
        c.g = 1 / R_INT;
        const pos = c.dir > 0 ? b : a,
          neg = c.dir > 0 ? a : b;
        I[pos] += c.v / R_INT;
        I[neg] -= c.v / R_INT;
      }
      if (c.g) add(a, b, c.g);
    });
    const A = G,
      x = I.slice();
    for (let c = 0; c < N; c++) {
      let m = c;
      for (let r = c + 1; r < N; r++)
        if (Math.abs(A[r * N + c]) > Math.abs(A[m * N + c])) m = r;
      if (m !== c) {
        for (let k = 0; k < N; k++) {
          const t = A[c * N + k];
          A[c * N + k] = A[m * N + k];
          A[m * N + k] = t;
        }
        const t = x[c];
        x[c] = x[m];
        x[m] = t;
      }
      const pv = A[c * N + c] || 1e-30;
      for (let r = c + 1; r < N; r++) {
        const fct = A[r * N + c] / pv;
        if (!fct) continue;
        for (let k = c; k < N; k++) A[r * N + k] -= fct * A[c * N + k];
        x[r] -= fct * x[c];
      }
    }
    const V = new Float64Array(N);
    for (let r = N - 1; r >= 0; r--) {
      let sum = x[r];
      for (let k = r + 1; k < N; k++) sum -= A[r * N + k] * V[k];
      V[r] = sum / (A[r * N + r] || 1e-30);
    }
    s.V = V;
    s.short = false;
    s.blew = false;
    list.forEach(([k, c]) => {
      const dv = V[c.a] - V[c.b];
      if (c.t === "cell") {
        const pos = c.dir > 0 ? c.b : c.a,
          neg = c.dir > 0 ? c.a : c.b;
        c.i = ((c.v - (V[pos] - V[neg])) / R_INT) * (c.dir > 0 ? 1 : -1);
        if (Math.abs(c.i) > 8) s.short = true;
      } else c.i = c.g ? c.g * dv : 0;
      c.vd = dv;
      c.P = c.t === "bulb" || c.t === "resistor" ? c.i * c.i * c.r : 0;
      if (c.t === "bulb" && !c.blown) {
        const Pr = 36 / c.r;
        c.br = clamp(c.P / Pr, 0, 1.6);
        if (c.P > 2.2 * Pr) {
          c.blown = true;
          s.blew = true;
        }
      }
    });
  }
  function drawComp(x, c, A, B, K, sel, cv) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]),
      a = Math.atan2(B[1] - A[1], B[0] - A[0]);
    x.save();
    x.translate(...A);
    x.rotate(a);
    const m = L / 2,
      cu = "#c87533",
      lw = 4,
      seg = (p, q) =>
        line(
          x,
          [
            [p, 0],
            [q, 0],
          ],
          cu,
          lw,
        );
    const label = (t, col) => {
      x.save();
      x.translate(m, -L * 0.24);
      x.rotate(-a);
      x.font = "700 11px Inter,sans-serif";
      const w = x.measureText(t).width + 10;
      rr(x, -w / 2, -9, w, 18, 9);
      x.fillStyle = "rgba(255,255,255,.92)";
      x.fill();
      txt(x, t, 0, 4, col, 11, "center", 700);
      x.restore();
    };
    if (c.t === "wire") {
      seg(0, L);
    } else if (c.t === "cell") {
      seg(0, m - 6);
      seg(m + 6, L);
      const hi = c.dir > 0;
      line(
        x,
        [
          [hi ? m + 6 : m - 6, -L * 0.2],
          [hi ? m + 6 : m - 6, L * 0.2],
        ],
        "#1a1d24",
        3,
      );
      line(
        x,
        [
          [hi ? m - 6 : m + 6, -L * 0.1],
          [hi ? m - 6 : m + 6, L * 0.1],
        ],
        "#1a1d24",
        6,
      );
      label(f(c.v, 1) + " V", "#e0262f");
      x.save();
      x.translate(hi ? m + 14 : m - 14, -L * 0.24);
      x.rotate(-a);
      txt(x, "+", 0, 0, "#e0262f", 14, "center", 700);
      x.restore();
    } else if (c.t === "bulb") {
      const r = Math.min(L * 0.2, 16);
      seg(0, m - r);
      seg(m + r, L);
      if (!c.blown && c.br > 0.01) {
        const g = x.createRadialGradient(m, 0, 2, m, 0, r * 3.2);
        g.addColorStop(0, `rgba(255,230,90,${Math.min(1, c.br)})`);
        g.addColorStop(1, "rgba(255,230,90,0)");
        x.fillStyle = g;
        x.beginPath();
        x.arc(m, 0, r * 3.2, 0, TAU);
        x.fill();
      }
      x.beginPath();
      x.arc(m, 0, r, 0, TAU);
      x.fillStyle = c.blown
        ? "#c9ccd2"
        : c.br > 0.01
          ? `rgb(255,${(235 - 60 * Math.min(1, c.br)) | 0},120)`
          : "#f4f4f4";
      x.fill();
      x.strokeStyle = "#1a1d24";
      x.lineWidth = 2;
      x.stroke();
      const k = r * 0.7;
      if (c.blown) {
        line(
          x,
          [
            [m - k, -k],
            [m - 2, 0],
          ],
          "#1a1d24",
          1.5,
        );
        line(
          x,
          [
            [m + 2, 0],
            [m + k, k],
          ],
          "#1a1d24",
          1.5,
        );
      } else {
        line(
          x,
          [
            [m - k, -k],
            [m + k, k],
          ],
          "#1a1d24",
          1.5,
        );
        line(
          x,
          [
            [m - k, k],
            [m + k, -k],
          ],
          "#1a1d24",
          1.5,
        );
      }
      label(c.blown ? "blown" : f(c.r, 0) + " Ω", "#a07a10");
    } else if (c.t === "resistor") {
      const w = Math.min(L * 0.42, 40),
        h = Math.min(L * 0.16, 14);
      seg(0, m - w / 2);
      seg(m + w / 2, L);
      rr(x, m - w / 2, -h / 2, w, h, 4);
      x.fillStyle = "#e8d2a6";
      x.fill();
      x.strokeStyle = "#1a1d24";
      x.lineWidth = 2;
      x.stroke();
      ["#8a5a2b", "#1a1d24", "#e0262f", "#d4af37"].forEach((col, i) => {
        x.fillStyle = col;
        x.fillRect(m - w / 2 + 5 + (i * (w - 12)) / 4, -h / 2 + 1, 3, h - 2);
      });
      label(f(c.r, 0) + " Ω", "#8a5a2b");
    } else if (c.t === "switch") {
      seg(0, m - 12);
      seg(m + 12, L);
      dot(x, m - 12, 0, 4, "#1a1d24");
      dot(x, m + 12, 0, 4, "#1a1d24");
      line(x, [[m - 12, 0], c.on ? [m + 12, 0] : [m + 8, -14]], "#138a52", 3.5);
      label(c.on ? "closed" : "open", "#138a52");
    } else if (c.t === "amm" || c.t === "volt") {
      const r = Math.min(L * 0.2, 15);
      seg(0, m - r);
      seg(m + r, L);
      x.beginPath();
      x.arc(m, 0, r, 0, TAU);
      x.fillStyle = "#fff";
      x.fill();
      x.strokeStyle = c.t === "amm" ? "#2b3cff" : "#7a1fa2";
      x.lineWidth = 2.5;
      x.stroke();
      x.save();
      x.translate(m, 0);
      x.rotate(-a);
      txt(
        x,
        c.t === "amm" ? "A" : "V",
        0,
        5,
        c.t === "amm" ? "#2b3cff" : "#7a1fa2",
        14,
        "center",
        700,
      );
      x.restore();
      label(
        c.t === "amm" ? sig(Math.abs(c.i), 3) + " A" : sig(c.vd, 3) + " V",
        c.t === "amm" ? "#2b3cff" : "#7a1fa2",
      );
    }
    if (c.t !== "volt" && Math.abs(c.i) > 1e-4 && c.t !== "cell") {
      const dir = Math.sign(c.i) * (cv ? -1 : 1);
      for (let d = ((c.ph % 16) + 16) % 16; d < L; d += 16) {
        const X = dir > 0 ? d : L - d;
        if (Math.abs(X - m) < (c.t === "wire" ? 0 : L * 0.22)) continue;
        dot(x, X, 0, 2.6, cv ? "#2b3cff" : "#ffd23f");
      }
    }
    if (sel) {
      x.setLineDash([5, 4]);
      x.strokeStyle = "#ff3b30";
      x.lineWidth = 2;
      x.strokeRect(4, -L * 0.3, L - 8, L * 0.6);
      x.setLineDash([]);
    }
    x.restore();
  }
  const CIRCUIT = {
    c: [
      [
        "pre",
        "Start from",
        "sel",
        [
          "Series circuit",
          "Parallel circuit",
          "Voltmeter across a bulb",
          "Empty board",
          "Switch across a bulb (short)",
        ],
        0,
      ],
      ["V", "Cell voltage (selected or new)", 0.5, 12, 0.5, 6, "V"],
      [
        "R",
        "Resistance of selected or new bulb / resistor",
        1,
        100,
        1,
        12,
        "Ω",
      ],
      [
        "cv",
        "Show the flow of",
        "sel",
        ["Conventional current (+ to −)", "Electrons (− to +)"],
        0,
      ],
    ],
    keep: true,
    hint: "Pick a part from the toolbar, then tap a gap between two dots to place it. Drag with Wire to draw wires. Tap a switch to flip it, a cell to turn it round, and Select to edit values with the sliders.",
    init(p) {
      const s = { tool: 1, comp: {}, sel: null, wn: null };
      load(s, { ...p, pre: p.pre });
      return s;
    },
    step(s, p, dt) {
      if (s.pre !== p.pre) load(s, p);
      const c = s.sel && s.comp[s.sel];
      if (c) {
        if (c.t === "cell") c.v = p.V;
        if ((c.t === "bulb" || c.t === "resistor") && c.r !== p.R) {
          c.r = p.R;
          c.blown = false;
        }
      }
      solve(s);
      Object.values(s.comp).forEach((q) => (q.ph += q.i * dt * 60));
    },
    draw(x, W, H, s, p, K) {
      bgFill(x, W, H, K, "#eef6ff", "#e6f0e8");
      const tb = toolbar(x, W, CT, s.tool, CC);
      s.tb = tb.hits;
      const g = geo(W, H);
      s.g = g;
      x.save();
      rr(x, 6, g.tb - 2, W - 12, H - g.tb - 4, 14);
      x.fillStyle = "rgba(255,255,255,.55)";
      x.fill();
      x.restore();
      for (let i = 0; i < NC; i++)
        for (let j = 0; j < NR; j++) dot(x, ...g.P(i, j), 3.2, "#9aa6b8");
      if (!s.V) solve(s);
      Object.entries(s.comp).forEach(([k, c]) => {
        const [e1, e2] = ends(k);
        drawComp(x, c, g.P(...e1), g.P(...e2), K, k === s.sel, p.cv === 1);
      });
      if (s.wn) {
        dot(x, ...g.P(...s.wn), 7, "#c87533");
      }
      if (s.short || s.blew) {
        x.save();
        rr(x, W / 2 - 120, H - 36, 240, 28, 14);
        x.fillStyle = s.short ? "#e0262f" : "#f2b705";
        x.fill();
        txt(
          x,
          s.short
            ? "Short circuit! The cell is overheating."
            : "A bulb has blown: too much current.",
          W / 2,
          H - 17,
          "#fff",
          13,
          "center",
          700,
        );
        x.restore();
      }
    },
    drag(s, p, X, Y, W, H, ph) {
      const g = s.g || geo(W, H);
      if (ph === "down") {
        const b = hitBox(s.tb || [], X, Y);
        if (b) {
          s.tool = b.i;
          s.wn = null;
          return;
        }
      }
      const nearNode = () => {
        let best = null,
          bd = Math.min(g.gx, g.gy) * 0.32;
        for (let i = 0; i < NC; i++)
          for (let j = 0; j < NR; j++) {
            const d = Math.hypot(X - g.P(i, j)[0], Y - g.P(i, j)[1]);
            if (d < bd) {
              bd = d;
              best = [i, j];
            }
          }
        return best;
      };
      const nearEdge = () => {
        let best = null,
          bd = Math.min(g.gx, g.gy) * 0.45;
        for (let i = 0; i < NC; i++)
          for (let j = 0; j < NR; j++)
            for (const h of [0, 1]) {
              if ((h && i >= NC - 1) || (!h && j >= NR - 1)) continue;
              const [a, b] = ends(key(i, j, h)),
                A = g.P(...a),
                B = g.P(...b),
                mx = (A[0] + B[0]) / 2,
                my = (A[1] + B[1]) / 2,
                d = Math.hypot(X - mx, Y - my);
              if (d < bd) {
                bd = d;
                best = key(i, j, h);
              }
            }
        return best;
      };
      const T = CT[s.tool];
      if (T === "Wire") {
        if (ph === "down") {
          s.wn = nearNode();
          s._mv = false;
          s._e = nearEdge();
        } else if (ph === "move" && s.wn) {
          const n = nearNode();
          if (n && Math.abs(n[0] - s.wn[0]) + Math.abs(n[1] - s.wn[1]) === 1) {
            const h = n[1] === s.wn[1] ? 1 : 0,
              k = key(Math.min(n[0], s.wn[0]), Math.min(n[1], s.wn[1]), h);
            if (!s.comp[k]) s.comp[k] = mk("wire", p);
            s.wn = n;
            s._mv = true;
          }
        } else if (ph === "up") {
          if (!s._mv && s._e) {
            const c = s.comp[s._e];
            if (c && c.t === "wire") delete s.comp[s._e];
            else if (!c) s.comp[s._e] = mk("wire", p);
            else {
              s.sel = s._e;
              if (c.t === "cell") p.V = c.v;
              if (c.t === "bulb" || c.t === "resistor") p.R = c.r;
            }
          }
          s.wn = null;
        }
        return;
      }
      if (ph !== "down") return;
      const k = nearEdge();
      if (!k) return;
      const c = s.comp[k];
      if (T === "Erase") {
        delete s.comp[k];
        if (s.sel === k) s.sel = null;
        return;
      }
      if (T === "Select") {
        if (!c) {
          s.sel = null;
          return;
        }
        s.sel = k;
        if (c.t === "switch") c.on = !c.on;
        if (c.t === "cell") p.V = c.v;
        if (c.t === "bulb" || c.t === "resistor") p.R = c.r;
        return;
      }
      const t = {
        Cell: "cell",
        Bulb: "bulb",
        Resistor: "resistor",
        Switch: "switch",
        Ammeter: "amm",
        Voltmeter: "volt",
      }[T];
      if (c && c.t === t) {
        if (t === "cell") c.dir *= -1;
        else if (t === "switch") c.on = !c.on;
        else if (t === "bulb" && c.blown) c.blown = false;
        s.sel = k;
        if (t === "cell") p.V = c.v;
        if (t === "bulb" || t === "resistor") p.R = c.r;
        return;
      }
      s.comp[k] = mk(t, p);
      if (t === "switch") s.comp[k].on = false;
      s.sel = k;
    },
    read(s, p) {
      if (!s.V) solve(s);
      const cells = Object.values(s.comp).filter((c) => c.t === "cell"),
        I = cells.length ? Math.abs(cells[0].i) : 0,
        c = s.sel && s.comp[s.sel],
        tot = cells.reduce((a, c2) => a + c2.v * c2.dir, 0);
      const out = [
        ["Current from the cell", cells.length ? sig(I, 3) + " A" : "no cell"],
        [
          "Status",
          !cells.length
            ? "add a cell"
            : s.short
              ? "short circuit"
              : I < 1e-4
                ? "no complete circuit"
                : "current flowing",
        ],
      ];
      if (cells.length && I > 1e-4 && cells.length === 1)
        out.push([
          "Total resistance (V ÷ I)",
          sig(cells[0].v / I - R_INT, 3) + " Ω",
        ]);
      if (c)
        out.push(
          [
            "Selected",
            TYPE[c.t] +
              (c.t === "cell"
                ? " " + c.v + " V"
                : c.t === "bulb" || c.t === "resistor"
                  ? " " + c.r + " Ω"
                  : c.t === "switch"
                    ? c.on
                      ? " (closed)"
                      : " (open)"
                    : ""),
          ],
          [
            "Voltage across it",
            sig(
              Math.abs(c.t === "cell" ? c.v - Math.abs(c.i) * R_INT : c.vd),
              3,
            ) + " V",
          ],
          [
            "Current through it",
            c.t === "volt"
              ? "≈ 0 A (very high resistance)"
              : sig(Math.abs(c.i), 3) + " A",
          ],
          ["Power", c.P ? sig(c.P, 3) + " W" : "—"],
        );
      return out;
    },
  };

  /* ================= CIRCLE THEOREM BUILDER ================= */
  const QT = ["Point", "Line", "Tangent", "Move", "Erase"],
    QC = ["#2b3cff", "#e0262f", "#138a52", "#f2b705", "#585e68"],
    LET = "ABCDEFGH";
  const QPRE = [
    { pts: [], seg: [], tan: [] },
    {
      pts: [200, 340, 90],
      seg: [
        ["O", 0],
        ["O", 1],
        [2, 0],
        [2, 1],
      ],
      tan: [],
    },
    {
      pts: [180, 0, 110],
      seg: [
        [0, 1],
        [2, 0],
        [2, 1],
      ],
      tan: [],
    },
    {
      pts: [200, 340, 70, 120],
      seg: [
        [2, 0],
        [2, 1],
        [3, 0],
        [3, 1],
      ],
      tan: [],
    },
    {
      pts: [200, 320, 60, 130],
      seg: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
      ],
      tan: [],
    },
    { pts: [250], seg: [["O", 0]], tan: [0] },
    {
      pts: [270, 30, 140],
      seg: [
        [0, 1],
        [2, 0],
        [2, 1],
      ],
      tan: [0],
    },
    {
      pts: [220, 320],
      seg: [
        ["O", 0],
        ["O", 1],
      ],
      tan: [0, 1],
    },
  ];
  const QN = [
    "Empty circle",
    "Angle at the centre",
    "Angle in a semicircle",
    "Angles in the same segment",
    "Cyclic quadrilateral",
    "Tangent and radius",
    "Alternate segment",
    "Two tangents from a point",
  ];
  function cgeo(W, H) {
    const tb = W < 520 ? 80 : 44,
      side = W >= 620 ? Math.min(280, W * 0.36) : 0,
      R = Math.min((W - side) * 0.36, (H - tb) * 0.4),
      cx = (W - side) / 2,
      cy = tb + (H - tb) / 2;
    return { tb, side, R, cx, cy };
  }
  const ptXY = (g, a) => [
    g.cx + g.R * Math.cos((a * PI) / 180),
    g.cy - g.R * Math.sin((a * PI) / 180),
  ];
  function nodeXY(s, g, n) {
    return n === "O" ? [g.cx, g.cy] : ptXY(g, s.pts[n]);
  }
  const nm = (n) => (n === "O" ? "O" : LET[n]);
  function analyse(s, g) {
    const S = s.seg,
      has = (a, b) =>
        S.some((q) => (q[0] === a && q[1] === b) || (q[0] === b && q[1] === a)),
      N = s.pts.length,
      th = [],
      ang = (v, a, b) => {
        const V = nodeXY(s, g, v),
          A = nodeXY(s, g, a),
          B = nodeXY(s, g, b);
        let d =
          (Math.abs(
            Math.atan2(A[1] - V[1], A[0] - V[0]) -
              Math.atan2(B[1] - V[1], B[0] - V[0]),
          ) *
            180) /
          PI;
        if (d > 180) d = 360 - d;
        return d;
      },
      dg = (v) => Math.round(v * 10) / 10;
    const side = (a, b, c) => {
      const A = nodeXY(s, g, a),
        B = nodeXY(s, g, b),
        C = nodeXY(s, g, c);
      return Math.sign(
        (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]),
      );
    };
    s.tan.forEach((i) => {
      if (has("O", i))
        th.push(`Tangent at ${nm(i)} ⟂ radius O${nm(i)}: the angle is 90°.`);
    });
    for (let a = 0; a < N; a++)
      for (let b = a + 1; b < N; b++) {
        const diam =
          Math.abs(((((s.pts[a] - s.pts[b]) % 360) + 360) % 360) - 180) < 0.5;
        if (has("O", a) && has("O", b) && has(a, b))
          th.push(
            `Triangle O${nm(a)}${nm(b)} is isosceles: O${nm(a)} = O${nm(b)} (radii), so its base angles are equal (${dg(ang(a, "O", b))}° each).`,
          );
        const cs = [];
        for (let c = 0; c < N; c++)
          if (c !== a && c !== b && has(c, a) && has(c, b)) cs.push(c);
        cs.forEach((c) => {
          if (diam)
            th.push(
              `∠${nm(a)}${nm(c)}${nm(b)} = 90°: the angle in a semicircle (${nm(a)}${nm(b)} is a diameter).`,
            );
          else if (has("O", a) && has("O", b)) {
            const cen = ang("O", a, b),
              cir = ang(c, a, b),
              same = side(a, b, c) !== side(a, b, "O");
            th.push(
              same
                ? `Reflex ∠${nm(a)}O${nm(b)} = ${dg(360 - cen)}° = 2 × ∠${nm(a)}${nm(c)}${nm(b)} (${dg(cir)}°): angle at the centre.`
                : `∠${nm(a)}O${nm(b)} = ${dg(cen)}° = 2 × ∠${nm(a)}${nm(c)}${nm(b)} (${dg(cir)}°): angle at the centre is twice the angle at the circumference.`,
            );
          }
        });
        for (let i = 0; i < cs.length; i++)
          for (let j = i + 1; j < cs.length; j++) {
            const c = cs[i],
              d = cs[j];
            if (side(a, b, c) === side(a, b, d))
              th.push(
                `∠${nm(a)}${nm(c)}${nm(b)} = ∠${nm(a)}${nm(d)}${nm(b)} = ${dg(ang(c, a, b))}°: angles in the same segment are equal.`,
              );
          }
        [a, b].forEach((t, k) => {
          const o = k ? a : b;
          if (s.tan.includes(t) && has(t, o))
            cs.forEach((c) => {
              const T = nodeXY(s, g, t),
                O = nodeXY(s, g, o),
                dirT = [-(T[1] - g.cy), T[0] - g.cx],
                chord = [O[0] - T[0], O[1] - T[1]];
              let ta =
                (Math.abs(
                  Math.atan2(dirT[1], dirT[0]) - Math.atan2(chord[1], chord[0]),
                ) *
                  180) /
                PI;
              if (ta > 180) ta = 360 - ta;
              const tc = Math.min(ta, 180 - ta);
              th.push(
                `Angle between the tangent at ${nm(t)} and chord ${nm(t)}${nm(o)} = ${dg(ang(c, a, b))}° = ∠${nm(a)}${nm(c)}${nm(b)}: alternate segment theorem.`,
              );
            });
        });
      }
    const quads = [];
    for (let a = 0; a < N; a++)
      for (let b = 0; b < N; b++)
        for (let c = 0; c < N; c++)
          for (let d = 0; d < N; d++) {
            const q = [a, b, c, d];
            if (new Set(q).size < 4 || a > Math.min(b, c, d)) continue;
            if (has(a, b) && has(b, c) && has(c, d) && has(d, a)) {
              const ord = q
                  .slice()
                  .sort((u, v) => s.pts[u] - s.pts[v])
                  .join(),
                k2 = ord;
              if (!quads.includes(k2)) {
                const o = q.map((i) => s.pts[i]),
                  sorted = [...o].sort((u, v) => u - v),
                  cyc = [0, 1, 2, 3].every((i) => {
                    const r = sorted.indexOf(o[i]),
                      n2 = sorted.indexOf(o[(i + 1) % 4]);
                    return (r + 1) % 4 === n2 || (n2 + 1) % 4 === r;
                  });
                if (cyc) {
                  quads.push(k2);
                  th.push(
                    `Cyclic quadrilateral ${q.map(nm).join("")}: ∠${nm(a)} + ∠${nm(c)} = ${dg(ang(a, d, b) + ang(c, b, d))}° and ∠${nm(b)} + ∠${nm(d)} = ${dg(ang(b, a, c) + ang(d, c, a))}° (opposite angles add to 180°).`,
                  );
                }
              }
            }
          }
    if (s.tan.length >= 2) {
      const [a, b] = s.tan,
        A = (s.pts[a] * PI) / 180,
        B = (s.pts[b] * PI) / 180,
        den = Math.sin(B - A);
      if (Math.abs(den) > 0.05) {
        const tx = (Math.sin(B) - Math.sin(A)) / den,
          ty = (Math.cos(A) - Math.cos(B)) / den;
        s.T = [g.cx + tx * g.R, g.cy - ty * g.R];
        th.push(
          `The tangents from T to ${nm(a)} and ${nm(b)} are equal in length (T${nm(a)} = T${nm(b)} = ${f(Math.hypot(tx - Math.cos(A), ty - Math.sin(A)), 2)} × radius).`,
        );
      } else s.T = null;
    } else s.T = null;
    return [...new Set(th)];
  }
  function rays(s, g, v) {
    const V = nodeXY(s, g, v),
      out = [];
    s.seg.forEach((q) => {
      const o = q[0] === v ? q[1] : q[1] === v ? q[0] : null;
      if (o !== null) {
        const P = nodeXY(s, g, o);
        out.push({ a: Math.atan2(V[1] - P[1], P[0] - V[0]), t: "s" });
      }
    });
    if (v !== "O" && s.tan.includes(v)) {
      const a = (s.pts[v] * PI) / 180;
      out.push({ a: a + PI / 2, t: "t" }, { a: a - PI / 2, t: "t" });
    }
    return out
      .map((r) => ({ ...r, a: ((r.a % TAU) + TAU) % TAU }))
      .sort((u, w) => u.a - w.a);
  }
  const CIRCLE = {
    c: [
      ["pre", "Start from", "sel", QN, 1],
      ["pa", "Selected point: position round the circle", 0, 359, 1, 0, "°"],
      [
        "snap",
        "Snap points to",
        "sel",
        ["Whole degrees (1°)", "5° steps", "Free"],
        0,
      ],
      ["ang", "Show angle sizes", "sel", ["Yes", "No (test yourself)"], 0],
    ],
    keep: true,
    hint: "Tap the circle with Point to add points. Line joins any two points or the centre O (tap the pair again to remove it). Tangent adds a tangent at a point. Move drags points round the circle.",
    init(p) {
      const s = { tool: 3, pts: [], seg: [], tan: [], first: null };
      s.pre = -1;
      return s;
    },
    step(s, p) {
      if (s.pre !== p.pre) {
        const q = QPRE[p.pre];
        s.pts = q.pts.slice();
        s.seg = q.seg.map((x) => x.slice());
        s.tan = q.tan.slice();
        s.pre = p.pre;
        s.first = null;
        s.selP = s.pts.length ? 0 : null;
        s.lastPa = null;
      }
      if (s.selP != null && s.selP < s.pts.length) {
        if (s.lastPa != null && p.pa !== s.lastPa)
          s.pts[s.selP] = Math.round((((p.pa % 360) + 360) % 360) * 10) / 10;
        p.pa = s.pts[s.selP];
        s.lastPa = p.pa;
      }
    },
    draw(x, W, H, s, p, K) {
      if (s.pre !== p.pre) CIRCLE.step(s, p);
      bgFill(x, W, H, K, "#fffaf0", "#f0f4ff");
      const tb = toolbar(x, W, QT, s.tool, QC);
      s.tb = tb.hits;
      const g = cgeo(W, H);
      s.g = g;
      x.beginPath();
      x.arc(g.cx, g.cy, g.R, 0, TAU);
      x.fillStyle = "rgba(43,60,255,.05)";
      x.fill();
      x.strokeStyle = "#1a1d24";
      x.lineWidth = 2.5;
      x.stroke();
      dot(x, g.cx, g.cy, 4.5, "#1a1d24");
      txt(x, "O", g.cx + 8, g.cy - 6, "#1a1d24", 13, "left", 700);
      const th = analyse(s, g);
      s.tan.forEach((i) => {
        const a = (s.pts[i] * PI) / 180,
          P = ptXY(g, s.pts[i]),
          d = [-Math.sin(a), -Math.cos(a)],
          L = g.R * 1.6;
        line(
          x,
          [
            [P[0] - d[0] * L, P[1] - d[1] * L],
            [P[0] + d[0] * L, P[1] + d[1] * L],
          ],
          "#138a52",
          2.5,
        );
      });
      s.seg.forEach((q) => {
        const c = q.includes("O") ? "#7a1fa2" : "#e0262f";
        line(x, [nodeXY(s, g, q[0]), nodeXY(s, g, q[1])], c, 2.5);
      });
      if (s.T) {
        dot(x, ...s.T, 5, "#138a52");
        txt(x, "T", s.T[0] + 8, s.T[1] - 6, "#138a52", 13, "left", 700);
      }
      if (p.ang === 0) {
        const vs = ["O", ...s.pts.map((_, i) => i)],
          pal = [
            "#e0262f",
            "#2b3cff",
            "#138a52",
            "#d97706",
            "#7a1fa2",
            "#0891b2",
          ];
        let ci = 0;
        vs.forEach((v) => {
          const R = rays(s, g, v);
          if (R.length < 2) return;
          const V = nodeXY(s, g, v);
          for (let i = 0; i < R.length; i++) {
            let r1 = R[i],
              r2 = R[(i + 1) % R.length];
            let da = (r2.a - r1.a + TAU) % TAU;
            if (R.length === 2 && i === 1) break;
            if (R.length === 2 && da > PI) {
              [r1, r2] = [r2, r1];
              da = TAU - da;
            }
            if (da > PI + 1e-6 && R.length > 2) continue;
            if (r1.t === "t" && r2.t === "t") continue;
            if (da < 1e-3) continue;
            const deg = (da * 180) / PI;
            if (deg > 179.5 && deg < 180.5) continue;
            const col = pal[ci++ % pal.length],
              rad = Math.min(30, g.R * 0.18);
            x.beginPath();
            x.moveTo(...V);
            x.arc(V[0], V[1], rad, -r1.a, -r1.a - da, true);
            x.closePath();
            x.fillStyle = col + "33";
            x.fill();
            x.strokeStyle = col;
            x.lineWidth = 1.5;
            x.stroke();
            const mid = r1.a + da / 2,
              lx = V[0] + (rad + 16) * Math.cos(mid),
              ly = V[1] - (rad + 16) * Math.sin(mid);
            x.save();
            x.font = "700 12px Inter,sans-serif";
            const t2 =
                (Math.abs(deg - Math.round(deg)) < 0.05
                  ? Math.round(deg)
                  : deg.toFixed(1)) + "°",
              w = x.measureText(t2).width + 8;
            rr(x, lx - w / 2, ly - 9, w, 18, 6);
            x.fillStyle = "rgba(255,255,255,.9)";
            x.fill();
            txt(x, t2, lx, ly + 4, col, 12, "center", 700);
            x.restore();
          }
        });
      }
      s.pts.forEach((a, i) => {
        const P = ptXY(g, a);
        if (s.selP === i) {
          x.beginPath();
          x.arc(...P, 12, 0, TAU);
          x.strokeStyle = "#ffb400";
          x.lineWidth = 2.5;
          x.stroke();
          x.lineWidth = 1;
        }
        dot(
          x,
          ...P,
          s.first === i ? 9 : 6,
          s.first === i ? "#ffcc33" : "#2b3cff",
        );
        const L = [
          g.cx + (g.R + 18) * Math.cos((a * PI) / 180),
          g.cy - (g.R + 18) * Math.sin((a * PI) / 180),
        ];
        txt(x, LET[i], L[0], L[1] + 5, "#1a1d24", 15, "center", 700);
      });
      if (s.first === "O") dot(x, g.cx, g.cy, 9, "#ffcc33");
      s.th = th;
      if (g.side) {
        const X0 = W - g.side - 6;
        x.save();
        rr(x, X0, g.tb, g.side, H - g.tb - 8, 12);
        x.fillStyle = "rgba(255,255,255,.92)";
        x.fill();
        x.strokeStyle = "#dcdfe3";
        x.stroke();
        txt(
          x,
          "Circle theorems at work",
          X0 + 12,
          g.tb + 24,
          "#1a1d24",
          14,
          "left",
          700,
        );
        let y = g.tb + 46;
        (th.length
          ? th
          : [
              "Join points with lines, or add a tangent, and the theorems that apply will appear here.",
            ]
        ).forEach((t) => {
          const n = OB.H.wrap(
            x,
            t,
            X0 + 22,
            y,
            g.side - 34,
            16,
            th.length ? "#1a1d24" : "#585e68",
            12,
          );
          if (th.length) dot(x, X0 + 12, y - 4, 3.5, "#e0262f");
          y += n * 16 + 8;
        });
        x.restore();
      }
    },
    drag(s, p, X, Y, W, H, ph) {
      const g = s.g || cgeo(W, H);
      if (ph === "down") {
        const b = hitBox(s.tb || [], X, Y);
        if (b) {
          s.tool = b.i;
          s.first = null;
          return;
        }
      }
      const snap = (a) => {
        const st = [1, 5, 0][p.snap];
        a = (a + 360) % 360;
        return st ? (Math.round(a / st) * st) % 360 : Math.round(a * 10) / 10;
      };
      const angAt = () => snap((Math.atan2(g.cy - Y, X - g.cx) * 180) / PI),
        hitN = () => {
          if (Math.hypot(X - g.cx, Y - g.cy) < 16) return "O";
          let k = null,
            bd = 18;
          s.pts.forEach((a, i) => {
            const P = ptXY(g, a),
              d = Math.hypot(P[0] - X, P[1] - Y);
            if (d < bd) {
              bd = d;
              k = i;
            }
          });
          return k;
        };
      const T = QT[s.tool],
        onC = Math.abs(Math.hypot(X - g.cx, Y - g.cy) - g.R) < 26,
        toggleSeg = (a, b) => {
          const i = s.seg.findIndex(
            (q) => (q[0] === a && q[1] === b) || (q[0] === b && q[1] === a),
          );
          i >= 0 ? s.seg.splice(i, 1) : s.seg.push([a, b]);
        };
      if (T === "Move" || (T === "Point" && ph !== "down")) {
        if (ph === "down") {
          s._m = hitN();
          if (s._m === "O") s._m = null;
          if (s._m != null) {
            s.selP = s._m;
            s.lastPa = null;
          }
        } else if (ph === "move" && s._m != null) {
          s.pts[s._m] = angAt();
          s.lastPa = null;
        } else if (ph === "up") s._m = null;
        if (T === "Move") return;
      }
      if (ph === "down" && T === "Point") {
        const n = hitN();
        if (n !== null) {
          s._m = n === "O" ? null : n;
          return;
        }
        if (onC && s.pts.length < 8) {
          s.pts.push(angAt());
          s._m = s.pts.length - 1;
          s.selP = s._m;
          s.lastPa = null;
        }
        return;
      }
      if (T === "Line") {
        if (ph === "down") {
          const n = hitN();
          if (n === null) {
            s.first = null;
            return;
          }
          s.first = n;
          s._ls = n;
        } else if (ph === "up" && s._ls != null) {
          const n = hitN();
          if (n !== null && n !== s._ls) {
            toggleSeg(s._ls, n);
            s.first = null;
          }
          s._ls = null;
        }
        return;
      }
      if (ph !== "down") return;
      if (T === "Tangent") {
        const n = hitN();
        if (n === null || n === "O") return;
        const i = s.tan.indexOf(n);
        i >= 0 ? s.tan.splice(i, 1) : s.tan.push(n);
      }
      if (T === "Erase") {
        const n = hitN();
        if (n !== null && n !== "O") {
          s.pts.splice(n, 1);
          s.selP = s.pts.length ? 0 : null;
          s.lastPa = null;
          const re = (v) => (v === "O" ? v : v > n ? v - 1 : v);
          s.seg = s.seg.filter((q) => !q.includes(n)).map((q) => q.map(re));
          s.tan = s.tan.filter((t) => t !== n).map(re);
          return;
        }
        const i = s.seg.findIndex((q) => {
          const A = nodeXY(s, g, q[0]),
            B = nodeXY(s, g, q[1]),
            L2 = (B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2,
            t = clamp(
              ((X - A[0]) * (B[0] - A[0]) + (Y - A[1]) * (B[1] - A[1])) /
                (L2 || 1),
              0,
              1,
            );
          return (
            Math.hypot(
              A[0] + t * (B[0] - A[0]) - X,
              A[1] + t * (B[1] - A[1]) - Y,
            ) < 9
          );
        });
        if (i >= 0) s.seg.splice(i, 1);
      }
    },
    read(s, p) {
      const th = s.th || [];
      return [
        [
          "Selected point",
          s.selP != null && s.pts[s.selP] != null
            ? LET[s.selP] + " at " + s.pts[s.selP] + "°"
            : "none (tap a point)",
        ],
        [
          "Points",
          s.pts.map((a, i) => `${LET[i]} at ${a}°`).join(", ") || "none",
        ],
        ["Lines", String(s.seg.length)],
        ["Tangents", String(s.tan.length)],
        ["Theorems found", String(th.length)],
        ...th.slice(0, 3).map((t, i) => ["Theorem " + (i + 1), t]),
      ];
    },
  };

  OB.E.build = OB.mode({ circuit: () => CIRCUIT, circle: () => CIRCLE });
})();
