/* OpenBench simulation engines, part 1: helpers, plot, ode, sort, prob, num, logic, geo, vec */
(function () {
  const TAU = Math.PI * 2,
    R2 = Math.PI / 180,
    PI = Math.PI;
  const SUP = {
    "-": "⁻",
    0: "⁰",
    1: "¹",
    2: "²",
    3: "³",
    4: "⁴",
    5: "⁵",
    6: "⁶",
    7: "⁷",
    8: "⁸",
    9: "⁹",
    "+": "",
  };
  function sig(v, n = 3) {
    if (v == null || !Number.isFinite(+v)) return "—";
    v = +v;
    if (v === 0) return "0";
    const a = Math.abs(v);
    if (a >= 1e5 || a < 1e-3) {
      const [m, e] = v.toExponential(n - 1).split("e");
      return m + "×10" + e.replace(/./g, (c) => SUP[c] ?? c);
    }
    return String(+v.toPrecision(n));
  }
  const f = (v, d = 2) => (Number.isFinite(+v) ? (+v).toFixed(d) : "—");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    rnd = (a, b) => a + Math.random() * (b - a),
    fx = (a, p) => (typeof a === "function" ? a(p) : a);
  function gauss() {
    let u = 0;
    while (!u) u = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * Math.random());
  }
  function grid(x, W, H, K, g = 28) {
    x.fillStyle = K.bg;
    x.fillRect(0, 0, W, H);
    if (K.tint) {
      const gr = x.createLinearGradient(0, 0, W, H);
      gr.addColorStop(0, K.tint + "24");
      gr.addColorStop(1, K.tint + "08");
      x.fillStyle = gr;
      x.fillRect(0, 0, W, H);
    }
    x.strokeStyle = K.tint ? K.tint + "26" : K.grid;
    x.lineWidth = 1;
    x.beginPath();
    for (let i = g; i < W; i += g) {
      x.moveTo(i + 0.5, 0);
      x.lineTo(i + 0.5, H);
    }
    for (let j = g; j < H; j += g) {
      x.moveTo(0, j + 0.5);
      x.lineTo(W, j + 0.5);
    }
    x.stroke();
  }
  function txt(x, s, X, Y, c, sz = 13, al = "left", w = 500) {
    x.fillStyle = c;
    x.font = `${w} ${sz}px Inter,sans-serif`;
    x.textAlign = al;
    x.fillText(String(s), X, Y);
    x.textAlign = "left";
    rec(x, s, X, Y, sz, al);
  }
  function rec(x, s, X, Y, sz, al) {
    const R = window.OB && window.OB.H.rec;
    if (!R || !x.getTransform) return;
    const m = x.getTransform(),
      d = (typeof devicePixelRatio !== "undefined" && devicePixelRatio) || 1,
      w = x.measureText(String(s)).width,
      sx = Math.hypot(m.a, m.b) / d;
    R.push({
      s: String(s),
      x: (m.a * X + m.c * Y + m.e) / d,
      y: (m.b * X + m.d * Y + m.f) / d,
      w: w * sx,
      h: sz * sx,
      al,
    });
  }
  function fit(x, s, mw) {
    s = String(s);
    if (x.measureText(s).width <= mw) return s;
    while (s.length > 1 && x.measureText(s + "…").width > mw)
      s = s.slice(0, -1);
    return s + "…";
  }
  function wrap(x, s, X, Y, mw, lh, c, sz, al = "left", w = 500) {
    x.font = `${w} ${sz}px Inter,sans-serif`;
    const ws = String(s).split(" ");
    let ln = "",
      n = 0;
    ws.forEach((wd, i) => {
      const t = ln ? ln + " " + wd : wd;
      if (x.measureText(t).width > mw && ln) {
        txt(x, ln, X, Y + n * lh, c, sz, al, w);
        n++;
        ln = wd;
      } else ln = t;
    });
    if (ln) {
      txt(x, ln, X, Y + n * lh, c, sz, al, w);
      n++;
    }
    return n;
  }
  const nice = (n) => {
    if (!(n > 0) || !Number.isFinite(n)) return 1;
    const e = 10 ** Math.floor(Math.log10(n)),
      r = n / e;
    return (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * e;
  };
  const fmtn = (v) => {
    const a = Math.abs(v);
    if (a < 1e-9) return "0";
    if (a >= 1e5 || a < 1e-3) return sig(v, 2);
    return String(+v.toFixed(a < 1 ? 2 : a < 10 ? 1 : 0));
  };
  function rr(x, X, Y, w, h, r) {
    if (w < 0) {
      X += w;
      w = -w;
    }
    if (h < 0) {
      Y += h;
      h = -h;
    }
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    x.beginPath();
    x.moveTo(X + r, Y);
    x.arcTo(X + w, Y, X + w, Y + h, r);
    x.arcTo(X + w, Y + h, X, Y + h, r);
    x.arcTo(X, Y + h, X, Y, r);
    x.arcTo(X, Y, X + w, Y, r);
    x.closePath();
  }
  function dot(x, X, Y, r, c) {
    x.beginPath();
    x.arc(X, Y, Math.max(0.5, r), 0, TAU);
    x.fillStyle = c;
    x.fill();
  }
  function line(x, pts, c, w = 2, dash) {
    x.strokeStyle = c;
    x.lineWidth = w;
    x.setLineDash(dash || []);
    x.beginPath();
    pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
    x.stroke();
    x.setLineDash([]);
    x.lineWidth = 1;
  }
  function poly(x, pts, fill, stroke, w = 2) {
    x.beginPath();
    pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
    x.closePath();
    if (fill) {
      x.fillStyle = fill;
      x.fill();
    }
    if (stroke) {
      x.strokeStyle = stroke;
      x.lineWidth = w;
      x.stroke();
      x.lineWidth = 1;
    }
  }
  function arrow(x, x1, y1, x2, y2, c, w = 2.5) {
    const a = Math.atan2(y2 - y1, x2 - x1),
      L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 3) return;
    x.strokeStyle = c;
    x.fillStyle = c;
    x.lineWidth = w;
    x.beginPath();
    x.moveTo(x1, y1);
    x.lineTo(x2 - Math.cos(a) * 7, y2 - Math.sin(a) * 7);
    x.stroke();
    const h = Math.min(11, L * 0.5);
    x.beginPath();
    x.moveTo(x2, y2);
    x.lineTo(x2 - h * Math.cos(a - 0.42), y2 - h * Math.sin(a - 0.42));
    x.lineTo(x2 - h * Math.cos(a + 0.42), y2 - h * Math.sin(a + 0.42));
    x.closePath();
    x.fill();
    x.lineWidth = 1;
  }
  function box(x, W, H, K, xr, yr, xl, yl, xt) {
    const sm = W < 360,
      L = sm ? 40 : 56,
      R = W - 14,
      T = sm ? 22 : 30,
      B = H - (sm ? 26 : 40),
      X = (v) => L + ((v - xr[0]) / (xr[1] - xr[0] || 1)) * (R - L),
      Y = (v) => B - ((v - yr[0]) / (yr[1] - yr[0] || 1)) * (B - T);
    const sx = nice((xr[1] - xr[0]) / (W < 420 ? 3 : 6)),
      sy = nice((yr[1] - yr[0]) / (H < 240 ? 2 : 4));
    x.lineWidth = 1;
    for (
      let i = Math.ceil(yr[0] / sy - 1e-9);
      i * sy <= yr[1] + sy * 1e-6;
      i++
    ) {
      const v = i * sy,
        y = Y(v);
      x.strokeStyle = K.line;
      x.globalAlpha = 0.55;
      x.beginPath();
      x.moveTo(L, y + 0.5);
      x.lineTo(R, y + 0.5);
      x.stroke();
      x.globalAlpha = 1;
      txt(x, fmtn(v), L - 6, y + 4, K.mut, 11, "right");
    }
    if (xt)
      xt.forEach(([v, l]) => txt(x, l, X(v), B + 15, K.mut, 11, "center"));
    else
      for (
        let i = Math.ceil(xr[0] / sx - 1e-9);
        i * sx <= xr[1] + sx * 1e-6;
        i++
      ) {
        const v = i * sx;
        x.fillStyle = K.mut;
        x.fillRect(X(v), B, 1, 4);
        txt(x, fmtn(v), X(v), B + 15, K.mut, 11, "center");
      }
    x.strokeStyle = K.ink;
    x.beginPath();
    x.moveTo(L, T - 4);
    x.lineTo(L, B);
    x.lineTo(R, B);
    x.stroke();
    if (xl && !sm) txt(x, xl, R, B + 32, K.mut, 12, "right");
    if (yl && !sm) txt(x, yl, L, T - 12, K.mut, 12);
    const Xi = (v) => xr[0] + ((v - L) / (R - L || 1)) * (xr[1] - xr[0]),
      Yi = (v) => yr[0] + ((B - v) / (B - T || 1)) * (yr[1] - yr[0]),
      o = { X, Y, L, R, T, B, Xi, Yi };
    if (window.OB) window.OB.H.last = o;
    return o;
  }
  function legend(x, b, K, names, cols) {
    if (b.R - b.L < 240) return;
    x.font = "500 12px Inter,sans-serif";
    let X = b.R;
    for (let k = names.length - 1; k >= 0; k--) {
      const w = x.measureText(names[k]).width;
      X -= w + 16;
      x.fillStyle = cols[k];
      x.fillRect(X, b.T - 20, 10, 10);
      txt(x, names[k], X + 14, b.T - 11, K.ink, 12);
      X -= 12;
    }
  }
  const H = {
    rec: null,
    recT: rec,
    TAU,
    R2,
    PI,
    sig,
    f,
    clamp,
    rnd,
    fx,
    gauss,
    grid,
    txt,
    fit,
    wrap,
    nice,
    fmtn,
    rr,
    dot,
    line,
    poly,
    arrow,
    box,
    legend,
  };
  const OB = (window.OB = {
    E: {},
    L: {},
    H,
    add(s, o) {
      const t = (this.L[s] = this.L[s] || {});
      for (const k in o) {
        t[k] = Object.assign(t[k] || {}, o[k]);
      }
    },
  });
  /* ---------- realism: materials, lighting and scenes shared by every lab ---------- */
  const hexRGB = (c) => {
    if (typeof c !== "string" || c[0] !== "#") return null;
    let h = c.slice(1);
    if (h.length === 3) h = h.replace(/./g, (m) => m + m);
    if (h.length !== 6) return null;
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  };
  const tone = (c, k) => {
    const v = hexRGB(c);
    if (!v) return c;
    const o = v.map((q) => Math.round(k > 0 ? q + (255 - q) * k : q * (1 + k)));
    return `rgb(${o[0]},${o[1]},${o[2]})`;
  };
  const DARK = {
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
  };
  const isDark = (K) => K.bg !== "#ffffff";
  function scene(x, W, H, K) {
    const sc = K.scene;
    if (sc === "space") {
      const g = x.createRadialGradient(
        W * 0.7,
        H * 0.3,
        10,
        W * 0.5,
        H * 0.5,
        Math.max(W, H),
      );
      g.addColorStop(0, "#141a33");
      g.addColorStop(0.6, "#070a16");
      g.addColorStop(1, "#03040a");
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
      let s = 1234;
      const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < Math.min(260, (W * H) / 1800); i++) {
        const X = r() * W,
          Y = r() * H,
          b = r(),
          R = b > 0.97 ? 1.6 : b > 0.85 ? 1 : 0.6;
        x.globalAlpha = 0.25 + 0.75 * r();
        x.fillStyle = b > 0.93 ? "#ffe9c4" : b > 0.86 ? "#c9d8ff" : "#ffffff";
        x.fillRect(X, Y, R, R);
      }
      x.globalAlpha = 1;
      return;
    }
    if (sc === "optics") {
      x.fillStyle = "#14171d";
      x.fillRect(0, 0, W, H);
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "rgba(255,255,255,.04)");
      g.addColorStop(1, "rgba(0,0,0,.25)");
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
      x.fillStyle = "rgba(255,255,255,.07)";
      for (let X = 12; X < W; X += 25)
        for (let Y = 12; Y < H; Y += 25) {
          x.beginPath();
          x.arc(X, Y, 1.6, 0, TAU);
          x.fill();
        }
      vig(x, W, H, 0.45);
      return;
    }
    const dk = isDark(K),
      g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, dk ? "#1d2129" : "#f7f5f1");
    g.addColorStop(1, dk ? "#12151b" : "#e6e1d9");
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    if (K.tint) {
      x.fillStyle = K.tint + "0c";
      x.fillRect(0, 0, W, H);
    }
    vig(x, W, H, dk ? 0.35 : 0.12);
  }
  function vig(x, W, H, a) {
    const g = x.createRadialGradient(
      W / 2,
      H / 2,
      Math.min(W, H) * 0.35,
      W / 2,
      H / 2,
      Math.max(W, H) * 0.75,
    );
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, `rgba(0,0,0,${a})`);
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  }
  function sphere(x, X, Y, r, c) {
    const g = x.createRadialGradient(
      X - r * 0.38,
      Y - r * 0.42,
      r * 0.08,
      X,
      Y,
      r,
    );
    g.addColorStop(0, tone(c, 0.6));
    g.addColorStop(0.45, c);
    g.addColorStop(1, tone(c, -0.5));
    x.beginPath();
    x.arc(X, Y, r, 0, TAU);
    x.fillStyle = g;
    x.fill();
    x.beginPath();
    x.ellipse(X - r * 0.35, Y - r * 0.42, r * 0.28, r * 0.17, -0.6, 0, TAU);
    x.fillStyle = "rgba(255,255,255,.55)";
    x.fill();
  }
  function shadow(x, X, Y, rx, ry, a) {
    const g = x.createRadialGradient(X, Y, 0, X, Y, rx);
    g.addColorStop(0, `rgba(0,0,0,${a == null ? 0.28 : a})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.save();
    x.translate(X, Y);
    x.scale(1, ry / rx);
    x.translate(-X, -Y);
    x.fillStyle = g;
    x.beginPath();
    x.arc(X, Y, rx, 0, TAU);
    x.fill();
    x.restore();
  }
  function block(x, X, Y, w, h, c, label, opt) {
    opt = opt || {};
    x.save();
    x.shadowColor = "rgba(0,0,0,.3)";
    x.shadowBlur = Math.min(14, h * 0.4);
    x.shadowOffsetY = Math.min(6, h * 0.15);
    rr(x, X, Y, w, h, Math.min(5, w * 0.12));
    const g = x.createLinearGradient(X, Y, X, Y + h);
    g.addColorStop(0, tone(c, 0.32));
    g.addColorStop(0.18, tone(c, 0.08));
    g.addColorStop(0.85, c);
    g.addColorStop(1, tone(c, -0.35));
    x.fillStyle = g;
    x.fill();
    x.restore();
    rr(x, X + 0.5, Y + 0.5, w - 1, h - 1, Math.min(5, w * 0.12));
    x.strokeStyle = tone(c, -0.45);
    x.lineWidth = 1;
    x.stroke();
    x.fillStyle = "rgba(255,255,255,.35)";
    x.fillRect(X + 3, Y + 1.5, w - 6, 1.5);
    if (label) {
      x.save();
      x.font = `700 ${opt.sz || 12}px Inter,sans-serif`;
      x.textAlign = "center";
      x.fillStyle = "rgba(0,0,0,.35)";
      x.fillText(label, X + w / 2, Y + h / 2 + 5);
      x.fillStyle = "#fff";
      x.fillText(label, X + w / 2, Y + h / 2 + 4);
      x.restore();
    }
  }
  function woodFill(x, path, X0, Y0, X1, Y1) {
    const g = x.createLinearGradient(X0, Y0, X1, Y1);
    g.addColorStop(0, "#d9b182");
    g.addColorStop(0.5, "#c4935f");
    g.addColorStop(1, "#9c6b3c");
    x.fillStyle = g;
    x.fill(path);
    x.save();
    x.clip(path);
    x.strokeStyle = "rgba(110,65,25,.22)";
    x.lineWidth = 1;
    for (let i = -20; i < 60; i++) {
      const y = Y0 + i * 7;
      x.beginPath();
      x.moveTo(X0 - 50, y);
      for (let X = X0 - 50; X <= X1 + 50; X += 20)
        x.lineTo(X, y + Math.sin(X * 0.03 + i) * 2.5 + (X - X0) * 0.02);
      x.stroke();
    }
    x.restore();
  }
  function floor(x, y, X0, X1, K, th) {
    th = th || 12;
    const p = new Path2D();
    p.rect(X0, y, X1 - X0, th);
    if (isDark(K)) {
      x.fillStyle = "#2a2f3a";
      x.fill(p);
    } else woodFill(x, p, X0, y, X1, y + th);
    x.fillStyle = "rgba(255,255,255,.45)";
    x.fillRect(X0, y, X1 - X0, 1.5);
    const g = x.createLinearGradient(0, y + th, 0, y + th + 10);
    g.addColorStop(0, "rgba(0,0,0,.18)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(X0, y + th, X1 - X0, 10);
  }
  function metalRect(x, X, Y, w, h, vert, c) {
    const g = vert
        ? x.createLinearGradient(X, 0, X + w, 0)
        : x.createLinearGradient(0, Y, 0, Y + h),
      b = c || "#9aa3ad";
    g.addColorStop(0, tone(b, -0.35));
    g.addColorStop(0.3, tone(b, 0.55));
    g.addColorStop(0.55, b);
    g.addColorStop(1, tone(b, -0.45));
    x.fillStyle = g;
    x.fillRect(X, Y, w, h);
  }
  function coil(x, cx, y0, y1, R, n, c) {
    const L = y1 - y0,
      N = n * 24;
    c = c || "#8c949e";
    x.lineCap = "round";
    for (const front of [0, 1]) {
      for (let i = 0; i < N; i++) {
        const a = (i / 24) * TAU,
          b = ((i + 1) / 24) * TAU,
          fr = Math.cos(a + 0.13) > 0;
        if (fr !== !!front) continue;
        x.strokeStyle = front
          ? tone(c, 0.15 + 0.35 * Math.max(0, Math.cos(a)))
          : tone(c, -0.4);
        x.lineWidth = front ? 2.6 : 2;
        x.beginPath();
        x.moveTo(cx + R * Math.sin(a), y0 + (L * i) / N);
        x.lineTo(cx + R * Math.sin(b), y0 + (L * (i + 1)) / N);
        x.stroke();
      }
    }
    x.lineCap = "butt";
    x.lineWidth = 1;
  }
  function brass(x, cx, Y, w, h, label) {
    x.save();
    x.shadowColor = "rgba(0,0,0,.3)";
    x.shadowBlur = 8;
    x.shadowOffsetY = 3;
    const g = x.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
    g.addColorStop(0, "#7a5a1c");
    g.addColorStop(0.3, "#f3d98a");
    g.addColorStop(0.55, "#c9a23f");
    g.addColorStop(1, "#6b4d14");
    x.fillStyle = g;
    rr(x, cx - w / 2, Y, w, h, 3);
    x.fill();
    x.restore();
    x.strokeStyle = "rgba(80,55,10,.6)";
    x.lineWidth = 1;
    for (let k = 1; k < Math.floor(h / 9); k++) {
      x.beginPath();
      x.moveTo(cx - w / 2, Y + k * 9);
      x.lineTo(cx + w / 2, Y + k * 9);
      x.stroke();
    }
    x.fillStyle = "rgba(40,25,0,.7)";
    x.fillRect(cx - 1.5, Y, 3, h * 0.35);
    if (label) {
      x.save();
      x.font = "700 11px Inter,sans-serif";
      x.textAlign = "center";
      x.fillStyle = "rgba(255,255,255,.85)";
      x.fillText(label, cx, Y + h - 4);
      x.restore();
    }
  }
  const LIQ = {
    cuso4: ["#a8d4ff", "#1f66d1"],
    water: ["#e4f2ff", "#9cc8ee"],
    sea: ["#b8e6e0", "#3c9a9a"],
    oil: ["#fff0b0", "#d9a933"],
    mercury: ["#f2f4f7", "#8d949e"],
    honey: ["#ffd27a", "#b9741a"],
    glycerine: ["#eef4fb", "#b9c9dc"],
    ethanol: ["#eef6ff", "#a9c8ee"],
  };
  function liquid(x, X, Y, w, h, kind, men) {
    const c = LIQ[kind] || LIQ.water,
      g = x.createLinearGradient(X, 0, X + w, 0);
    g.addColorStop(0, c[1]);
    g.addColorStop(0.35, c[0]);
    g.addColorStop(1, c[1]);
    x.save();
    x.globalAlpha = 0.78;
    x.fillStyle = g;
    x.fillRect(X, Y, w, h);
    x.globalAlpha = 1;
    const m = men == null ? Math.min(6, w * 0.08) : men;
    x.beginPath();
    x.moveTo(X, Y - m);
    x.quadraticCurveTo(X + w / 2, Y + m * 1.2, X + w, Y - m);
    x.lineTo(X + w, Y);
    x.lineTo(X, Y);
    x.closePath();
    x.fillStyle = c[1];
    x.globalAlpha = 0.55;
    x.fill();
    x.globalAlpha = 1;
    x.strokeStyle = "rgba(255,255,255,.7)";
    x.lineWidth = 1.2;
    x.beginPath();
    x.moveTo(X + 2, Y - m * 0.8);
    x.quadraticCurveTo(X + w / 2, Y + m * 1.1, X + w - 2, Y - m * 0.8);
    x.stroke();
    x.restore();
  }
  function glass(x, X, Y, w, h, opt) {
    opt = opt || {};
    const t = opt.t || 4;
    x.save();
    x.fillStyle = "rgba(220,235,245,.12)";
    x.fillRect(X, Y, w, h);
    const side = (sx) => {
      const g = x.createLinearGradient(sx, 0, sx + t, 0);
      g.addColorStop(0, "rgba(140,170,190,.75)");
      g.addColorStop(0.5, "rgba(255,255,255,.85)");
      g.addColorStop(1, "rgba(120,150,170,.6)");
      x.fillStyle = g;
      x.fillRect(sx, Y, t, h);
    };
    side(X - t);
    side(X + w);
    if (!opt.open) {
      x.fillStyle = "rgba(140,170,190,.0)";
    }
    const gb = x.createLinearGradient(0, Y + h, 0, Y + h + t);
    gb.addColorStop(0, "rgba(150,180,200,.85)");
    gb.addColorStop(1, "rgba(90,120,140,.8)");
    x.fillStyle = gb;
    x.fillRect(X - t, Y + h, w + 2 * t, t);
    x.fillStyle = "rgba(255,255,255,.28)";
    x.fillRect(X + w * 0.08, Y + h * 0.05, Math.max(2, w * 0.04), h * 0.85);
    x.fillStyle = "rgba(255,255,255,.12)";
    x.fillRect(X + w * 0.15, Y + h * 0.05, Math.max(1, w * 0.015), h * 0.85);
    if (opt.rim !== false) {
      x.fillStyle = "rgba(200,225,240,.9)";
      x.fillRect(X - t - 2, Y - 2, t + 2, 3);
      x.fillRect(X + w, Y - 2, t + 2, 3);
    }
    x.restore();
  }
  function beam(x, X1, Y1, X2, Y2, c, w) {
    x.save();
    x.globalCompositeOperation = "lighter";
    x.lineCap = "round";
    [
      [w * 6, 0.08],
      [w * 3, 0.18],
      [w * 1.4, 0.55],
      [w * 0.6, 1],
    ].forEach(([lw, a]) => {
      x.globalAlpha = a;
      x.strokeStyle = c;
      x.lineWidth = lw;
      x.beginPath();
      x.moveTo(X1, Y1);
      x.lineTo(X2, Y2);
      x.stroke();
    });
    x.restore();
  }
  Object.assign(H, {
    tone,
    scene,
    sphere,
    shadow,
    block,
    woodFill,
    floor,
    metalRect,
    coil,
    brass,
    liquid,
    glass,
    beam,
    DARK,
    isDark,
  });
  const _grid = H.grid;
  H.grid = grid2;
  function grid2(x, W, H2, K, g) {
    if (K && K.scene) return scene(x, W, H2, K);
    return _grid(x, W, H2, K, g);
  }
  const _dot = H.dot;
  H.dot = function (x, X, Y, r, c) {
    if (r >= 4.5 && hexRGB(c)) return sphere(x, X, Y, r, c);
    return _dot(x, X, Y, r, c);
  };
  const _line = H.line;
  H.line = function (x, pts, c, w = 2, dash) {
    if (w >= 5 && !dash && hexRGB(c)) {
      x.save();
      x.lineCap = "round";
      x.lineJoin = "round";
      _line(x, pts, tone(c, -0.35), w);
      _line(x, pts, c, w * 0.7);
      x.globalAlpha = 0.5;
      _line(x, pts, tone(c, 0.55), Math.max(1.2, w * 0.22));
      x.restore();
      return;
    }
    return _line(x, pts, c, w, dash);
  };
  OB.make = function (spec, id, title, sub) {
    const fn = OB.E[spec.e];
    if (!fn) throw Error("No engine " + spec.e);
    const eg = fn(spec);
    const c = (eg.c || []).map((a) => a.slice());
    if (spec.p)
      c.forEach((a) => {
        if (a[0] in spec.p) {
          if (a[2] === "sel") a[4] = spec.p[a[0]];
          else a[5] = spec.p[a[0]];
        }
      });
    const scn = {
        mech: "lab",
        part: "lab",
        field: "lab",
        wave: "lab",
        atom: "lab",
        circ: "lab",
        gene: "lab",
        ray: "optics",
        orbit: "space",
      }[spec.e],
      dw =
        eg.draw && scn
          ? function (x, W, H2, s2, p2, K) {
              return eg.draw(
                x,
                W,
                H2,
                s2,
                p2,
                Object.assign(
                  {},
                  scn === "lab" ? K : Object.assign({}, K, DARK),
                  { scene: scn },
                ),
              );
            }
          : eg.draw;
    return {
      id,
      t: title,
      sub,
      lv: [],
      d: spec.q,
      q: spec.q,
      c,
      init: eg.init || (() => ({})),
      step: eg.step,
      draw: dw,
      read: eg.read || (() => []),
      click: eg.click,
      drag: eg.drag,
      hint: eg.hint || spec.hint,
      keep: !!eg.keep,
      warm: eg.warm || (spec.e === "ode" ? 300 : spec.e === "prob" ? 150 : 45),
    };
  };
  const mode = (T) => (S) => {
    const m = T[S.m];
    if (!m) throw Error("No mode " + S.m);
    const o = m(S);
    if (S.c) o.c = S.c;
    return o;
  };
  OB.mode = mode;
  const COLS = (K) => [
    K.acc,
    K.cor,
    K.grn,
    K.yel,
    K.pur || "#7a1fa2",
    K.tea || "#0891b2",
  ];

  /* ---------- plot: y = f(x) curves, points or bars ---------- */
  OB.E.plot = (S) => ({
    c: S.c || [],
    keep: true,
    init: () => ({ t: 0 }),
    step(s, p, dt) {
      s.t += dt;
    },
    draw(x, W, H, s, p, K) {
      grid(x, W, H, K);
      const XA = fx(S.x, p),
        YA = fx(S.y, p) || ["", 0, null],
        xr = [XA[1], XA[2]],
        n = W < 300 ? 90 : 260,
        xs = [],
        ys = [];
      if (S.f)
        for (let i = 0; i <= n; i++) {
          const v = xr[0] + ((xr[1] - xr[0]) * i) / n,
            y = S.f(v, p);
          xs.push(v);
          ys.push(Array.isArray(y) ? y : [y]);
        }
      const pts = S.pts ? S.pts(p) : [];
      let yr = [YA[1], YA[2]];
      if (yr[1] == null) {
        let m = -Infinity;
        ys.forEach((a) =>
          a.forEach((v) => {
            if (Number.isFinite(v) && v > m) m = v;
          }),
        );
        pts.forEach((q) => {
          if (q[1] > m) m = q[1];
        });
        yr[1] = m > yr[0] ? yr[0] + (m - yr[0]) * 1.15 : yr[0] + 1;
      }
      const b = box(x, W, H, K, xr, yr, XA[0], YA[0], S.xt && S.xt(p)),
        C = COLS(K),
        col = (k) => (S.col && S.col[k] ? K[S.col[k]] : C[k % 6]);
      x.save();
      x.beginPath();
      x.rect(b.L, b.T - 6, b.R - b.L + 2, b.B - b.T + 6);
      x.clip();
      if (S.ex0) S.ex0(x, b, p, K, s);
      const bw = S.bar ? fx(S.bar, p) : 0;
      pts.forEach((q) => {
        const c = q[2] ? K[q[2]] || q[2] : K.acc;
        if (bw) {
          const w = Math.max(
              2,
              Math.abs(b.X(xr[0] + bw) - b.X(xr[0])) * (S.gap ?? 0.86),
            ),
            y0 = b.Y(Math.max(yr[0], 0)),
            y1 = b.Y(q[1]);
          x.fillStyle = c;
          x.globalAlpha = q[3] ?? 0.85;
          x.fillRect(b.X(q[0]) - w / 2, Math.min(y0, y1), w, Math.abs(y0 - y1));
          x.globalAlpha = 1;
        } else dot(x, b.X(q[0]), b.Y(q[1]), q[3] || 5, q[2] ? c : K.cor);
      });
      const nc = ys.length ? ys[0].length : 0,
        span = yr[1] - yr[0];
      for (let k = 0; k < nc; k++) {
        x.strokeStyle = col(k);
        x.lineWidth = k ? 2.2 : 3;
        x.setLineDash(S.dash && S.dash[k] ? [6, 5] : []);
        x.beginPath();
        let pen = 0;
        for (let i = 0; i < xs.length; i++) {
          const v = ys[i][k];
          if (
            !Number.isFinite(v) ||
            v > yr[1] + span * 3 ||
            v < yr[0] - span * 3
          ) {
            pen = 0;
            continue;
          }
          const X = b.X(xs[i]),
            Y = b.Y(v);
          pen ? x.lineTo(X, Y) : x.moveTo(X, Y);
          pen = 1;
        }
        x.stroke();
      }
      x.setLineDash([]);
      x.lineWidth = 1;
      if (S.vl)
        S.vl(p).forEach(([v, l]) => {
          x.setLineDash([4, 4]);
          x.strokeStyle = K.yel;
          x.lineWidth = 1.5;
          x.beginPath();
          x.moveTo(b.X(v), b.T);
          x.lineTo(b.X(v), b.B);
          x.stroke();
          x.setLineDash([]);
          x.lineWidth = 1;
          if (l && W >= 300) txt(x, l, b.X(v) + 5, b.T + 12, K.mut, 11);
        });
      if (S.hl)
        S.hl(p).forEach(([v, l]) => {
          x.setLineDash([4, 4]);
          x.strokeStyle = K.yel;
          x.lineWidth = 1.5;
          x.beginPath();
          x.moveTo(b.L, b.Y(v));
          x.lineTo(b.R, b.Y(v));
          x.stroke();
          x.setLineDash([]);
          x.lineWidth = 1;
          if (l && W >= 300) txt(x, l, b.R - 4, b.Y(v) - 5, K.mut, 11, "right");
        });
      const mx = S.m
        ? S.m(p)
        : nc && S.tr !== false
          ? xr[0] + (xr[1] - xr[0]) * ((s.t / 6) % 1)
          : null;
      if (mx != null && nc) {
        const v = S.f(mx, p),
          y0 = Array.isArray(v) ? v[S.mk || 0] : v;
        if (Number.isFinite(y0) && y0 <= yr[1] + span && y0 >= yr[0] - span) {
          x.setLineDash([3, 4]);
          x.strokeStyle = K.mut;
          x.beginPath();
          x.moveTo(b.X(mx), b.B);
          x.lineTo(b.X(mx), b.Y(y0));
          x.lineTo(b.L, b.Y(y0));
          x.stroke();
          x.setLineDash([]);
          dot(x, b.X(mx), b.Y(y0), 6, K.cor);
        }
      }
      if (S.ex) S.ex(x, b, p, K, s);
      x.restore();
      if (S.L)
        legend(
          x,
          b,
          K,
          S.L,
          S.L.map((_, k) => col(k)),
        );
    },
    read(s, p) {
      return S.r ? S.r(p) : [];
    },
  });

  /* ---------- ode: time series from differential equations ---------- */
  OB.E.ode = (S) => {
    const I = (p) => {
      const y = S.v.map((v) => (typeof v[1] === "function" ? v[1](p) : v[1]));
      return { y, t: 0, h: [[0, ...y]], hold: 0 };
    };
    return {
      c: S.c || [],
      init: I,
      step(s, p, dt) {
        if (s.t >= S.T) {
          s.hold += dt;
          if (s.hold > 2.5) Object.assign(s, I(p));
          return;
        }
        const n = 12,
          h = Math.min((S.T / 8) * dt, S.T) / n;
        for (let i = 0; i < n; i++) {
          const y = s.y,
            t = s.t,
            a = (k, c) => y.map((v, j) => v + k[j] * c),
            k1 = S.d(y, p, t),
            k2 = S.d(a(k1, h / 2), p, t + h / 2),
            k3 = S.d(a(k2, h / 2), p, t + h / 2),
            k4 = S.d(a(k3, h), p, t + h);
          s.y = y.map((v, j) => {
            const r = v + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
            return S.neg ? r : Math.max(0, r);
          });
          s.t += h;
        }
        s.h.push([s.t, ...s.y]);
        if (s.h.length > 900) s.h = s.h.filter((_, i) => i % 2 === 0);
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const YA = fx(S.y, p) || ["", 0, null];
        let lo = YA[1],
          hi = YA[2];
        const sh = S.v.map((v, k) => v[2] !== 0);
        if (hi == null) {
          hi = lo + 1e-9;
          s.h.forEach((r) =>
            r.slice(1).forEach((v, k) => {
              if (sh[k] && v > hi) hi = v;
            }),
          );
          hi = lo + (hi - lo) * 1.15;
        }
        const b = box(x, W, H, K, [0, S.T], [lo, hi], S.x || "Time", YA[0]),
          C = COLS(K);
        x.save();
        x.beginPath();
        x.rect(b.L, b.T - 6, b.R - b.L + 2, b.B - b.T + 8);
        x.clip();
        if (S.ex0) S.ex0(x, b, p, K, s);
        S.v.forEach((v, k) => {
          if (!sh[k]) return;
          x.strokeStyle = C[k % 6];
          x.lineWidth = 2.6;
          x.beginPath();
          s.h.forEach((r, i) => {
            const X = b.X(r[0]),
              Y = b.Y(clamp(r[k + 1], lo, hi));
            i ? x.lineTo(X, Y) : x.moveTo(X, Y);
          });
          x.stroke();
          const r = s.h[s.h.length - 1];
          dot(x, b.X(r[0]), b.Y(clamp(r[k + 1], lo, hi)), 5, C[k % 6]);
        });
        if (S.hl)
          S.hl(p).forEach(([v, l]) => {
            x.setLineDash([4, 4]);
            x.strokeStyle = K.yel;
            x.beginPath();
            x.moveTo(b.L, b.Y(v));
            x.lineTo(b.R, b.Y(v));
            x.stroke();
            x.setLineDash([]);
            if (l && W >= 300)
              txt(x, l, b.R - 4, b.Y(v) - 5, K.mut, 11, "right");
          });
        x.restore();
        x.lineWidth = 1;
        legend(
          x,
          b,
          K,
          S.v.filter((v, k) => sh[k]).map((v) => v[0]),
          S.v.map((v, k) => C[k % 6]).filter((c, k) => sh[k]),
        );
      },
      read(s, p) {
        return S.r
          ? S.r(s.y, p, s.t, s)
          : [
              ...S.v
                .map((v, k) => [v[0], sig(s.y[k]) + (v[3] ? " " + v[3] : "")])
                .filter((r, k) => S.v[k][2] !== 0)
                .slice(0, 3),
              ["Time", f(s.t, 1) + " " + (S.tu || "s")],
            ];
      },
    };
  };

  /* ---------- sort: classify items into groups (tap item, then group) ---------- */
  OB.E.sort = (S) => ({
    c: [["show", "Mode", "sel", ["Sort it yourself", "Show answers"], 0]],
    warm: 1,
    init(p) {
      const it = S.items
        .map((a) => ({ t: a[0], k: a[1], at: p.show ? a[1] : -1 }))
        .sort(() => Math.random() - 0.5);
      return {
        it,
        sel: -1,
        hit: [],
        miss: 0,
        msg: p.show
          ? "Every item is shown in its correct group."
          : "Tap an item, then tap the group it belongs to.",
      };
    },
    click(s, p, X, Y) {
      const h = s.hit.find(
        (r) => X >= r.x && X <= r.x + r.w && Y >= r.y && Y <= r.y + r.h,
      );
      if (!h) return;
      if (h.ty === "i") {
        s.sel = h.i;
        s.msg = `Selected “${s.it[h.i].t}”. Now tap a group.`;
        return;
      }
      if (s.sel < 0) {
        s.msg = "Tap an item first, then a group.";
        return;
      }
      const it = s.it[s.sel];
      if (it.k === h.i) {
        it.at = h.i;
        s.msg = `Correct: ${it.t} → ${S.cats[h.i]}.`;
        s.sel = -1;
      } else {
        s.miss++;
        s.msg = `Not quite: ${it.t} doesn't go in “${S.cats[h.i]}”. Try another group.`;
      }
    },
    draw(x, W, H, s, p, K) {
      grid(x, W, H, K);
      const sm = W < 440 || H < 280,
        sz = sm ? 11 : 14,
        pd = sm ? 6 : 11,
        ch = Math.round(sz + pd * 1.3);
      x.font = `500 ${sz}px Inter,sans-serif`;
      s.hit = [];
      let X = 12,
        Y = 12;
      s.it.forEach((it, i) => {
        if (it.at >= 0) return;
        const w = Math.min(W - 24, x.measureText(it.t).width + pd * 2);
        if (X + w > W - 12) {
          X = 12;
          Y += ch + 6;
        }
        const on = i === s.sel;
        rr(x, X, Y, w, ch, ch / 2);
        x.fillStyle = on ? K.acc : K.pp;
        x.fill();
        x.strokeStyle = on ? K.acc : K.line;
        x.stroke();
        x.font = `500 ${sz}px Inter,sans-serif`;
        txt(
          x,
          fit(x, it.t, w - pd * 2),
          X + pd,
          Y + ch / 2 + sz * 0.36,
          on ? "#fff" : K.ink,
          sz,
        );
        s.hit.push({ ty: "i", i, x: X, y: Y, w, h: ch });
        X += w + 6;
      });
      const left = s.it.filter((i) => i.at < 0).length;
      if (!left)
        txt(
          x,
          s.miss
            ? `All sorted, with ${s.miss} mistake${s.miss > 1 ? "s" : ""}. Press Reset to try again.`
            : "All sorted with no mistakes!",
          12,
          Y + ch * 0.7,
          K.grn,
          sz + 1,
          "left",
          600,
        );
      const top = Math.max(Y + ch + 14, H * 0.34),
        bot = H - (sm ? 18 : 30),
        n = S.cats.length,
        g = 8,
        bw = (W - 24 - g * (n - 1)) / n,
        hs = sm ? 10 : 13;
      const BC = [K.acc, K.cor, K.grn, K.yel === "#f2b705" ? "#b7791f" : K.yel];
      S.cats.forEach((c, i) => {
        const bx = 12 + i * (bw + g),
          bc = BC[i % 4];
        rr(x, bx, top, bw, bot - top, 10);
        x.fillStyle = K.bg;
        x.fill();
        x.fillStyle = bc + "16";
        x.fill();
        x.strokeStyle = bc;
        x.lineWidth = s.sel >= 0 ? 3 : 1.5;
        x.stroke();
        x.lineWidth = 1;
        const nl = wrap(
          x,
          c,
          bx + bw / 2,
          top + hs + 6,
          bw - 10,
          hs + 3,
          bc,
          hs,
          "center",
          700,
        );
        let yy = top + nl * (hs + 3) + 14;
        x.font = `500 ${hs - 1}px Inter,sans-serif`;
        s.it
          .filter((it) => it.at === i)
          .forEach((it) => {
            if (yy < bot - 4)
              txt(x, fit(x, "✓ " + it.t, bw - 12), bx + 6, yy, bc, hs - 1);
            yy += hs + 3;
          });
        s.hit.push({ ty: "b", i, x: bx, y: top, w: bw, h: bot - top });
      });
      x.font = `500 ${sm ? 10 : 12}px Inter,sans-serif`;
      txt(x, fit(x, s.msg, W - 24), 12, H - (sm ? 5 : 10), K.mut, sm ? 10 : 12);
    },
    read(s) {
      const n = s.it.length,
        d = s.it.filter((i) => i.at >= 0).length;
      return [
        ["Sorted", `${d} / ${n}`],
        ["Mistakes", String(s.miss)],
        ["Accuracy", d ? Math.round((100 * d) / (d + s.miss)) + "%" : "—"],
        ["Groups", String(S.cats.length)],
      ];
    },
  });

  /* ---------- prob: chance, statistics and data ---------- */
  const lf = [0];
  for (let i = 1; i <= 400; i++) lf[i] = lf[i - 1] + Math.log(i);
  const binom = (n, k, p) =>
    k < 0 || k > n
      ? 0
      : Math.exp(
          lf[n] -
            lf[k] -
            lf[n - k] +
            k * Math.log(p || 1e-300) +
            (n - k) * Math.log(1 - p || 1e-300),
        );
  const fact = (n) => {
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  };
  function hist(x, b, data, bins, lo, hi, c) {
    const cnt = Array(bins).fill(0);
    data.forEach((v) => {
      const i = Math.floor(((v - lo) / (hi - lo)) * bins);
      if (i >= 0 && i < bins) cnt[i]++;
    });
    return cnt;
  }
  const PROB = {
    coin: (S) => ({
      c: [
        ["pH", "Chance of heads", 0, 1, 0.05, 0.5, ""],
        ["rate", "Flips per second", 1, 100, 1, 20, ""],
      ],
      init: () => ({ h: 0, n: 0, acc: 0, hi: [] }),
      step(s, p, dt) {
        const pr = S.pf ? S.pf(p) : p.pH;
        s.acc += dt * p.rate;
        while (s.acc >= 1 && s.n < 20000) {
          s.acc--;
          s.n++;
          if (Math.random() < pr) s.h++;
          s.hi.push(s.h / s.n);
          if (s.hi.length > 800) s.hi = s.hi.filter((_, i) => i % 2 === 0);
        }
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const pr = S.pf ? S.pf(p) : p.pH,
          lab = S.lab || ["Heads", "Tails"],
          w2 = W * 0.66,
          b = box(
            x,
            w2,
            H,
            K,
            [0, Math.max(10, s.n)],
            [0, 1],
            "Number of trials",
            "Proportion: " + lab[0],
          );
        x.setLineDash([5, 4]);
        x.strokeStyle = K.yel;
        x.beginPath();
        x.moveTo(b.L, b.Y(pr));
        x.lineTo(b.R, b.Y(pr));
        x.stroke();
        x.setLineDash([]);
        x.strokeStyle = K.acc;
        x.lineWidth = 2.5;
        x.beginPath();
        s.hi.forEach((v, i) => {
          const X = b.L + ((i + 1) / s.hi.length) * (b.X(s.n) - b.L),
            Y = b.Y(v);
          i ? x.lineTo(X, Y) : x.moveTo(X, Y);
        });
        x.stroke();
        x.lineWidth = 1;
        const bx = w2 + 20,
          bwid = (W - bx - 20) / 2 - 8,
          mx = Math.max(1, s.h, s.n - s.h),
          bb = H - 34;
        [
          [s.h, K.acc, lab[0]],
          [s.n - s.h, K.cor, lab[1]],
        ].forEach(([v, c, l], i) => {
          const X = bx + i * (bwid + 16),
            h = ((bb - 30) * v) / mx;
          x.fillStyle = c;
          x.fillRect(X, bb - h, bwid, h);
          txt(x, v, X + bwid / 2, bb - h - 6, K.ink, 12, "center", 600);
          txt(x, l, X + bwid / 2, bb + 16, K.mut, 12, "center");
        });
      },
      read: (s, p) => {
        const lab = S.lab || ["Heads", "Tails"],
          pr = S.pf ? S.pf(p) : p.pH;
        return [
          [lab[0], String(s.h)],
          [lab[1], String(s.n - s.h)],
          ["Observed", s.n ? f(s.h / s.n, 3) : "—"],
          ["Theory", f(pr, 3)],
        ];
      },
    }),
    dice: (S) => ({
      c: [
        ["nd", "Number of dice", 1, 4, 1, 2, ""],
        ["rate", "Rolls per second", 1, 200, 1, 30, ""],
      ],
      init: (p) => ({ c: {}, n: 0, acc: 0, sum: 0 }),
      step(s, p, dt) {
        s.acc += dt * p.rate;
        while (s.acc >= 1 && s.n < 50000) {
          s.acc--;
          let t = 0;
          for (let i = 0; i < p.nd; i++) t += 1 + Math.floor(Math.random() * 6);
          s.c[t] = (s.c[t] || 0) + 1;
          s.n++;
          s.sum += t;
        }
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        let e = [1];
        for (let d = 0; d < p.nd; d++) {
          const ne = Array(e.length + 6).fill(0);
          e.forEach((v, i) => {
            for (let k = 1; k <= 6; k++) ne[i + k] += v / 6;
          });
          e = ne;
        }
        const lo = p.nd,
          hi = 6 * p.nd,
          mx =
            Math.max(
              ...e.slice(lo),
              ...Object.values(s.c).map((v) => v / (s.n || 1)),
            ) * 1.15,
          b = box(
            x,
            W,
            H,
            K,
            [lo - 0.6, hi + 0.6],
            [0, mx],
            "Total score",
            "Relative frequency",
          );
        for (let t = lo; t <= hi; t++) {
          const o = (s.c[t] || 0) / (s.n || 1),
            w = Math.max(3, (b.X(1) - b.X(0)) * 0.7);
          x.fillStyle = K.acc;
          x.globalAlpha = 0.85;
          x.fillRect(b.X(t) - w / 2, b.Y(o), w, b.B - b.Y(o));
          x.globalAlpha = 1;
          dot(x, b.X(t), b.Y(e[t]), 4, K.cor);
        }
        legend(x, b, K, ["Observed", "Theory"], [K.acc, K.cor]);
      },
      read: (s, p) => {
        let best = 0,
          bt = "—";
        for (const k in s.c)
          if (s.c[k] > best) {
            best = s.c[k];
            bt = k;
          }
        return [
          ["Rolls", String(s.n)],
          ["Most common", bt],
          ["Mean", s.n ? f(s.sum / s.n) : "—"],
          ["Theory mean", f(3.5 * p.nd, 1)],
        ];
      },
    }),
    galton: (S) => ({
      c: [
        ["rows", "Rows of pegs", 4, 16, 1, 10, ""],
        ["p", "Chance of bouncing right", 0.1, 0.9, 0.05, 0.5, ""],
      ],
      init: (p) => ({
        bins: Array(p.rows + 1).fill(0),
        balls: [],
        acc: 0,
        n: 0,
        sum: 0,
      }),
      step(s, p, dt) {
        s.acc += dt * 14;
        while (s.acc >= 1) {
          s.acc--;
          if (s.balls.length < 50) s.balls.push({ r: 0, k: 0, t: 0 });
        }
        s.balls.forEach((b) => {
          b.t += dt;
          while (b.t > 0.05 && b.r <= p.rows) {
            b.t -= 0.05;
            b.r++;
            if (b.r <= p.rows && Math.random() < p.p) b.k++;
          }
        });
        s.balls = s.balls.filter((b) => {
          if (b.r > p.rows) {
            s.bins[b.k]++;
            s.n++;
            s.sum += b.k;
            return false;
          }
          return true;
        });
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const n = p.rows,
          cx = W / 2,
          top = 16,
          dy = (H * 0.5) / (n + 1),
          dx = Math.min(dy * 1.4, (W - 40) / (n + 1));
        for (let i = 0; i < n; i++)
          for (let j = 0; j <= i; j++)
            dot(x, cx + (j - i / 2) * dx, top + (i + 1) * dy, 2.5, K.mut);
        s.balls.forEach((b) =>
          dot(x, cx + (b.k - (b.r - 1) / 2) * dx, top + b.r * dy, 4, K.cor),
        );
        const by = H - 22,
          bh = H * 0.36,
          mx = Math.max(1, ...s.bins);
        s.bins.forEach((v, k) => {
          const X = cx + (k - n / 2) * dx,
            h = (bh * v) / mx;
          x.fillStyle = K.acc;
          x.fillRect(X - dx * 0.4, by - h, dx * 0.8, h);
        });
        const mu = n * p.p,
          sd = Math.sqrt(n * p.p * (1 - p.p)),
          pk = binom(n, Math.round(mu), p.p);
        x.strokeStyle = K.yel;
        x.lineWidth = 2.5;
        x.beginPath();
        for (let i = 0; i <= 80; i++) {
          const k = (i / 80) * n,
            v =
              Math.exp(-((k - mu) ** 2) / (2 * sd * sd)) /
              (sd * Math.sqrt(TAU));
          const X = cx + (k - n / 2) * dx,
            Y = by - ((bh * v) / pk) * (s.n ? 1 : 0);
          i ? x.lineTo(X, Y) : x.moveTo(X, Y);
        }
        if (s.n) x.stroke();
        x.lineWidth = 1;
        txt(x, "Normal curve", W - 14, by - bh, K.mut, 11, "right");
      },
      read: (s, p) => [
        ["Balls dropped", String(s.n)],
        ["Mean bin", s.n ? f(s.sum / s.n) : "—"],
        ["Theory mean", f(p.rows * p.p)],
        ["Theory SD", f(Math.sqrt(p.rows * p.p * (1 - p.p)))],
      ],
    }),
    sample: (S) => {
      const draw1 = (t) =>
        t === 0
          ? Math.random()
          : t === 1
            ? Math.random() ** 3
            : clamp((Math.random() < 0.5 ? 0.25 : 0.75) + gauss() * 0.07, 0, 1);
      return {
        c: [
          [
            "pop",
            "Population shape",
            "sel",
            ["Uniform", "Skewed", "Two peaks"],
            1,
          ],
          ["n", "Sample size", 1, 50, 1, 5, ""],
        ],
        init(p) {
          const ps = [];
          for (let i = 0; i < 4000; i++) ps.push(draw1(p.pop));
          const mu = ps.reduce((a, b) => a + b, 0) / ps.length,
            sd = Math.sqrt(
              ps.reduce((a, b) => a + (b - mu) ** 2, 0) / ps.length,
            );
          return { ps, mu, sd, m: [], acc: 0 };
        },
        step(s, p, dt) {
          s.acc += dt * 25;
          while (s.acc >= 1 && s.m.length < 6000) {
            s.acc--;
            let t = 0;
            for (let i = 0; i < p.n; i++) t += draw1(p.pop);
            s.m.push(t / p.n);
          }
        },
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const ph = Math.min(70, H * 0.22),
            pc = hist(x, 0, s.ps, 30, 0, 1),
            pm = Math.max(...pc);
          txt(x, "Population", 14, 16, K.mut, 12);
          pc.forEach((v, i) => {
            const w = (W - 28) / 30;
            x.fillStyle = K.line;
            x.fillRect(
              14 + i * w,
              16 + ph - (ph * v) / pm + 6,
              w - 1,
              (ph * v) / pm,
            );
          });
          const cnt = hist(x, 0, s.m, 40, 0, 1),
            mx = Math.max(1, ...cnt),
            top = ph + 40,
            bb = H - 28,
            w = (W - 28) / 40;
          txt(x, `Means of samples of ${p.n}`, 14, top - 6, K.mut, 12);
          cnt.forEach((v, i) => {
            x.fillStyle = K.acc;
            x.fillRect(
              14 + i * w,
              bb - ((bb - top - 10) * v) / mx,
              w - 1,
              ((bb - top - 10) * v) / mx,
            );
          });
          const se = s.sd / Math.sqrt(p.n);
          if (s.m.length > 30) {
            x.strokeStyle = K.cor;
            x.lineWidth = 2.5;
            x.beginPath();
            const pk = 1 / (se * Math.sqrt(TAU));
            for (let i = 0; i <= 120; i++) {
              const v = i / 120,
                d =
                  Math.exp(-((v - s.mu) ** 2) / (2 * se * se)) /
                  (se * Math.sqrt(TAU));
              const X = 14 + v * (W - 28),
                Y = bb - (((bb - top - 10) * d) / pk) * (mx / Math.max(...cnt));
              i ? x.lineTo(X, Y) : x.moveTo(X, Y);
            }
            x.stroke();
            x.lineWidth = 1;
          }
          [0, 0.5, 1].forEach((v) =>
            txt(x, v, 14 + v * (W - 28), bb + 15, K.mut, 11, "center"),
          );
        },
        read(s, p) {
          const m = s.m.length
              ? s.m.reduce((a, b) => a + b, 0) / s.m.length
              : NaN,
            sd =
              s.m.length > 2
                ? Math.sqrt(
                    s.m.reduce((a, b) => a + (b - m) ** 2, 0) / s.m.length,
                  )
                : NaN;
          return [
            ["Samples", String(s.m.length)],
            ["Mean of means", f(m, 3)],
            ["Observed spread", f(sd, 3)],
            ["σ/√n", f(s.sd / Math.sqrt(p.n), 3)],
          ];
        },
      };
    },
    urn: (S) => ({
      c: [
        ["r", "Red balls", 1, 10, 1, 4, ""],
        ["b", "Blue balls", 1, 10, 1, 6, ""],
        [
          "rep",
          "Second draw",
          "sel",
          ["Without replacement", "With replacement"],
          0,
        ],
      ],
      init: () => ({ c: { RR: 0, RB: 0, BR: 0, BB: 0 }, n: 0, acc: 0 }),
      step(s, p, dt) {
        s.acc += dt * 30;
        while (s.acc >= 1 && s.n < 50000) {
          s.acc--;
          let r = p.r,
            b = p.b;
          const a = Math.random() < r / (r + b) ? "R" : "B";
          if (!p.rep) {
            a === "R" ? r-- : b--;
          }
          const c = Math.random() < r / (r + b) ? "R" : "B";
          s.c[a + c]++;
          s.n++;
        }
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const t = p.r + p.b,
          t2 = p.rep ? t : t - 1,
          P = { R: [p.r, t], B: [p.b, t] },
          Q = {
            RR: [p.rep ? p.r : p.r - 1, t2],
            RB: [p.b, t2],
            BR: [p.r, t2],
            BB: [p.rep ? p.b : p.b - 1, t2],
          };
        const x0 = 24,
          x1 = W * 0.36,
          x2 = W * 0.66,
          cy = H / 2,
          dy1 = H * 0.24,
          dy2 = H * 0.11,
          sm = W < 420,
          fs = sm ? 11 : 13;
        dot(x, x0, cy, 5, K.ink);
        ["R", "B"].forEach((a, i) => {
          const y1 = cy + (i ? dy1 : -dy1);
          line(
            x,
            [
              [x0, cy],
              [x1, y1],
            ],
            K.line,
            2,
          );
          txt(
            x,
            P[a].join("/"),
            (x0 + x1) / 2 - 6,
            (cy + y1) / 2 + (i ? 14 : -6),
            K.ink,
            fs,
            "center",
            600,
          );
          dot(x, x1, y1, 9, a === "R" ? K.cor : K.acc);
          ["R", "B"].forEach((c, j) => {
            const y2 = y1 + (j ? dy2 : -dy2),
              k = a + c,
              q = Q[k];
            line(
              x,
              [
                [x1, y1],
                [x2, y2],
              ],
              K.line,
              2,
            );
            txt(
              x,
              q.join("/"),
              (x1 + x2) / 2,
              (y1 + y2) / 2 + (j ? 14 : -6),
              K.ink,
              fs,
              "center",
              600,
            );
            dot(x, x2, y2, 7, c === "R" ? K.cor : K.acc);
            const th = ((P[a][0] / t) * q[0]) / t2;
            txt(
              x,
              `${k}: ${f(th, 3)}` +
                (sm ? "" : `   observed ${s.n ? f(s.c[k] / s.n, 3) : "—"}`),
              x2 + 14,
              y2 + 4,
              K.mut,
              fs,
            );
          });
        });
      },
      read: (s, p) => {
        const t = p.r + p.b,
          t2 = p.rep ? t : t - 1,
          rr = ((p.r / t) * (p.rep ? p.r : p.r - 1)) / t2;
        return [
          ["P(red, red)", f(rr, 3)],
          ["Observed", s.n ? f(s.c.RR / s.n, 3) : "—"],
          ["P(2nd red | 1st red)", f((p.rep ? p.r : p.r - 1) / t2, 3)],
          ["Trials", String(s.n)],
        ];
      },
    }),
    perm: (S) => ({
      c: [
        ["n", "Items available", 1, 10, 1, 5, ""],
        ["r", "Items chosen", 1, 10, 1, 3, ""],
      ],
      init: () => ({ t: 9, arr: [] }),
      step(s, p, dt) {
        s.t += dt;
        if (s.t > 0.9) {
          s.t = 0;
          const r = Math.min(p.r, p.n),
            a = [...Array(p.n).keys()].sort(() => Math.random() - 0.5);
          s.arr = a.slice(0, r);
        }
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const n = p.n,
          r = Math.min(p.r, n),
          g = Math.min(46, (W - 40) / n),
          L = "ABCDEFGHIJ",
          hue = (i) => `hsl(${i * 36} 70% 55%)`;
        for (let i = 0; i < n; i++) {
          const X = W / 2 + (i - (n - 1) / 2) * g,
            on = s.arr.includes(i);
          dot(x, X, H * 0.25, g * 0.36, on ? K.line : hue(i));
          txt(x, L[i], X, H * 0.25 + 5, on ? K.mut : "#fff", 14, "center", 700);
        }
        for (let j = 0; j < r; j++) {
          const X = W / 2 + (j - (r - 1) / 2) * g * 1.2;
          rr(x, X - g * 0.5, H * 0.5 - g * 0.5, g, g, 8);
          x.strokeStyle = K.ink;
          x.lineWidth = 2;
          x.stroke();
          x.lineWidth = 1;
          const i = s.arr[j];
          if (i != null) {
            dot(x, X, H * 0.5, g * 0.36, hue(i));
            txt(x, L[i], X, H * 0.5 + 5, "#fff", 14, "center", 700);
          }
        }
        const np = fact(n) / fact(n - r),
          nc = np / fact(r);
        txt(
          x,
          `${n}P${r} = ${sig(np, 6)}`,
          W * 0.3,
          H * 0.82,
          K.acc,
          Math.min(26, W / 16),
          "center",
          700,
        );
        txt(
          x,
          `${n}C${r} = ${sig(nc, 6)}`,
          W * 0.7,
          H * 0.82,
          K.cor,
          Math.min(26, W / 16),
          "center",
          700,
        );
      },
      read: (s, p) => {
        const n = p.n,
          r = Math.min(p.r, n),
          np = fact(n) / fact(n - r);
        return [
          ["Arrangements (order matters)", sig(np, 6)],
          ["Selections (order ignored)", sig(np / fact(r), 6)],
          [n + "!", sig(fact(n), 7)],
          ["Chosen", String(r)],
        ];
      },
    }),
    scatter: (S) => ({
      c: [
        ["rho", "Correlation strength", -1, 1, 0.05, 0.7, ""],
        ["n", "Points", 10, 200, 5, 60, ""],
      ],
      init(p) {
        const pts = [];
        for (let i = 0; i < p.n; i++) {
          const a = gauss(),
            b = gauss();
          pts.push([a, p.rho * a + Math.sqrt(1 - p.rho * p.rho) * b]);
        }
        const n = pts.length,
          mx = pts.reduce((s, q) => s + q[0], 0) / n,
          my = pts.reduce((s, q) => s + q[1], 0) / n;
        let sxy = 0,
          sxx = 0,
          syy = 0;
        pts.forEach((q) => {
          sxy += (q[0] - mx) * (q[1] - my);
          sxx += (q[0] - mx) ** 2;
          syy += (q[1] - my) ** 2;
        });
        const m = sxy / sxx;
        return { pts, m, c: my - m * mx, r: sxy / Math.sqrt(sxx * syy) };
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const b = box(x, W, H, K, [-3.5, 3.5], [-3.5, 3.5], "x", "y");
        s.pts.forEach((q) =>
          dot(
            x,
            b.X(clamp(q[0], -3.5, 3.5)),
            b.Y(clamp(q[1], -3.5, 3.5)),
            3.5,
            K.acc,
          ),
        );
        line(
          x,
          [
            [b.X(-3.5), b.Y(s.m * -3.5 + s.c)],
            [b.X(3.5), b.Y(s.m * 3.5 + s.c)],
          ],
          K.cor,
          3,
        );
      },
      read: (s) => [
        ["r", f(s.r, 3)],
        ["r²", f(s.r * s.r, 3)],
        ["Line", `y = ${f(s.m)}x ${s.c < 0 ? "−" : "+"} ${f(Math.abs(s.c))}`],
        [
          "Strength",
          Math.abs(s.r) > 0.7
            ? "strong"
            : Math.abs(s.r) > 0.4
              ? "moderate"
              : Math.abs(s.r) > 0.15
                ? "weak"
                : "none",
        ],
      ],
    }),
    hyp: (S) => {
      const pv = (n, k) => {
        const pk = binom(n, k, 0.5);
        let s = 0;
        for (let j = 0; j <= n; j++) {
          const q = binom(n, j, 0.5);
          if (q <= pk * (1 + 1e-9)) s += q;
        }
        return Math.min(1, s);
      };
      return {
        c: [
          ["n", "Flips per experiment", 10, 200, 5, 50, ""],
          ["p", "True chance of heads", 0.1, 0.9, 0.05, 0.6, ""],
        ],
        init: () => ({ t: 9, k: null, runs: 0, rej: 0 }),
        step(s, p, dt) {
          s.t += dt;
          if (s.t > 1.6) {
            s.t = 0;
            let k = 0;
            for (let i = 0; i < p.n; i++) if (Math.random() < p.p) k++;
            s.k = k;
            s.runs++;
            if (pv(p.n, k) < 0.05) s.rej++;
          }
        },
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const n = p.n,
            pm = binom(n, Math.round(n / 2), 0.5),
            b = box(
              x,
              W,
              H,
              K,
              [-0.5, n + 0.5],
              [0, pm * 1.2],
              "Heads (if the coin were fair)",
              "Probability",
            );
          let cum = 0;
          const crit = [];
          for (let j = 0; j <= n; j++) {
            cum += binom(n, j, 0.5);
            if (cum <= 0.025) crit.push(j);
          }
          const lo = crit.length ? crit[crit.length - 1] : -1;
          for (let j = 0; j <= n; j++) {
            const w = Math.max(1, (b.X(1) - b.X(0)) * 0.8),
              q = binom(n, j, 0.5),
              rej = j <= lo || j >= n - lo;
            x.fillStyle = rej ? K.cor : K.acc;
            x.globalAlpha = rej ? 0.9 : 0.55;
            x.fillRect(b.X(j) - w / 2, b.Y(q), w, b.B - b.Y(q));
            x.globalAlpha = 1;
          }
          if (s.k != null) {
            x.strokeStyle = K.yel;
            x.lineWidth = 3;
            x.beginPath();
            x.moveTo(b.X(s.k), b.T);
            x.lineTo(b.X(s.k), b.B);
            x.stroke();
            x.lineWidth = 1;
            txt(x, "observed", b.X(s.k) + 5, b.T + 12, K.ink, 12, "left", 600);
          }
          legend(
            x,
            b,
            K,
            ["Rejection region (5%)", "Fair-coin outcomes"],
            [K.cor, K.acc],
          );
        },
        read(s, p) {
          const v = s.k == null ? NaN : pv(p.n, s.k);
          return [
            ["Observed heads", s.k == null ? "—" : String(s.k)],
            ["p-value", f(v, 3)],
            [
              "Decision",
              s.k == null ? "—" : v < 0.05 ? "Reject H₀" : "Do not reject H₀",
            ],
            [
              "Rejected so far",
              s.runs ? Math.round((100 * s.rej) / s.runs) + "%" : "—",
            ],
          ];
        },
      };
    },
    avg: (S) => ({
      c: [
        ["mu", "Centre", 20, 80, 1, 50, ""],
        ["sd", "Spread", 1, 25, 1, 10, ""],
        ["n", "Data points", 5, 60, 1, 21, ""],
      ],
      init(p) {
        const d = [];
        for (let i = 0; i < p.n; i++)
          d.push(Math.round(clamp(p.mu + p.sd * gauss(), 0, 100)));
        d.sort((a, b) => a - b);
        return { d };
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const d = s.d,
          X = (v) => 24 + (v / 100) * (W - 48),
          base = H * 0.55,
          st = {};
        d.forEach((v) => {
          st[v] = (st[v] || 0) + 1;
          dot(x, X(v), base - st[v] * 9, 4, K.acc);
        });
        line(
          x,
          [
            [24, base + 4],
            [W - 24, base + 4],
          ],
          K.ink,
          1.5,
        );
        for (let v = 0; v <= 100; v += 10)
          txt(x, v, X(v), base + 18, K.mut, 11, "center");
        const q = (t) => {
            const i = (d.length - 1) * t,
              a = Math.floor(i);
            return d[a] + (d[Math.min(a + 1, d.length - 1)] - d[a]) * (i - a);
          },
          q1 = q(0.25),
          md = q(0.5),
          q3 = q(0.75),
          mean = d.reduce((a, b) => a + b, 0) / d.length,
          by = H * 0.78;
        line(
          x,
          [
            [X(d[0]), by],
            [X(q1), by],
          ],
          K.ink,
          2,
        );
        line(
          x,
          [
            [X(q3), by],
            [X(d[d.length - 1]), by],
          ],
          K.ink,
          2,
        );
        x.fillStyle = K.pp;
        x.fillRect(X(q1), by - 14, X(q3) - X(q1), 28);
        x.strokeStyle = K.ink;
        x.strokeRect(X(q1), by - 14, X(q3) - X(q1), 28);
        line(
          x,
          [
            [X(md), by - 14],
            [X(md), by + 14],
          ],
          K.cor,
          3,
        );
        line(
          x,
          [
            [X(mean), 24],
            [X(mean), base],
          ],
          K.yel,
          2,
          [5, 4],
        );
        txt(x, "mean", X(mean) + 4, 30, K.mut, 11);
        txt(x, "median", X(md) + 4, by - 18, K.cor, 11);
      },
      read(s) {
        const d = s.d,
          q = (t) => {
            const i = (d.length - 1) * t,
              a = Math.floor(i);
            return d[a] + (d[Math.min(a + 1, d.length - 1)] - d[a]) * (i - a);
          },
          mean = d.reduce((a, b) => a + b, 0) / d.length,
          sd = Math.sqrt(d.reduce((a, b) => a + (b - mean) ** 2, 0) / d.length);
        return [
          ["Mean", f(mean, 1)],
          ["Median", f(q(0.5), 1)],
          ["Range", String(d[d.length - 1] - d[0])],
          ["IQR", f(q(0.75) - q(0.25), 1)],
          ["Standard deviation", f(sd, 1)],
        ];
      },
    }),
    charts: (S) => {
      const cats = ["Football", "Netball", "Athletics", "Cricket", "Swimming"],
        w = [0.34, 0.22, 0.18, 0.14, 0.12];
      return {
        c: [
          [
            "ty",
            "Chart type",
            "sel",
            [
              "Bar chart",
              "Pie chart",
              "Line graph",
              "Pictogram",
              "Tally chart",
            ],
            0,
          ],
          ["n", "People surveyed", 20, 200, 10, 60, ""],
        ],
        init(p) {
          const c = Array(5).fill(0);
          for (let i = 0; i < p.n; i++) {
            let r = Math.random(),
              k = 0;
            while (r > w[k] && k < 4) {
              r -= w[k];
              k++;
            }
            c[k]++;
          }
          return { c };
        },
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const C = [K.acc, K.cor, K.grn, K.yel, K.mut],
            c = s.c,
            mx = Math.max(...c),
            n = c.reduce((a, b) => a + b, 0),
            sm = W < 420;
          if (p.ty === 0 || p.ty === 2) {
            const b = box(
              x,
              W,
              H,
              K,
              [-0.5, 4.5],
              [0, mx * 1.2],
              "Favourite sport",
              "People",
              cats.map((l, i) => [i, sm ? l.slice(0, 4) : l]),
            );
            if (p.ty === 0)
              c.forEach((v, i) => {
                const w2 = (b.X(1) - b.X(0)) * 0.6;
                x.fillStyle = C[i];
                x.fillRect(b.X(i) - w2 / 2, b.Y(v), w2, b.B - b.Y(v));
              });
            else {
              line(
                x,
                c.map((v, i) => [b.X(i), b.Y(v)]),
                K.acc,
                3,
              );
              c.forEach((v, i) => dot(x, b.X(i), b.Y(v), 5, K.acc));
              txt(
                x,
                "A line suggests a trend between categories, which makes no sense here.",
                b.L + 8,
                b.T + 12,
                K.cor,
                11,
              );
            }
          } else if (p.ty === 1) {
            const r = Math.min(W * 0.3, H * 0.4),
              cx = W * 0.35,
              cy = H / 2;
            let a = -PI / 2;
            c.forEach((v, i) => {
              const da = (v / n) * TAU;
              x.beginPath();
              x.moveTo(cx, cy);
              x.arc(cx, cy, r, a, a + da);
              x.closePath();
              x.fillStyle = C[i];
              x.fill();
              a += da;
            });
            cats.forEach((l, i) => {
              x.fillStyle = C[i];
              x.fillRect(W * 0.68, H * 0.25 + i * 24, 12, 12);
              txt(
                x,
                `${l} ${Math.round((c[i] / n) * 100)}%`,
                W * 0.68 + 18,
                H * 0.25 + i * 24 + 11,
                K.ink,
                12,
              );
            });
          } else if (p.ty === 3) {
            cats.forEach((l, i) => {
              const y = 30 + (i * (H - 50)) / 5;
              txt(x, l, 14, y + 6, K.ink, 12, "left", 600);
              const k = c[i] / 5;
              for (let j = 0; j < Math.ceil(k); j++) {
                const fr = Math.min(1, k - j);
                x.save();
                x.beginPath();
                x.rect(110 + j * 20 - 8, y - 8, 16 * fr, 16);
                x.clip();
                dot(x, 110 + j * 20, y - 2, 7, C[i]);
                x.restore();
              }
            });
            txt(
              x,
              "Each symbol = 5 people",
              W - 14,
              H - 10,
              K.mut,
              12,
              "right",
            );
          } else {
            cats.forEach((l, i) => {
              const y = 30 + (i * (H - 50)) / 5;
              txt(x, l, 14, y + 6, K.ink, 13, "left", 600);
              for (let j = 0; j < c[i]; j++) {
                const g = Math.floor(j / 5),
                  k = j % 5,
                  X = 120 + g * 34 + k * 6;
                if (k < 4)
                  line(
                    x,
                    [
                      [X, y - 8],
                      [X, y + 8],
                    ],
                    K.ink,
                    2,
                  );
                else
                  line(
                    x,
                    [
                      [X - 26, y + 6],
                      [X, y - 6],
                    ],
                    K.cor,
                    2,
                  );
              }
              txt(x, c[i], W - 14, y + 6, K.mut, 12, "right");
            });
          }
        },
        read(s) {
          const c = s.c,
            i = c.indexOf(Math.max(...c));
          return [
            ["Surveyed", String(c.reduce((a, b) => a + b, 0))],
            ["Mode", cats[i]],
            ["Largest group", String(c[i])],
            ["Categories", "5"],
          ];
        },
      };
    },
    sampling: (S) => ({
      c: [
        ["n", "Sample size", 5, 200, 5, 30, ""],
        [
          "m",
          "Method",
          "sel",
          ["Random sample", "Convenience sample (front rows)"],
          0,
        ],
      ],
      init(p) {
        const pop = [];
        for (let i = 0; i < 400; i++) {
          const row = Math.floor(i / 20);
          pop.push(Math.random() < (row < 5 ? 0.75 : 0.3));
        }
        return { pop, sm: [], t: 9 };
      },
      step(s, p, dt) {
        s.t += dt;
        if (s.t > 2) {
          s.t = 0;
          const idx = [...Array(400).keys()];
          s.sm = p.m
            ? idx.slice(0, p.n)
            : idx.sort(() => Math.random() - 0.5).slice(0, p.n);
        }
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const g = Math.min((W - 24) / 20, (H - 40) / 20),
          ox = (W - g * 20) / 2;
        const set = new Set(s.sm);
        s.pop.forEach((v, i) => {
          const X = ox + ((i % 20) + 0.5) * g,
            Y = 14 + (Math.floor(i / 20) + 0.5) * g;
          dot(x, X, Y, g * 0.32, v ? K.grn : K.line);
          if (set.has(i)) {
            x.strokeStyle = K.acc;
            x.lineWidth = 2;
            x.beginPath();
            x.arc(X, Y, g * 0.45, 0, TAU);
            x.stroke();
            x.lineWidth = 1;
          }
        });
        txt(x, "Front of the hall", W / 2, H - 8, K.mut, 12, "center");
      },
      read(s) {
        const tr = s.pop.filter(Boolean).length / 4,
          est = s.sm.length
            ? (s.sm.filter((i) => s.pop[i]).length / s.sm.length) * 100
            : NaN;
        return [
          ["Sample estimate", f(est, 0) + "%"],
          ["True value", f(tr, 0) + "%"],
          ["Error", f(est - tr, 0) + " points"],
          ["Sample size", String(s.sm.length)],
        ];
      },
    }),
    meas: (S) => ({
      c: [
        ["re", "Random error", 0, 0.5, 0.01, 0.1, "cm"],
        ["se", "Systematic error", -0.5, 0.5, 0.01, 0, "cm"],
        ["n", "Readings", 3, 50, 1, 10, ""],
      ],
      init(p) {
        const v = [];
        for (let i = 0; i < p.n; i++) v.push(12 + p.se + p.re * gauss());
        return { v };
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const X = (v) => 24 + ((v - 10.8) / 2.4) * (W - 48),
          y = H * 0.55;
        line(
          x,
          [
            [24, y],
            [W - 24, y],
          ],
          K.ink,
          2,
        );
        for (let v = 11; v <= 13.01; v += 0.5) {
          x.fillStyle = K.ink;
          x.fillRect(X(v), y, 1.5, 8);
          txt(x, v.toFixed(1), X(v), y + 22, K.mut, 11, "center");
        }
        line(
          x,
          [
            [X(12), 30],
            [X(12), y],
          ],
          K.grn,
          2,
        );
        txt(x, "true 12.00 cm", X(12) + 4, 40, K.grn, 12);
        const m = s.v.reduce((a, b) => a + b, 0) / s.v.length,
          sd = Math.sqrt(
            s.v.reduce((a, b) => a + (b - m) ** 2, 0) / s.v.length,
          );
        x.fillStyle = K.acc;
        x.globalAlpha = 0.15;
        x.fillRect(X(m - sd), y - 60, X(m + sd) - X(m - sd), 60);
        x.globalAlpha = 1;
        line(
          x,
          [
            [X(m), y - 70],
            [X(m), y],
          ],
          K.acc,
          2,
          [5, 4],
        );
        txt(x, "mean", X(m) + 4, y - 62, K.acc, 12);
        s.v.forEach((v, i) => dot(x, X(v), y - 10 - (i % 6) * 8, 4, K.cor));
      },
      read(s) {
        const m = s.v.reduce((a, b) => a + b, 0) / s.v.length,
          sd = Math.sqrt(
            s.v.reduce((a, b) => a + (b - m) ** 2, 0) / s.v.length,
          ),
          acc = Math.abs(m - 12) < 0.05,
          pre = sd < 0.05;
        return [
          ["Mean", f(m, 2) + " cm"],
          ["Uncertainty (±SD)", f(sd, 2) + " cm"],
          ["% uncertainty", f((sd / m) * 100, 1) + "%"],
          [
            "Verdict",
            (acc ? "accurate" : "not accurate") +
              ", " +
              (pre ? "precise" : "not precise"),
          ],
        ];
      },
    }),
    qc: (S) => ({
      c: [
        ["sd", "Process variation", 0.2, 2, 0.1, 0.6, "mm"],
        ["sh", "Mean drift", 0, 3, 0.1, 0, "mm"],
      ],
      init: () => ({ v: [], t: 0, n: 0 }),
      step(s, p, dt) {
        s.t += dt;
        while (s.t > 0.25) {
          s.t -= 0.25;
          s.n++;
          s.v.push(50 + p.sh * Math.min(1, s.n / 40) + p.sd * gauss());
          if (s.v.length > 60) s.v.shift();
        }
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const b = box(
          x,
          W,
          H,
          K,
          [0, 60],
          [45, 55],
          "Sample number",
          "Part length (mm)",
        );
        [
          [53, "UCL"],
          [47, "LCL"],
          [50, "target"],
        ].forEach(([v, l]) => {
          line(
            x,
            [
              [b.L, b.Y(v)],
              [b.R, b.Y(v)],
            ],
            v === 50 ? K.grn : K.cor,
            1.5,
            [5, 4],
          );
          txt(x, l, b.R - 4, b.Y(v) - 5, K.mut, 11, "right");
        });
        line(
          x,
          s.v.map((v, i) => [b.X(i), b.Y(clamp(v, 45, 55))]),
          K.acc,
          1.5,
        );
        s.v.forEach((v, i) =>
          dot(
            x,
            b.X(i),
            b.Y(clamp(v, 45, 55)),
            Math.abs(v - 50) > 3 ? 6 : 3.5,
            Math.abs(v - 50) > 3 ? K.cor : K.acc,
          ),
        );
      },
      read(s) {
        const out = s.v.filter((v) => Math.abs(v - 50) > 3).length,
          last = s.v.slice(-20),
          m = last.length ? last.reduce((a, b) => a + b, 0) / last.length : NaN;
        return [
          ["Out of control", String(out)],
          ["Latest", f(s.v[s.v.length - 1], 2) + " mm"],
          ["Mean (last 20)", f(m, 2) + " mm"],
          ["Status", out ? "investigate" : "in control"],
        ];
      },
    }),
  };
  OB.E.prob = mode(PROB);

  /* ---------- num: number sense ---------- */
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const NUM = {
    place: (S) => ({
      c: [["n", "Number", 0, 99999, 1, 4725, ""]],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const d = String(Math.round(p.n))
            .padStart(5, "0")
            .split("")
            .map(Number),
          L = ["Ten thousands", "Thousands", "Hundreds", "Tens", "Ones"],
          cw = (W - 24) / 5,
          C = [K.cor, K.yel, K.grn, K.acc, K.ink];
        d.forEach((v, i) => {
          const X = 12 + i * cw;
          rr(x, X + 3, 12, cw - 6, H - 24, 10);
          x.strokeStyle = K.line;
          x.stroke();
          wrap(
            x,
            L[i],
            X + cw / 2,
            32,
            cw - 10,
            14,
            K.mut,
            W < 420 ? 10 : 12,
            "center",
          );
          txt(
            x,
            v,
            X + cw / 2,
            H * 0.38,
            C[i],
            Math.min(48, cw * 0.6),
            "center",
            700,
          );
          for (let k = 0; k < v; k++)
            dot(
              x,
              X + cw / 2 + ((k % 3) - 1) * Math.min(14, cw / 4),
              H * 0.5 + Math.floor(k / 3) * 16,
              5,
              C[i],
            );
        });
      },
      read: (s, p) => {
        const d = String(Math.round(p.n)).split("").map(Number),
          n = d.length;
        return [
          [
            "Expanded form",
            d
              .map((v, i) => v * 10 ** (n - 1 - i))
              .filter((v) => v)
              .join(" + ") || "0",
          ],
          ["Value of first digit", String(d[0] * 10 ** (n - 1))],
          ["Digits", String(n)],
          ["Rounded to 100", String(Math.round(p.n / 100) * 100)],
        ];
      },
    }),
    frac: (S) => ({
      c: [
        ["a", "Numerator", 0, 24, 1, 3, ""],
        ["b", "Denominator", 1, 12, 1, 8, ""],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const a = p.a,
          b = p.b,
          r = Math.min(H * 0.3, W * 0.18),
          cx = r + 24,
          cy = H * 0.38;
        for (let w = 0; w < Math.max(1, Math.ceil(a / b)); w++) {
          const X = cx + w * (r * 2.2);
          if (X + r > W * 0.5 && w > 0) break;
          for (let i = 0; i < b; i++) {
            const on = w * b + i < a;
            x.beginPath();
            x.moveTo(X, cy);
            x.arc(
              X,
              cy,
              r,
              -PI / 2 + (i / b) * TAU,
              -PI / 2 + ((i + 1) / b) * TAU,
            );
            x.closePath();
            x.fillStyle = on ? K.acc : K.pp;
            x.fill();
            x.strokeStyle = K.ink;
            x.stroke();
          }
        }
        const bx = W * 0.55,
          bw = W * 0.4,
          by = H * 0.2;
        for (let i = 0; i < b; i++) {
          x.fillStyle = i < Math.min(a, b) ? K.cor : K.pp;
          x.fillRect(bx + (i * bw) / b, by, bw / b, 40);
          x.strokeStyle = K.ink;
          x.strokeRect(bx + (i * bw) / b, by, bw / b, 40);
        }
        const ly = H * 0.82,
          X = (v) => 24 + (v / 2) * (W - 48);
        line(
          x,
          [
            [24, ly],
            [W - 24, ly],
          ],
          K.ink,
          2,
        );
        for (let k = 0; k <= 2 * b; k++) {
          x.fillStyle = K.ink;
          x.fillRect(X(k / b), ly - (k % b ? 4 : 9), 1.5, k % b ? 8 : 18);
        }
        [0, 1, 2].forEach((v) => txt(x, v, X(v), ly + 24, K.mut, 12, "center"));
        dot(x, X(Math.min(2, a / b)), ly, 8, K.cor);
      },
      read: (s, p) => {
        const g = gcd(p.a, p.b) || 1,
          w = Math.floor(p.a / p.b),
          rm = p.a % p.b;
        return [
          ["Simplest form", `${p.a / g}/${p.b / g}`],
          ["Decimal", sig(p.a / p.b, 4)],
          ["Percentage", f((p.a / p.b) * 100, 1) + "%"],
          [
            "Mixed number",
            w && rm ? `${w} ${rm}/${p.b}` : w ? String(w) : `${p.a}/${p.b}`,
          ],
        ];
      },
    }),
    ratio: (S) => ({
      c: [
        ["a", "Part A", 1, 10, 1, 2, ""],
        ["b", "Part B", 1, 10, 1, 3, ""],
        ["tot", "Amount to share", 10, 500, 10, 100, ""],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const n = p.a + p.b,
          w = (W - 40) / n,
          u = p.tot / n;
        for (let i = 0; i < n; i++) {
          const A = i < p.a;
          x.fillStyle = A ? K.acc : K.cor;
          x.fillRect(20 + i * w, H * 0.35, w - 3, H * 0.2);
          txt(
            x,
            sig(u, 4),
            20 + i * w + w / 2,
            H * 0.35 + H * 0.1 + 5,
            "#fff",
            Math.min(15, w / 3.2),
            "center",
            600,
          );
        }
        txt(x, `A: ${sig(u * p.a, 4)}`, 20, H * 0.3, K.acc, 16, "left", 700);
        txt(
          x,
          `B: ${sig(u * p.b, 4)}`,
          W - 20,
          H * 0.3,
          K.cor,
          16,
          "right",
          700,
        );
        txt(
          x,
          `Total ${p.tot} shared in the ratio ${p.a} : ${p.b}`,
          W / 2,
          H * 0.75,
          K.ink,
          15,
          "center",
          600,
        );
      },
      read: (s, p) => {
        const g = gcd(p.a, p.b);
        return [
          ["Simplest ratio", `${p.a / g} : ${p.b / g}`],
          ["One part", sig(p.tot / (p.a + p.b), 4)],
          ["Share A", sig((p.tot * p.a) / (p.a + p.b), 4)],
          ["Share B", sig((p.tot * p.b) / (p.a + p.b), 4)],
        ];
      },
    }),
    idx: (S) => ({
      c: [
        ["a", "Base a", 2, 9, 1, 2, ""],
        ["m", "Power m", -3, 5, 1, 3, ""],
        ["n", "Power n", -3, 5, 1, 2, ""],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const a = p.a,
          m = p.m,
          n = p.n,
          sz = Math.min(24, W / 26),
          L = [
            [`${a}^${m} × ${a}^${n} = ${a}^${m + n}`, sig(a ** (m + n), 5)],
            [`${a}^${m} ÷ ${a}^${n} = ${a}^${m - n}`, sig(a ** (m - n), 5)],
            [`(${a}^${m})^${n} = ${a}^${m * n}`, sig(a ** (m * n), 5)],
            [`${a}^0 = 1,   ${a}^-1 = 1/${a}`, sig(1 / a, 4)],
            [`√${a} = ${a}^½`, sig(Math.sqrt(a), 5)],
          ];
        L.forEach(([e, v], i) => {
          const y = H * 0.16 + i * H * 0.17;
          txt(
            x,
            e.replace(/\^(-?\d+|½)/g, (_, k) =>
              String(k).replace(/./g, (c) => SUP[c] ?? c),
            ),
            24,
            y,
            [K.acc, K.cor, K.grn, K.ink, K.yel][i],
            sz,
            "left",
            700,
          );
          txt(x, "= " + v, W - 24, y, K.mut, sz * 0.8, "right", 600);
        });
      },
      read: (s, p) => [
        ["aᵐ × aⁿ", sig(p.a ** (p.m + p.n), 5)],
        ["aᵐ ÷ aⁿ", sig(p.a ** (p.m - p.n), 5)],
        ["(aᵐ)ⁿ", sig(p.a ** (p.m * p.n), 5)],
        ["√a", sig(Math.sqrt(p.a), 5)],
      ],
    }),
    std: (S) => {
      const R = [
        ["Atom", 1e-10],
        ["Virus", 1e-7],
        ["Human cell", 1e-5],
        ["Grain of sand", 1e-3],
        ["Person", 1.7],
        ["Mt Everest", 8.8e3],
        ["Earth (diameter)", 1.27e7],
        ["Sun (diameter)", 1.39e9],
        ["Earth to Sun", 1.5e11],
      ];
      return {
        c: [
          ["m", "Number part", 1, 9.9, 0.1, 3.2, ""],
          ["e", "Power of ten", -10, 12, 1, 5, ""],
        ],
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const v = p.m * 10 ** p.e,
            X = (l) => 24 + ((l + 11) / 24) * (W - 48),
            y = H * 0.6;
          line(
            x,
            [
              [24, y],
              [W - 24, y],
            ],
            K.ink,
            2,
          );
          for (let l = -10; l <= 12; l += 2) {
            x.fillStyle = K.ink;
            x.fillRect(X(l), y - 4, 1.5, 8);
            txt(
              x,
              "10" + String(l).replace(/./g, (c) => SUP[c] ?? c),
              X(l),
              y + 20,
              K.mut,
              11,
              "center",
            );
          }
          R.forEach(([n, r], i) => {
            const X0 = X(Math.log10(r));
            dot(x, X0, y, 4, K.grn);
            if (W > 460 || i % 2 === 0)
              txt(x, n, X0, y - 14 - (i % 2) * 16, K.mut, 11, "center");
          });
          arrow(x, X(Math.log10(v)), y - 70, X(Math.log10(v)), y - 8, K.cor, 3);
          txt(
            x,
            `${p.m.toFixed(1)} × 10${String(p.e).replace(/./g, (c) => SUP[c] ?? c)}`,
            W / 2,
            H * 0.2,
            K.acc,
            Math.min(36, W / 14),
            "center",
            700,
          );
        },
        read: (s, p) => {
          const v = p.m * 10 ** p.e;
          let nr = R[0];
          R.forEach((r) => {
            if (
              Math.abs(Math.log10(r[1] / v)) < Math.abs(Math.log10(nr[1] / v))
            )
              nr = r;
          });
          return [
            [
              "Ordinary number",
              Math.abs(p.e) <= 9
                ? v.toLocaleString("en", { maximumFractionDigits: 12 })
                : "too long to write",
            ],
            ["Standard form", `${p.m.toFixed(1)} × 10^${p.e}`],
            ["Order of magnitude", "10^" + Math.floor(Math.log10(v))],
            ["As metres, close to", nr[0]],
          ];
        },
      };
    },
    sigfig: (S) => ({
      c: [
        ["x", "Value (slide on a log scale)", -3, 4, 0.01, 1.3, ""],
        ["n", "Significant figures", 1, 6, 1, 3, ""],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const v = 10 ** p.x,
          r = Number(v.toPrecision(p.n));
        txt(x, "Measured value", 24, H * 0.2, K.mut, 13);
        txt(
          x,
          String(+v.toPrecision(9)),
          24,
          H * 0.36,
          K.ink,
          Math.min(34, W / 14),
          "left",
          700,
        );
        txt(x, `Rounded to ${p.n} s.f.`, 24, H * 0.56, K.mut, 13);
        txt(
          x,
          v.toPrecision(p.n).includes("e") ? sig(r, p.n) : r.toPrecision(p.n),
          24,
          H * 0.72,
          K.acc,
          Math.min(42, W / 11),
          "left",
          700,
        );
      },
      read: (s, p) => {
        const v = 10 ** p.x;
        return [
          ["Rounded", v.toPrecision(p.n)],
          ["Standard form", sig(v, p.n)],
          ["Rule", "first non-zero digit counts first"],
          [
            "Error from rounding",
            sig(Math.abs(Number(v.toPrecision(p.n)) - v), 2),
          ],
        ];
      },
    }),
    balance: (S) => ({
      c: [
        ["a", "Coefficient a", 1, 6, 1, 2, ""],
        ["b", "Constant b", 0, 12, 1, 3, ""],
        ["c", "Right-hand side c", 0, 40, 1, 11, ""],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const sol = (p.c - p.b) / p.a,
          cx = W / 2,
          by = H * 0.42;
        poly(
          x,
          [
            [cx, by],
            [cx - 20, H * 0.85],
            [cx + 20, H * 0.85],
          ],
          K.mut,
        );
        line(
          x,
          [
            [cx - W * 0.4, by],
            [cx + W * 0.4, by],
          ],
          K.ink,
          4,
        );
        const pan = (X, items) => {
          line(
            x,
            [
              [X, by],
              [X, by + 30],
            ],
            K.mut,
            1.5,
          );
          line(
            x,
            [
              [X - W * 0.16, by + 30],
              [X + W * 0.16, by + 30],
            ],
            K.ink,
            3,
          );
          let i = 0;
          items.forEach(([n, c, l]) => {
            for (let k = 0; k < n; k++, i++) {
              const cx2 = X - W * 0.14 + (i % 8) * Math.min(18, W * 0.035),
                cy = by + 18 - Math.floor(i / 8) * 16;
              x.fillStyle = c;
              x.fillRect(cx2, cy - 12, 14, 14);
              if (l) txt(x, l, cx2 + 7, cy - 1, "#fff", 10, "center", 700);
            }
          });
        };
        pan(cx - W * 0.26, [
          [p.a, K.acc, "x"],
          [p.b, K.yel],
        ]);
        pan(cx + W * 0.26, [[Math.min(p.c, 40), K.cor]]);
        txt(x, `${p.a}x + ${p.b} = ${p.c}`, cx, 26, K.ink, 20, "center", 700);
        txt(
          x,
          `x = (${p.c} − ${p.b}) ÷ ${p.a} = ${sig(sol, 4)}`,
          cx,
          H - 14,
          K.acc,
          16,
          "center",
          600,
        );
      },
      read: (s, p) => {
        const v = (p.c - p.b) / p.a;
        return [
          ["Step 1", `subtract ${p.b}: ${p.a}x = ${p.c - p.b}`],
          ["Step 2", `divide by ${p.a}`],
          ["x", sig(v, 4)],
          ["Check", `${p.a}×${sig(v, 4)} + ${p.b} = ${sig(p.a * v + p.b, 4)}`],
        ];
      },
    }),
    ineq: (S) => ({
      c: [
        ["a", "Coefficient a", -5, 5, 1, 2, ""],
        ["b", "Constant b", -10, 10, 1, 3, ""],
        ["c", "Right-hand side c", -10, 10, 1, 9, ""],
        ["sg", "Sign", "sel", ["<", "≤", ">", "≥"], 0],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const a = p.a || 1,
          v = (p.c - p.b) / a,
          S0 = ["<", "≤", ">", "≥"],
          flip = a < 0,
          sg = flip ? [2, 3, 0, 1][p.sg] : p.sg,
          X = (t) => 24 + ((t + 12) / 24) * (W - 48),
          y = H * 0.55;
        line(
          x,
          [
            [24, y],
            [W - 24, y],
          ],
          K.ink,
          2,
        );
        for (let t = -12; t <= 12; t++) {
          x.fillStyle = K.ink;
          x.fillRect(X(t), y - (t % 5 ? 4 : 8), 1.5, t % 5 ? 8 : 16);
          if (t % 2 === 0) txt(x, t, X(t), y + 24, K.mut, 11, "center");
        }
        const vc = clamp(v, -12, 12),
          right = sg >= 2;
        x.fillStyle = K.acc;
        x.globalAlpha = 0.25;
        x.fillRect(
          right ? X(vc) : 24,
          y - 10,
          right ? W - 24 - X(vc) : X(vc) - 24,
          20,
        );
        x.globalAlpha = 1;
        arrow(x, X(vc), y, right ? W - 24 : 24, y, K.acc, 4);
        x.beginPath();
        x.arc(X(vc), y, 9, 0, TAU);
        x.fillStyle = sg % 2 ? K.acc : K.bg;
        x.fill();
        x.strokeStyle = K.acc;
        x.lineWidth = 3;
        x.stroke();
        x.lineWidth = 1;
        txt(
          x,
          `${a}x ${p.b < 0 ? "−" : "+"} ${Math.abs(p.b)} ${S0[p.sg]} ${p.c}`,
          W / 2,
          30,
          K.ink,
          20,
          "center",
          700,
        );
        txt(x, `x ${S0[sg]} ${sig(v, 3)}`, W / 2, 62, K.acc, 20, "center", 700);
      },
      read: (s, p) => {
        const a = p.a || 1,
          S0 = ["<", "≤", ">", "≥"],
          sg = a < 0 ? [2, 3, 0, 1][p.sg] : p.sg;
        return [
          ["Solution", `x ${S0[sg]} ${sig((p.c - p.b) / a, 3)}`],
          ["Sign flipped?", a < 0 ? "yes (divided by a negative)" : "no"],
          ["Circle", sg % 2 ? "filled (included)" : "open (not included)"],
          [
            "Test x = 0",
            (() => {
              const l = a * 0 + p.b;
              return [l < p.c, l <= p.c, l > p.c, l >= p.c][p.sg]
                ? "satisfies"
                : "does not satisfy";
            })(),
          ],
        ];
      },
    }),
    venn: (S) => ({
      c: [
        ["A", "Only in A", 0, 30, 1, 12, ""],
        ["B", "Only in B", 0, 30, 1, 9, ""],
        ["AB", "In both", 0, 20, 1, 5, ""],
        ["N", "In neither", 0, 20, 1, 4, ""],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const r = Math.min(W * 0.22, H * 0.33),
          cy = H * 0.52,
          c1 = W / 2 - r * 0.55,
          c2 = W / 2 + r * 0.55;
        x.strokeStyle = K.ink;
        x.lineWidth = 2;
        x.strokeRect(14, 14, W - 28, H - 28);
        [
          [c1, K.acc],
          [c2, K.cor],
        ].forEach(([cx, c]) => {
          x.beginPath();
          x.arc(cx, cy, r, 0, TAU);
          x.fillStyle = c;
          x.globalAlpha = 0.25;
          x.fill();
          x.globalAlpha = 1;
          x.strokeStyle = c;
          x.stroke();
        });
        x.lineWidth = 1;
        txt(x, p.A, c1 - r * 0.5, cy + 8, K.ink, 22, "center", 700);
        txt(x, p.B, c2 + r * 0.5, cy + 8, K.ink, 22, "center", 700);
        txt(x, p.AB, W / 2, cy + 8, K.ink, 22, "center", 700);
        txt(x, p.N, W - 30, H - 26, K.ink, 18, "right", 700);
        txt(x, "A", c1 - r * 0.7, cy - r * 0.75, K.acc, 18, "center", 700);
        txt(x, "B", c2 + r * 0.7, cy - r * 0.75, K.cor, 18, "center", 700);
        txt(x, "ξ", 26, 36, K.mut, 16);
      },
      read: (s, p) => {
        const T = p.A + p.B + p.AB + p.N;
        return [
          ["n(A)", String(p.A + p.AB)],
          ["n(B)", String(p.B + p.AB)],
          ["n(A ∪ B)", String(p.A + p.B + p.AB)],
          ["P(A | B)", p.B + p.AB ? f(p.AB / (p.B + p.AB), 3) : "—"],
          ["n(ξ)", String(T)],
        ];
      },
    }),
    sieve: (S) => ({
      c: [["N", "Numbers up to", 20, 200, 10, 100, ""]],
      init: (p) => ({
        x: new Uint8Array(p.N + 1),
        p: 2,
        k: 4,
        t: 0,
        done: false,
      }),
      step(s, p, dt) {
        s.t += dt;
        while (s.t > 0.025 && !s.done) {
          s.t -= 0.025;
          if (s.k <= p.N) {
            s.x[s.k] = 1;
            s.k += s.p;
          } else {
            let q = s.p + 1;
            while (q <= p.N && s.x[q]) q++;
            if (q * q > p.N) {
              s.done = true;
            } else {
              s.p = q;
              s.k = q * q;
            }
          }
        }
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const cols = p.N > 100 ? 20 : 10,
          rows = Math.ceil(p.N / cols),
          cw = (W - 20) / cols,
          ch = (H - 20) / rows,
          fs = Math.min(14, cw * 0.4, ch * 0.55);
        for (let n = 1; n <= p.N; n++) {
          const i = n - 1,
            X = 10 + (i % cols) * cw,
            Y = 10 + Math.floor(i / cols) * ch,
            pr = n > 1 && !s.x[n] && (s.done || n < s.p * s.p || n <= s.p);
          x.fillStyle = n === s.p ? K.yel : pr ? K.acc : s.x[n] ? K.pp : K.bg;
          x.fillRect(X + 1, Y + 1, cw - 2, ch - 2);
          txt(
            x,
            n,
            X + cw / 2,
            Y + ch / 2 + fs * 0.35,
            n === s.p ? "#111" : pr ? "#fff" : s.x[n] ? K.line : K.ink,
            fs,
            "center",
            600,
          );
        }
      },
      read(s, p) {
        let c = 0;
        for (let n = 2; n <= p.N; n++) if (!s.x[n]) c++;
        return [
          ["Current prime", String(s.p)],
          ["Primes found", s.done ? String(c) : "sieving…"],
          ["Stop at √N", f(Math.sqrt(p.N), 1)],
          ["Status", s.done ? "done" : "crossing out multiples"],
        ];
      },
    }),
    modgrid: (S) => ({
      c: [
        ["n", "Modulus n", 2, 12, 1, 5, ""],
        [
          "op",
          "Operation",
          "sel",
          ["Addition mod n", "Multiplication mod n"],
          1,
        ],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const n = p.n,
          st = p.op ? 1 : 0,
          m = n - st,
          c = Math.min((W - 30) / (m + 1), (H - 20) / (m + 1)),
          ox = (W - c * (m + 1)) / 2,
          fs = Math.min(15, c * 0.45);
        for (let i = 0; i < m; i++) {
          txt(
            x,
            i + st,
            ox + c * (i + 1.5),
            10 + c * 0.6,
            K.mut,
            fs,
            "center",
            700,
          );
          txt(
            x,
            i + st,
            ox + c * 0.5,
            10 + c * (i + 1.6),
            K.mut,
            fs,
            "center",
            700,
          );
        }
        txt(
          x,
          p.op ? "×" : "+",
          ox + c * 0.5,
          10 + c * 0.6,
          K.ink,
          fs,
          "center",
          700,
        );
        for (let i = 0; i < m; i++)
          for (let j = 0; j < m; j++) {
            const a = i + st,
              b = j + st,
              v = p.op ? (a * b) % n : (a + b) % n;
            x.fillStyle = `hsl(${(v / n) * 300} 70% ${v === st ? 45 : 62}%)`;
            x.fillRect(
              ox + c * (j + 1) + 1,
              10 + c * (i + 1) - c * 0.1 + 1,
              c - 2,
              c - 2,
            );
            txt(
              x,
              v,
              ox + c * (j + 1.5),
              10 + c * (i + 1.5),
              "#111",
              fs,
              "center",
              600,
            );
          }
      },
      read(s, p) {
        const n = p.n,
          pr =
            n > 1 &&
            [...Array(n).keys()].slice(2).every((d) => d * d > n || n % d);
        return [
          ["Identity", p.op ? "1" : "0"],
          [
            "Every element has an inverse",
            p.op ? (pr ? "yes" : "no (n not prime)") : "yes",
          ],
          ["Group?", p.op ? (pr ? "yes (non-zero elements)" : "no") : "yes"],
          ["ℤ/" + n + " is a field?", pr ? "yes, n is prime" : "no"],
        ];
      },
    }),
  };
  OB.E.num = mode(NUM);

  /* ---------- logic: gates, number bases, graphs, algorithms, PLC ---------- */
  const GATES = {
    AND: (a, b) => a & b,
    OR: (a, b) => a | b,
    NOT: (a) => 1 - a,
    NAND: (a, b) => 1 - (a & b),
    NOR: (a, b) => 1 - (a | b),
    XOR: (a, b) => a ^ b,
  };
  function gateShape(x, g, cx, cy, w, K, on) {
    const h = w * 0.8,
      l = cx - w / 2;
    x.lineWidth = 3;
    x.strokeStyle = K.ink;
    x.fillStyle = on ? K.yel : K.pp;
    x.beginPath();
    if (g === "NOT") {
      x.moveTo(l, cy - h / 2);
      x.lineTo(l + w * 0.8, cy);
      x.lineTo(l, cy + h / 2);
      x.closePath();
    } else if (g === "AND" || g === "NAND") {
      x.moveTo(l, cy - h / 2);
      x.lineTo(l + w * 0.45, cy - h / 2);
      x.arc(l + w * 0.45, cy, h / 2, -PI / 2, PI / 2);
      x.lineTo(l, cy + h / 2);
      x.closePath();
    } else {
      x.moveTo(l, cy - h / 2);
      x.quadraticCurveTo(l + w * 0.5, cy - h / 2, l + w * 0.9, cy);
      x.quadraticCurveTo(l + w * 0.5, cy + h / 2, l, cy + h / 2);
      x.quadraticCurveTo(l + w * 0.25, cy, l, cy - h / 2);
    }
    x.fill();
    x.stroke();
    if (g === "XOR") {
      x.beginPath();
      x.moveTo(l - 8, cy - h / 2);
      x.quadraticCurveTo(l + w * 0.25 - 8, cy, l - 8, cy + h / 2);
      x.stroke();
    }
    if (g[0] === "N") {
      x.beginPath();
      x.arc(l + w * 0.95, cy, 6, 0, TAU);
      x.fillStyle = K.bg;
      x.fill();
      x.stroke();
    }
    x.lineWidth = 1;
  }
  const LOGIC = {
    gate: (S) => ({
      c: [
        ["g", "Gate", "sel", Object.keys(GATES), 0],
        ["A", "Input A", "sel", ["0", "1"], 1],
        ["B", "Input B", "sel", ["0", "1"], 0],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const g = Object.keys(GATES)[p.g],
          o = GATES[g](p.A, p.B),
          gw = Math.min(120, W * 0.22),
          cx = W * 0.3,
          cy = H * 0.45,
          one = g === "NOT";
        const wire = (y, v, lab) => {
          line(
            x,
            [
              [30, y],
              [cx - gw / 2, y],
            ],
            v ? K.grn : K.mut,
            4,
          );
          dot(x, 30, y, 12, v ? K.grn : K.pp);
          txt(x, v, 30, y + 5, v ? "#fff" : K.ink, 13, "center", 700);
          txt(x, lab, 30, y - 18, K.mut, 12, "center");
        };
        if (one) wire(cy, p.A, "A");
        else {
          wire(cy - gw * 0.22, p.A, "A");
          wire(cy + gw * 0.22, p.B, "B");
        }
        gateShape(x, g, cx, cy, gw, K, o);
        line(
          x,
          [
            [cx + gw / 2 + 6, cy],
            [cx + gw, cy],
          ],
          o ? K.grn : K.mut,
          4,
        );
        dot(x, cx + gw + 16, cy, 16, o ? K.yel : K.pp);
        txt(x, o, cx + gw + 16, cy + 5, "#111", 14, "center", 700);
        txt(x, g, cx, cy + gw * 0.7, K.ink, 16, "center", 700);
        const tx = W * 0.62,
          rows = one
            ? [[0], [1]]
            : [
                [0, 0],
                [0, 1],
                [1, 0],
                [1, 1],
              ],
          rh = Math.min(30, (H - 60) / 5);
        txt(x, one ? "A   Out" : "A   B   Out", tx, 40, K.mut, 14, "left", 600);
        rows.forEach((r, i) => {
          const y = 40 + rh * (i + 1),
            cur = one ? r[0] === p.A : r[0] === p.A && r[1] === p.B;
          if (cur) {
            x.fillStyle = K.yel;
            x.globalAlpha = 0.35;
            x.fillRect(tx - 8, y - rh * 0.7, one ? 90 : 120, rh);
            x.globalAlpha = 1;
          }
          txt(
            x,
            [...r, GATES[g](r[0], r[1] || 0)].join("    "),
            tx,
            y,
            K.ink,
            15,
            "left",
            600,
          );
        });
      },
      read: (s, p) => {
        const g = Object.keys(GATES)[p.g];
        return [
          ["Output", String(GATES[g](p.A, p.B))],
          ["Gate", g],
          [
            "Boolean",
            {
              AND: "A · B",
              OR: "A + B",
              NOT: "Ā",
              NAND: "¬(A · B)",
              NOR: "¬(A + B)",
              XOR: "A ⊕ B",
            }[g],
          ],
          ["Inputs", g === "NOT" ? `A=${p.A}` : `A=${p.A}, B=${p.B}`],
        ];
      },
    }),
    bits: (S) => {
      const B = [2, 8, 10, 16];
      return {
        c: [
          ["v", "Value", 0, 255, 1, 173, ""],
          [
            "b",
            "Base",
            "sel",
            [
              "Binary (base 2)",
              "Octal (base 8)",
              "Decimal (base 10)",
              "Hexadecimal (base 16)",
            ],
            0,
          ],
        ],
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const b = B[p.b],
            str = Math.round(p.v).toString(b).toUpperCase(),
            n = Math.max(str.length, b === 2 ? 8 : 3),
            d = str.padStart(n, "0"),
            cw = Math.min(70, (W - 40) / n);
          for (let i = 0; i < n; i++) {
            const X = W / 2 + (i - n / 2) * cw,
              on = d[i] !== "0";
            rr(x, X + 3, H * 0.3, cw - 6, cw * 1.1, 10);
            x.fillStyle = on ? K.acc : K.pp;
            x.fill();
            x.strokeStyle = K.line;
            x.stroke();
            txt(
              x,
              d[i],
              X + cw / 2,
              H * 0.3 + cw * 0.75,
              on ? "#fff" : K.mut,
              cw * 0.55,
              "center",
              700,
            );
            txt(
              x,
              String(b ** (n - 1 - i)),
              X + cw / 2,
              H * 0.3 - 10,
              K.mut,
              Math.min(12, cw * 0.28),
              "center",
            );
          }
          txt(
            x,
            `${Math.round(p.v)} in base ${b}`,
            W / 2,
            H * 0.3 + cw * 1.1 + 40,
            K.ink,
            18,
            "center",
            700,
          );
        },
        read: (s, p) => {
          const v = Math.round(p.v);
          return [
            ["Binary", v.toString(2)],
            ["Octal", v.toString(8)],
            ["Decimal", String(v)],
            ["Hexadecimal", v.toString(16).toUpperCase()],
          ];
        },
      };
    },
    graph: (S) => ({
      c: [
        ["n", "Vertices", 3, 10, 1, 6, ""],
        ["pe", "Chance of each edge", 0.1, 0.9, 0.05, 0.4, ""],
      ],
      init(p) {
        const e = [];
        for (let i = 0; i < p.n; i++)
          for (let j = i + 1; j < p.n; j++)
            if (Math.random() < p.pe) e.push([i, j]);
        return { e };
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const r = Math.min(W, H) * 0.36,
          P = [...Array(p.n)].map((_, i) => [
            W / 2 + r * Math.cos((i / p.n) * TAU - PI / 2),
            H / 2 + r * Math.sin((i / p.n) * TAU - PI / 2),
          ]),
          deg = Array(p.n).fill(0);
        s.e.forEach(([a, b]) => {
          deg[a]++;
          deg[b]++;
          line(x, [P[a], P[b]], K.ink, 2);
        });
        P.forEach((q, i) => {
          dot(x, q[0], q[1], 15, deg[i] % 2 ? K.cor : K.acc);
          txt(x, deg[i], q[0], q[1] + 5, "#fff", 13, "center", 700);
        });
        txt(
          x,
          "Number in each vertex = its degree. Coral = odd degree.",
          14,
          H - 10,
          K.mut,
          12,
        );
      },
      read(s, p) {
        const deg = Array(p.n).fill(0);
        s.e.forEach(([a, b]) => {
          deg[a]++;
          deg[b]++;
        });
        const odd = deg.filter((d) => d % 2).length,
          seen = new Set([0]),
          st = [0];
        while (st.length) {
          const v = st.pop();
          s.e.forEach(([a, b]) => {
            const o = a === v ? b : b === v ? a : -1;
            if (o >= 0 && !seen.has(o)) {
              seen.add(o);
              st.push(o);
            }
          });
        }
        const con = seen.size === p.n;
        return [
          ["Edges", String(s.e.length)],
          [
            "Sum of degrees",
            String(deg.reduce((a, b) => a + b, 0)) + " (= 2 × edges)",
          ],
          ["Odd vertices", String(odd)],
          [
            "Euler trail",
            !con
              ? "no (not connected)"
              : odd === 0
                ? "yes, a circuit"
                : odd === 2
                  ? "yes, a path"
                  : "no",
          ],
        ];
      },
    }),
    sort: (S) => {
      function* bub(a) {
        for (let i = 0; i < a.length; i++)
          for (let j = 0; j < a.length - 1 - i; j++) {
            yield [j, j + 1, 0];
            if (a[j] > a[j + 1]) {
              [a[j], a[j + 1]] = [a[j + 1], a[j]];
              yield [j, j + 1, 1];
            }
          }
      }
      function* ins(a) {
        for (let i = 1; i < a.length; i++) {
          let j = i;
          while (j > 0) {
            yield [j - 1, j, 0];
            if (a[j - 1] > a[j]) {
              [a[j - 1], a[j]] = [a[j], a[j - 1]];
              yield [j - 1, j, 1];
              j--;
            } else break;
          }
        }
      }
      function* sel(a) {
        for (let i = 0; i < a.length; i++) {
          let m = i;
          for (let j = i + 1; j < a.length; j++) {
            yield [m, j, 0];
            if (a[j] < a[m]) m = j;
          }
          if (m !== i) {
            [a[i], a[m]] = [a[m], a[i]];
            yield [i, m, 1];
          }
        }
      }
      return {
        c: [
          [
            "alg",
            "Algorithm",
            "sel",
            ["Bubble sort", "Insertion sort", "Selection sort"],
            0,
          ],
          ["n", "Items", 5, 40, 1, 16, ""],
          ["sp", "Speed", 1, 60, 1, 10, "steps/s"],
        ],
        init(p) {
          const a = [...Array(p.n)]
            .map((_, i) => i + 1)
            .sort(() => Math.random() - 0.5);
          return {
            a,
            g: [bub, ins, sel][p.alg](a),
            hi: [],
            cmp: 0,
            sw: 0,
            done: false,
            acc: 0,
            hold: 0,
          };
        },
        step(s, p, dt) {
          if (s.done) {
            s.hold += dt;
            return;
          }
          s.acc += dt * p.sp;
          while (s.acc >= 1 && !s.done) {
            s.acc--;
            const r = s.g.next();
            if (r.done) {
              s.done = true;
              s.hi = [];
            } else {
              s.hi = r.value;
              r.value[2] ? s.sw++ : s.cmp++;
            }
          }
        },
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const n = s.a.length,
            w = (W - 24) / n;
          s.a.forEach((v, i) => {
            const h = ((H - 40) * v) / n,
              on = s.hi.includes(i);
            x.fillStyle = s.done
              ? K.grn
              : on
                ? s.hi[2]
                  ? K.cor
                  : K.yel
                : K.acc;
            x.fillRect(12 + i * w + 1, H - 14 - h, w - 2, h);
          });
        },
        read: (s, p) => [
          ["Comparisons", String(s.cmp)],
          ["Swaps", String(s.sw)],
          ["Status", s.done ? "sorted" : "sorting"],
          ["Worst case ~ n²", String(p.n * p.n)],
        ],
      };
    },
    plc: (S) => ({
      c: [
        ["st", "Start button", "sel", ["Released", "Pressed"], 0],
        ["sp", "Stop button", "sel", ["Released", "Pressed"], 0],
        ["gd", "Safety guard", "sel", ["Open", "Closed"], 1],
      ],
      keep: true,
      init: () => ({ a: 0 }),
      step(s, p, dt) {
        const m = (p.st === 1 || p._l) && p.sp === 0 && p.gd === 1;
        p._l = !!m;
        if (m) s.a += dt * 6;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const m = !!p._l,
          L = 30,
          R = W - 30,
          y1 = H * 0.35,
          y2 = H * 0.62,
          G = K.grn,
          O = K.mut;
        line(
          x,
          [
            [L, 24],
            [L, H - 24],
          ],
          K.ink,
          4,
        );
        line(
          x,
          [
            [R, 24],
            [R, H - 24],
          ],
          K.ink,
          4,
        );
        const ct = (X, y, lab, closed, nc) => {
          line(
            x,
            [
              [X - 14, y - 12],
              [X - 14, y + 12],
            ],
            K.ink,
            3,
          );
          line(
            x,
            [
              [X + 14, y - 12],
              [X + 14, y + 12],
            ],
            K.ink,
            3,
          );
          if (nc)
            line(
              x,
              [
                [X - 18, y + 12],
                [X + 18, y - 12],
              ],
              K.ink,
              2,
            );
          txt(x, lab, X, y - 20, K.mut, 11, "center");
          if (closed)
            line(
              x,
              [
                [X - 14, y],
                [X + 14, y],
              ],
              G,
              3,
            );
        };
        const sX = L + W * 0.14,
          stX = L + W * 0.38,
          gX = L + W * 0.56,
          cX = R - W * 0.12,
          pw = p.st === 1 || m;
        line(
          x,
          [
            [L, y1],
            [sX - 14, y1],
          ],
          K.grn,
          3,
        );
        line(
          x,
          [
            [sX + 14, y1],
            [stX - 14, y1],
          ],
          pw ? G : O,
          3,
        );
        line(
          x,
          [
            [stX + 14, y1],
            [gX - 14, y1],
          ],
          pw && !p.sp ? G : O,
          3,
        );
        line(
          x,
          [
            [gX + 14, y1],
            [cX - 18, y1],
          ],
          m ? G : O,
          3,
        );
        line(
          x,
          [
            [cX + 18, y1],
            [R, y1],
          ],
          m ? G : O,
          3,
        );
        ct(sX, y1, "Start (NO)", p.st === 1);
        ct(stX, y1, "Stop (NC)", p.sp === 0, true);
        ct(gX, y1, "Guard", p.gd === 1);
        x.beginPath();
        x.arc(cX, y1, 16, 0, TAU);
        x.strokeStyle = m ? G : K.ink;
        x.lineWidth = 3;
        x.stroke();
        x.lineWidth = 1;
        txt(x, "M", cX, y1 + 5, K.ink, 14, "center", 700);
        line(
          x,
          [
            [sX - 34, y1],
            [sX - 34, y2],
            [sX - 14, y2],
          ],
          m ? G : O,
          3,
        );
        line(
          x,
          [
            [sX + 14, y2],
            [sX + 34, y2],
            [sX + 34, y1],
          ],
          m ? G : O,
          3,
        );
        ct(sX, y2, "Motor latch", m);
        const fx2 = W / 2,
          fy = H * 0.84;
        for (let i = 0; i < 3; i++) {
          const a = s.a + (i * TAU) / 3;
          line(
            x,
            [
              [fx2, fy],
              [fx2 + 22 * Math.cos(a), fy + 22 * Math.sin(a)],
            ],
            m ? K.acc : K.mut,
            6,
          );
        }
        dot(x, fx2, fy, 5, K.ink);
        txt(
          x,
          m ? "Motor running" : "Motor stopped",
          fx2 + 40,
          fy + 5,
          m ? K.grn : K.mut,
          14,
          "left",
          600,
        );
      },
      read: (s, p) => [
        ["Motor", p._l ? "running" : "stopped"],
        ["Latched", p._l ? "yes: holds after Start is released" : "no"],
        ["Stop", p.sp ? "pressed: breaks the circuit" : "released"],
        ["Guard", p.gd ? "closed" : "open: interlock prevents running"],
      ],
    }),
  };
  OB.E.logic = mode(LOGIC);

  /* ---------- geo: geometry & trigonometry ---------- */
  function fitW(pts, W, H, pad = 36) {
    let a = Infinity,
      b = -Infinity,
      c = Infinity,
      d = -Infinity;
    pts.forEach((q) => {
      a = Math.min(a, q[0]);
      b = Math.max(b, q[0]);
      c = Math.min(c, q[1]);
      d = Math.max(d, q[1]);
    });
    const s = Math.min(
        (W - 2 * pad) / (b - a || 1),
        (H - 2 * pad) / (d - c || 1),
      ),
      ox = (W - (b - a) * s) / 2,
      oy = (H - (d - c) * s) / 2;
    const P = (q) => [ox + (q[0] - a) * s, H - oy - (q[1] - c) * s];
    P.s = s;
    P.inv = (X, Y) => [(X - ox) / s + a, (H - oy - Y) / s + c];
    OB.H.last = P;
    return P;
  }
  function axesW(x, W, H, K, xr, yr) {
    const s = Math.min((W - 30) / (xr[1] - xr[0]), (H - 30) / (yr[1] - yr[0])),
      ox = W / 2 - ((xr[0] + xr[1]) / 2) * s,
      oy = H / 2 + ((yr[0] + yr[1]) / 2) * s,
      P = (q) => [ox + q[0] * s, oy - q[1] * s];
    x.strokeStyle = K.line;
    x.lineWidth = 1;
    for (let i = Math.ceil(xr[0]); i <= xr[1]; i++) {
      const [X] = P([i, 0]);
      x.beginPath();
      x.moveTo(X, P([0, yr[0]])[1]);
      x.lineTo(X, P([0, yr[1]])[1]);
      x.stroke();
    }
    for (let j = Math.ceil(yr[0]); j <= yr[1]; j++) {
      const [, Y] = P([0, j]);
      x.beginPath();
      x.moveTo(P([xr[0], 0])[0], Y);
      x.lineTo(P([xr[1], 0])[0], Y);
      x.stroke();
    }
    line(x, [P([xr[0], 0]), P([xr[1], 0])], K.ink, 1.5);
    line(x, [P([0, yr[0]]), P([0, yr[1]])], K.ink, 1.5);
    P.s = s;
    P.inv = (X, Y) => [(X - ox) / s, (oy - Y) / s];
    OB.H.last = P;
    return P;
  }
  const ang = (x, P, q, a0, a1, r, c, lab, K) => {
    const [X, Y] = P(q);
    x.beginPath();
    x.arc(X, Y, r, -a1, -a0);
    x.strokeStyle = c;
    x.lineWidth = 2.5;
    x.stroke();
    x.lineWidth = 1;
    if (lab) {
      const m = (a0 + a1) / 2;
      txt(
        x,
        lab,
        X + (r + 14) * Math.cos(m),
        Y - (r + 14) * Math.sin(m) + 4,
        c,
        13,
        "center",
        700,
      );
    }
  };
  const GEO = {
    angles: (S) => ({
      c: [["th", "Transversal angle", 20, 160, 1, 60, "°"]],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const t = p.th * R2,
          P = fitW(
            [
              [-4, -2],
              [4, 2],
            ],
            W,
            H,
            30,
          ),
          y1 = 1,
          y2 = -1,
          i1 = [y1 / Math.tan(t), y1],
          i2 = [y2 / Math.tan(t), y2];
        line(x, [P([-4, y1]), P([4, y1])], K.ink, 3);
        line(x, [P([-4, y2]), P([4, y2])], K.ink, 3);
        line(
          x,
          [
            P([i2[0] - Math.cos(t) * 1.3, y2 - Math.sin(t) * 1.3]),
            P([i1[0] + Math.cos(t) * 1.3, y1 + Math.sin(t) * 1.3]),
          ],
          K.mut,
          2.5,
        );
        [i1, i2].forEach((q) =>
          [
            [0, t, K.acc],
            [t, PI, K.cor],
            [PI, PI + t, K.acc],
            [PI + t, TAU, K.cor],
          ].forEach(([a, b, c]) =>
            ang(x, P, q, a, b, 22, c, Math.round((b - a) / R2) + "°", K),
          ),
        );
      },
      read: (s, p) => [
        ["Corresponding angles", "equal (" + p.th + "°)"],
        ["Alternate angles", "equal (" + p.th + "°)"],
        ["Co-interior angles", `${p.th}° + ${180 - p.th}° = 180°`],
        ["Angles on a line", "add to 180°"],
      ],
    }),
    tri: (S) => ({
      c: [
        ["A", "Angle A", 10, 150, 1, 60, "°"],
        ["B", "Angle B", 10, 150, 1, 50, "°"],
        ["c", "Side c (AB)", 3, 10, 0.5, 6, "cm"],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const C = 180 - p.A - p.B;
        if (C <= 0) {
          txt(
            x,
            "Angles A and B already add to 180° or more, so no triangle exists.",
            W / 2,
            H / 2,
            K.cor,
            14,
            "center",
            600,
          );
          return;
        }
        const b = (p.c * Math.sin(p.B * R2)) / Math.sin(C * R2),
          A = [0, 0],
          B = [p.c, 0],
          Cp = [b * Math.cos(p.A * R2), b * Math.sin(p.A * R2)],
          P = fitW([A, B, Cp], W, H, 44);
        poly(x, [A, B, Cp].map(P), K.acc + "22", K.acc, 3);
        ang(x, P, A, 0, p.A * R2, 24, K.cor, p.A + "°", K);
        ang(x, P, B, PI - p.B * R2, PI, 24, K.cor, p.B + "°", K);
        [
          ["A", A, [-14, 16]],
          ["B", B, [14, 16]],
          ["C", Cp, [0, -12]],
        ].forEach(([l, q, o]) => {
          const [X, Y] = P(q);
          txt(x, l, X + o[0], Y + o[1], K.ink, 16, "center", 700);
        });
        const a = (p.c * Math.sin(p.A * R2)) / Math.sin(C * R2),
          mid = (u, v) => P([(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]);
        let [X, Y] = mid(A, B);
        txt(x, "c = " + p.c, X, Y + 22, K.mut, 13, "center");
        [X, Y] = mid(B, Cp);
        txt(x, "a = " + f(a), X + 16, Y, K.mut, 13);
        [X, Y] = mid(A, Cp);
        txt(x, "b = " + f(b), X - 16, Y, K.mut, 13, "right");
      },
      read: (s, p) => {
        const C = 180 - p.A - p.B;
        if (C <= 0) return [["Angle C", "impossible"]];
        const k = p.c / Math.sin(C * R2),
          a = k * Math.sin(p.A * R2),
          b = k * Math.sin(p.B * R2);
        return [
          ["Angle C", C + "°"],
          ["Side a", f(a) + " cm"],
          ["Side b", f(b) + " cm"],
          ["Area ½ab sin C", f(0.5 * a * b * Math.sin(C * R2)) + " cm²"],
          [
            "Cosine rule check c²",
            f(a * a + b * b - 2 * a * b * Math.cos(C * R2)) +
              " = " +
              f(p.c * p.c),
          ],
        ];
      },
    }),
    pyth: (S) => ({
      c: [
        ["a", "Side a", 1, 10, 0.5, 3, "cm"],
        ["b", "Side b", 1, 10, 0.5, 4, "cm"],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const a = p.a,
          b = p.b,
          sa = [
            [0, 0],
            [a, 0],
            [a, -a],
            [0, -a],
          ],
          sb = [
            [0, 0],
            [0, b],
            [-b, b],
            [-b, 0],
          ],
          sc = [
            [a, 0],
            [0, b],
            [b, b + a],
            [a + b, a],
          ],
          P = fitW([...sa, ...sb, ...sc], W, H, 20);
        poly(x, sa.map(P), K.acc + "44", K.acc);
        poly(x, sb.map(P), K.cor + "44", K.cor);
        poly(x, sc.map(P), K.grn + "44", K.grn);
        poly(
          x,
          [
            [0, 0],
            [a, 0],
            [0, b],
          ].map(P),
          K.pp,
          K.ink,
          3,
        );
        const ct = (q) =>
          P([
            q.reduce((s, v) => s + v[0], 0) / 4,
            q.reduce((s, v) => s + v[1], 0) / 4,
          ]);
        [
          [sa, f(a * a, 1)],
          [sb, f(b * b, 1)],
          [sc, f(a * a + b * b, 1)],
        ].forEach(([q, t]) => {
          const [X, Y] = ct(q);
          txt(x, t, X, Y + 5, K.ink, 15, "center", 700);
        });
      },
      read: (s, p) => [
        ["a²", f(p.a * p.a, 2)],
        ["b²", f(p.b * p.b, 2)],
        ["c² = a² + b²", f(p.a * p.a + p.b * p.b, 2)],
        ["Hypotenuse c", f(Math.hypot(p.a, p.b), 3) + " cm"],
      ],
    }),
    poly: (S) => ({
      c: [["n", "Number of sides", 3, 12, 1, 6, ""]],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const n = p.n,
          P = fitW(
            [
              [-1, -1],
              [1, 1],
            ],
            W,
            H,
            30,
          ),
          V = [...Array(n)].map((_, i) => [
            Math.cos((i / n) * TAU + PI / 2),
            Math.sin((i / n) * TAU + PI / 2),
          ]);
        poly(x, V.map(P), K.acc + "22", K.acc, 3);
        for (let i = 2; i < n - 1; i++)
          line(x, [P(V[0]), P(V[i])], K.cor, 1.5, [5, 4]);
        V.forEach((q) => dot(x, ...P(q), 4, K.ink));
        txt(x, `${n - 2} triangles`, W / 2, H - 8, K.cor, 13, "center", 600);
      },
      read: (s, p) => [
        ["Interior angle sum", `(${p.n} − 2) × 180 = ${(p.n - 2) * 180}°`],
        ["Each interior angle", f(((p.n - 2) * 180) / p.n, 1) + "°"],
        ["Each exterior angle", f(360 / p.n, 1) + "°"],
        ["Diagonals", String((p.n * (p.n - 3)) / 2)],
      ],
    }),
    circle: (S) => ({
      c: [
        ["r", "Radius", 1, 10, 0.5, 5, "cm"],
        ["th", "Sector angle", 10, 360, 5, 90, "°"],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const R = Math.min(W, H) * 0.38,
          cx = W / 2,
          cy = H / 2;
        x.beginPath();
        x.arc(cx, cy, R, 0, TAU);
        x.strokeStyle = K.ink;
        x.lineWidth = 2;
        x.stroke();
        x.beginPath();
        x.moveTo(cx, cy);
        x.arc(cx, cy, R, 0, -p.th * R2, true);
        x.closePath();
        x.fillStyle = K.acc + "44";
        x.fill();
        x.beginPath();
        x.arc(cx, cy, R, 0, -p.th * R2, true);
        x.strokeStyle = K.cor;
        x.lineWidth = 5;
        x.stroke();
        x.lineWidth = 1;
        line(
          x,
          [
            [cx, cy],
            [cx + R, cy],
          ],
          K.ink,
          2,
        );
        txt(x, "r = " + p.r, cx + R / 2, cy + 18, K.mut, 13, "center");
        txt(x, p.th + "°", cx + 22, cy - 8, K.acc, 13, "left", 700);
      },
      read: (s, p) => [
        ["Circumference 2πr", f(TAU * p.r) + " cm"],
        ["Area πr²", f(PI * p.r * p.r) + " cm²"],
        ["Arc length", f((TAU * p.r * p.th) / 360) + " cm"],
        ["Sector area", f((PI * p.r * p.r * p.th) / 360) + " cm²"],
      ],
    }),
    simil: (S) => ({
      c: [
        ["k", "Scale factor", 0.25, 3, 0.05, 2, ""],
        ["ty", "Shape", "sel", ["Triangle", "Rectangle"], 0],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const base = p.ty
            ? [
                [0, 0],
                [3, 0],
                [3, 2],
                [0, 2],
              ]
            : [
                [0, 0],
                [3, 0],
                [1, 2],
              ],
          off = 3.8,
          img = base.map((q) => [off + q[0] * p.k, q[1] * p.k]),
          P = fitW([...base, ...img, [0, 0]], W, H, 30);
        poly(x, base.map(P), K.acc + "33", K.acc, 3);
        poly(x, img.map(P), K.cor + "33", K.cor, 3);
        const [X1, Y1] = P([1.5, -0.1]);
        txt(x, "3", X1, Y1 + 16, K.acc, 13, "center", 700);
        const [X2, Y2] = P([off + 1.5 * p.k, -0.1]);
        txt(x, f(3 * p.k, 2), X2, Y2 + 16, K.cor, 13, "center", 700);
      },
      read: (s, p) => [
        ["Length ratio", `1 : ${p.k}`],
        ["Area ratio (k²)", `1 : ${f(p.k * p.k, 3)}`],
        ["Volume ratio (k³)", `1 : ${f(p.k ** 3, 3)}`],
        ["Congruent?", p.k === 1 ? "yes" : "no, similar"],
      ],
    }),
    trans: (S) => ({
      c: [
        [
          "ty",
          "Transformation",
          "sel",
          ["Translation", "Rotation", "Reflection", "Enlargement"],
          0,
        ],
        ["a", "Amount 1", -6, 6, 0.5, 3, ""],
        ["b", "Amount 2", -6, 6, 0.5, 2, ""],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const P = axesW(x, W, H, K, [-10, 10], [-8, 8]),
          o = [
            [1, 1],
            [4, 1],
            [4, 2],
            [2, 2],
            [2, 4],
            [1, 4],
          ];
        let im, lab;
        if (p.ty === 0) {
          im = o.map((q) => [q[0] + p.a, q[1] + p.b]);
          lab = `vector (${p.a}, ${p.b})`;
        } else if (p.ty === 1) {
          const t = p.a * 30 * R2;
          im = o.map((q) => [
            q[0] * Math.cos(t) - q[1] * Math.sin(t),
            q[0] * Math.sin(t) + q[1] * Math.cos(t),
          ]);
          lab = `${p.a * 30}° about (0, 0)`;
          dot(x, ...P([0, 0]), 5, K.yel);
        } else if (p.ty === 2) {
          im = o.map((q) => [2 * p.a - q[0], q[1]]);
          lab = `in the line x = ${p.a}`;
          line(x, [P([p.a, -8]), P([p.a, 8])], K.yel, 2, [6, 4]);
        } else {
          const k = p.a / 2;
          im = o.map((q) => [q[0] * k, q[1] * k]);
          lab = `scale factor ${k} from (0, 0)`;
          dot(x, ...P([0, 0]), 5, K.yel);
        }
        poly(x, o.map(P), K.acc + "55", K.acc, 2.5);
        poly(x, im.map(P), K.cor + "55", K.cor, 2.5);
        txt(x, lab, 14, 22, K.ink, 14, "left", 600);
      },
      read: (s, p) => [
        [
          "Type",
          ["Translation", "Rotation", "Reflection", "Enlargement"][p.ty],
        ],
        [
          "Amount 1 means",
          ["x shift", "×30° turn", "mirror line x =", "scale ×½"][p.ty],
        ],
        [
          "Shape preserved?",
          p.ty === 3 ? "similar (size changes)" : "congruent",
        ],
        [
          "Orientation",
          p.ty === 2 || (p.ty === 3 && p.a < 0)
            ? "reversed / inverted"
            : "same",
        ],
      ],
    }),
    cons: (S) => ({
      c: [["r", "Compass radius", 0.3, 1.2, 0.01, 0.75, "× AB"]],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const P = fitW(
            [
              [-1.6, -1.6],
              [1.6, 1.6],
            ],
            W,
            H,
            20,
          ),
          A = [-0.8, 0],
          B = [0.8, 0],
          R = p.r * 1.6;
        line(x, [P(A), P(B)], K.ink, 3);
        [A, B].forEach((q) => {
          x.beginPath();
          x.arc(...P(q), R * P.s, 0, TAU);
          x.strokeStyle = K.acc;
          x.setLineDash([5, 5]);
          x.stroke();
          x.setLineDash([]);
          dot(x, ...P(q), 5, K.ink);
        });
        txt(x, "A", ...P([-0.9, -0.18]), K.ink, 16, "center", 700);
        txt(x, "B", ...P([0.9, -0.18]), K.ink, 16, "center", 700);
        if (R > 0.8) {
          const h = Math.sqrt(R * R - 0.64);
          [
            [0, h],
            [0, -h],
          ].forEach((q) => dot(x, ...P(q), 6, K.cor));
          line(x, [P([0, -1.6]), P([0, 1.6])], K.cor, 2.5);
          dot(x, ...P([0, 0]), 5, K.yel);
        } else
          txt(
            x,
            "Radius too small: the arcs do not meet. Open the compass wider than half of AB.",
            W / 2,
            H - 12,
            K.cor,
            13,
            "center",
            600,
          );
      },
      read: (s, p) => [
        ["Arcs meet?", p.r > 0.5 ? "yes" : "no (need more than ½ AB)"],
        ["Result", "perpendicular bisector of AB"],
        ["Angle with AB", p.r > 0.5 ? "90°" : "—"],
        ["Midpoint", "where the bisector crosses AB"],
      ],
    }),
    area: (S) => ({
      c: [
        [
          "ty",
          "Shape",
          "sel",
          [
            "Rectangle",
            "Triangle",
            "Parallelogram",
            "Trapezium",
            "Circle (radius a)",
          ],
          0,
        ],
        ["a", "Length a", 1, 10, 0.5, 6, "cm"],
        ["b", "Length b (height)", 1, 10, 0.5, 4, "cm"],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const a = p.a,
          b = p.b,
          S0 = [
            [
              [0, 0],
              [a, 0],
              [a, b],
              [0, b],
            ],
            [
              [0, 0],
              [a, 0],
              [a / 3, b],
            ],
            [
              [0, 0],
              [a, 0],
              [a + b / 2, b],
              [b / 2, b],
            ],
            [
              [0, 0],
              [a, 0],
              [a * 0.75, b],
              [a * 0.25, b],
            ],
          ][p.ty];
        const P = fitW(
          p.ty === 4
            ? [
                [-a, -a],
                [a, a],
              ]
            : [
                [0, 0],
                [a + (p.ty === 2 ? b / 2 : 0), b],
              ],
          W,
          H,
          40,
        );
        x.strokeStyle = K.line;
        for (let i = -10; i <= 12; i++) {
          line(x, [P([i, -10]), P([i, 12])], K.line, 1);
          line(x, [P([-10, i]), P([12, i])], K.line, 1);
        }
        if (p.ty === 4) {
          x.beginPath();
          x.arc(...P([0, 0]), a * P.s, 0, TAU);
          x.fillStyle = K.acc + "44";
          x.fill();
          x.strokeStyle = K.acc;
          x.lineWidth = 3;
          x.stroke();
          x.lineWidth = 1;
          line(x, [P([0, 0]), P([a, 0])], K.cor, 2);
        } else {
          poly(x, S0.map(P), K.acc + "44", K.acc, 3);
          if (p.ty)
            line(
              x,
              [
                P([p.ty === 1 ? a / 3 : p.ty === 2 ? b / 2 : a * 0.25, 0]),
                P([p.ty === 1 ? a / 3 : p.ty === 2 ? b / 2 : a * 0.25, b]),
              ],
              K.cor,
              2,
              [5, 4],
            );
        }
      },
      read: (s, p) => {
        const a = p.a,
          b = p.b,
          A = [a * b, (a * b) / 2, a * b, ((a + a / 2) / 2) * b, PI * a * a][
            p.ty
          ],
          Pm = [
            2 * (a + b),
            a + Math.hypot(a / 3, b) + Math.hypot((2 * a) / 3, b),
            2 * (a + Math.hypot(b / 2, b)),
            a + a / 2 + 2 * Math.hypot(a / 4, b),
            TAU * a,
          ][p.ty];
        return [
          ["Area", f(A, 2) + " cm²"],
          ["Perimeter", f(Pm, 2) + " cm"],
          [
            "Formula",
            [
              "l × w",
              "½ × base × height",
              "base × height",
              "½(a + b) × h",
              "πr²",
            ][p.ty],
          ],
          ["1 grid square", "1 cm²"],
        ];
      },
    }),
    vol: (S) => ({
      c: [
        [
          "ty",
          "Solid",
          "sel",
          [
            "Cuboid (square base)",
            "Cylinder",
            "Cone",
            "Sphere",
            "Square pyramid",
          ],
          0,
        ],
        ["a", "Width / diameter a", 1, 10, 0.5, 4, "cm"],
        ["b", "Height b", 1, 10, 0.5, 6, "cm"],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const a = p.a,
          b = p.b,
          d = [a * 0.45, a * 0.3],
          P = fitW(
            [
              [-0.2, -0.5],
              [a + d[0] + 0.2, Math.max(b, a) + d[1] + 0.5],
            ],
            W,
            H,
            30,
          ),
          q = (X, Y, Z = 0) => P([X + (Z * d[0]) / a, Y + (Z * d[1]) / a]);
        x.lineWidth = 2.5;
        x.strokeStyle = K.acc;
        if (p.ty === 0) {
          const F = [
            [0, 0],
            [a, 0],
            [a, b],
            [0, b],
          ];
          poly(
            x,
            F.map((v) => q(v[0], v[1])),
            K.acc + "33",
            K.acc,
            2.5,
          );
          poly(
            x,
            F.map((v) => q(v[0], v[1], a)),
            null,
            K.acc,
            1.5,
          );
          F.forEach((v) =>
            line(x, [q(v[0], v[1]), q(v[0], v[1], a)], K.acc, 1.5),
          );
        } else if (p.ty === 3) {
          const c = P([a / 2, a / 2]);
          x.beginPath();
          x.arc(c[0], c[1], (a / 2) * P.s, 0, TAU);
          x.fillStyle = K.acc + "33";
          x.fill();
          x.stroke();
          x.beginPath();
          x.ellipse(c[0], c[1], (a / 2) * P.s, (a / 7) * P.s, 0, 0, TAU);
          x.stroke();
        } else {
          const c0 = P([a / 2, 0]),
            c1 = P([a / 2, b]),
            rx = (a / 2) * P.s,
            ry = (a / 6) * P.s;
          if (p.ty === 4) {
            const B = [
                [0, 0],
                [a, 0],
                [a, 0, a],
                [0, 0, a],
              ].map((v) => q(v[0], v[1], v[2] || 0)),
              T = q(a / 2, b, a / 2);
            poly(x, B, K.acc + "22", K.acc, 2);
            B.forEach((v) => line(x, [v, T], K.acc, 2));
          } else {
            x.beginPath();
            x.ellipse(c0[0], c0[1], rx, ry, 0, 0, TAU);
            x.stroke();
            if (p.ty === 1) {
              x.beginPath();
              x.ellipse(c1[0], c1[1], rx, ry, 0, 0, TAU);
              x.fillStyle = K.acc + "33";
              x.fill();
              x.stroke();
              line(
                x,
                [
                  [c0[0] - rx, c0[1]],
                  [c1[0] - rx, c1[1]],
                ],
                K.acc,
                2.5,
              );
              line(
                x,
                [
                  [c0[0] + rx, c0[1]],
                  [c1[0] + rx, c1[1]],
                ],
                K.acc,
                2.5,
              );
            } else {
              line(x, [[c0[0] - rx, c0[1]], c1], K.acc, 2.5);
              line(x, [[c0[0] + rx, c0[1]], c1], K.acc, 2.5);
            }
          }
        }
        x.lineWidth = 1;
      },
      read: (s, p) => {
        const a = p.a,
          b = p.b,
          r = a / 2,
          V = [
            a * a * b,
            PI * r * r * b,
            (PI * r * r * b) / 3,
            (4 / 3) * PI * r ** 3,
            (a * a * b) / 3,
          ][p.ty],
          SA = [
            2 * a * a + 4 * a * b,
            TAU * r * r + TAU * r * b,
            PI * r * r + PI * r * Math.hypot(r, b),
            4 * PI * r * r,
            a * a + 2 * a * Math.hypot(a / 2, b),
          ][p.ty];
        return [
          ["Volume", f(V, 2) + " cm³"],
          ["Surface area", f(SA, 2) + " cm²"],
          [
            "Formula",
            ["a² × h", "πr²h", "⅓πr²h", "⁴⁄₃πr³", "⅓ × base × h"][p.ty],
          ],
          [
            "Perimeter of base",
            f([4 * a, TAU * r, TAU * r, TAU * r, 4 * a][p.ty], 2) + " cm",
          ],
        ];
      },
    }),
    coord: (S) => ({
      c: [
        ["x1", "A: x", -8, 8, 1, -4, ""],
        ["y1", "A: y", -6, 6, 1, -2, ""],
        ["x2", "B: x", -8, 8, 1, 5, ""],
        ["y2", "B: y", -6, 6, 1, 4, ""],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const P = axesW(x, W, H, K, [-10, 10], [-7, 7]),
          A = [p.x1, p.y1],
          B = [p.x2, p.y2],
          dx = B[0] - A[0];
        if (dx) {
          const m = (B[1] - A[1]) / dx,
            c = A[1] - m * A[0];
          line(x, [P([-10, -10 * m + c]), P([10, 10 * m + c])], K.acc, 2);
        } else line(x, [P([A[0], -7]), P([A[0], 7])], K.acc, 2);
        line(x, [P(A), P([B[0], A[1]]), P(B)], K.cor, 2, [5, 4]);
        dot(x, ...P(A), 6, K.ink);
        dot(x, ...P(B), 6, K.ink);
        dot(x, ...P([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]), 6, K.yel);
        txt(x, "A", P(A)[0] - 12, P(A)[1] - 8, K.ink, 14, "center", 700);
        txt(x, "B", P(B)[0] + 12, P(B)[1] - 8, K.ink, 14, "center", 700);
      },
      read: (s, p) => {
        const dx = p.x2 - p.x1,
          dy = p.y2 - p.y1,
          m = dx ? dy / dx : NaN,
          c = p.y1 - m * p.x1;
        return [
          ["Gradient", dx ? f(m, 3) : "not defined (vertical line)"],
          ["Midpoint", `(${(p.x1 + p.x2) / 2}, ${(p.y1 + p.y2) / 2})`],
          ["Length AB", f(Math.hypot(dx, dy), 3)],
          [
            "Equation",
            dx
              ? `y = ${f(m, 2)}x ${c < 0 ? "−" : "+"} ${f(Math.abs(c), 2)}`
              : `x = ${p.x1}`,
          ],
        ];
      },
    }),
    unit: (S) => ({
      c: [["th", "Angle θ", 0, 360, 1, 35, "°"]],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const P = axesW(x, W, H, K, [-1.6, 1.6], [-1.3, 1.3]),
          t = p.th * R2,
          c = Math.cos(t),
          sn = Math.sin(t);
        x.beginPath();
        x.arc(...P([0, 0]), P.s, 0, TAU);
        x.strokeStyle = K.ink;
        x.lineWidth = 2;
        x.stroke();
        x.lineWidth = 1;
        line(x, [P([0, 0]), P([c, sn])], K.ink, 2.5);
        line(x, [P([0, 0]), P([c, 0])], K.acc, 4);
        line(x, [P([c, 0]), P([c, sn])], K.cor, 4);
        if (Math.abs(Math.tan(t)) < 2.5 && Math.abs(c) > 0.05) {
          line(x, [P([1, 0]), P([1, Math.tan(t)])], K.yel, 4);
        }
        dot(x, ...P([c, sn]), 7, K.ink);
        ang(x, P, [0, 0], 0, t, 26, K.grn, "", K);
        txt(
          x,
          "cos",
          P([c / 2, 0])[0],
          P([0, 0])[1] + (sn > 0 ? 18 : -8),
          K.acc,
          13,
          "center",
          700,
        );
        txt(
          x,
          "sin",
          P([c, 0])[0] + (c > 0 ? 8 : -30),
          P([0, sn / 2])[1],
          K.cor,
          13,
          "left",
          700,
        );
      },
      read: (s, p) => {
        const t = p.th * R2,
          q = Math.floor((p.th % 360) / 90) + 1;
        return [
          ["sin θ", f(Math.sin(t), 4)],
          ["cos θ", f(Math.cos(t), 4)],
          [
            "tan θ",
            Math.abs(Math.cos(t)) < 1e-9 ? "not defined" : f(Math.tan(t), 4),
          ],
          [
            "Quadrant",
            `${Math.min(q, 4)} (${["All", "Sin", "Tan", "Cos"][Math.min(q, 4) - 1]} positive)`,
          ],
        ];
      },
    }),
    soh: (S) => ({
      c: [
        ["th", "Angle θ", 5, 85, 1, 35, "°"],
        ["h", "Hypotenuse", 2, 10, 0.5, 8, "cm"],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const t = p.th * R2,
          ad = p.h * Math.cos(t),
          op = p.h * Math.sin(t),
          P = fitW(
            [
              [0, 0],
              [ad, op],
            ],
            W,
            H,
            50,
          );
        poly(
          x,
          [
            [0, 0],
            [ad, 0],
            [ad, op],
          ].map(P),
          K.pp,
          K.ink,
          3,
        );
        const [X, Y] = P([ad, 0]);
        x.strokeStyle = K.ink;
        x.strokeRect(X - 14, Y - 14, 14, 14);
        ang(x, P, [0, 0], 0, t, 30, K.grn, p.th + "°", K);
        const m = (u, v) => P([(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]);
        let q = m([0, 0], [ad, 0]);
        txt(x, "adjacent " + f(ad), q[0], q[1] + 22, K.acc, 13, "center", 700);
        q = m([ad, 0], [ad, op]);
        txt(x, "opposite " + f(op), q[0] + 10, q[1], K.cor, 13, "left", 700);
        q = m([0, 0], [ad, op]);
        txt(
          x,
          "hypotenuse " + p.h,
          q[0] - 12,
          q[1] - 10,
          K.ink,
          13,
          "right",
          700,
        );
      },
      read: (s, p) => {
        const t = p.th * R2;
        return [
          ["sin θ = O/H", f(Math.sin(t), 4)],
          ["cos θ = A/H", f(Math.cos(t), 4)],
          ["tan θ = O/A", f(Math.tan(t), 4)],
          ["Opposite", f(p.h * Math.sin(t), 2) + " cm"],
        ];
      },
    }),
    expand: (S) => ({
      c: [
        ["a", "a in (x + a)", 0, 6, 1, 3, ""],
        ["b", "b in (x + b)", 0, 6, 1, 2, ""],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const X = 4,
          a = p.a,
          b = p.b,
          P = fitW(
            [
              [0, 0],
              [X + a, X + b],
            ],
            W,
            H,
            40,
          ),
          R = (x0, y0, w, h, c, l) => {
            poly(
              x,
              [
                [x0, y0],
                [x0 + w, y0],
                [x0 + w, y0 + h],
                [x0, y0 + h],
              ].map(P),
              c,
              K.ink,
              2,
            );
            if (w && h) {
              const [cx, cy] = P([x0 + w / 2, y0 + h / 2]);
              txt(x, l, cx, cy + 5, K.ink, 15, "center", 700);
            }
          };
        R(0, b, X, X, K.acc + "55", "x²");
        R(X, b, a, X, K.cor + "55", a + "x");
        R(0, 0, X, b, K.grn + "55", b + "x");
        R(X, 0, a, b, K.yel + "66", String(a * b));
        const [l1, t1] = P([X / 2, X + b]);
        txt(x, "x", l1, t1 - 8, K.mut, 14, "center");
        if (a) {
          const [l2] = P([X + a / 2, 0]);
          txt(x, "+" + a, l2, t1 - 8, K.mut, 14, "center");
        }
      },
      read: (s, p) => [
        ["Expanded", `x² + ${p.a + p.b}x + ${p.a * p.b}`],
        ["Factorised", `(x + ${p.a})(x + ${p.b})`],
        ["Middle term", "a + b = " + (p.a + p.b)],
        ["Constant", "a × b = " + p.a * p.b],
      ],
    }),
    height: (S) => ({
      c: [
        ["d", "Distance to building", 5, 100, 1, 40, "m"],
        ["th", "Angle of elevation", 5, 80, 1, 35, "°"],
        ["e", "Instrument height", 1, 2, 0.1, 1.5, "m"],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const h = p.d * Math.tan(p.th * R2) + p.e,
          P = fitW(
            [
              [0, 0],
              [p.d + 6, h],
            ],
            W,
            H,
            30,
          );
        x.fillStyle = K.mut;
        const g = P([0, 0]);
        x.fillRect(0, g[1], W, H - g[1]);
        poly(
          x,
          [
            [p.d, 0],
            [p.d + 6, 0],
            [p.d + 6, h],
            [p.d, h],
          ].map(P),
          K.acc + "55",
          K.acc,
          2,
        );
        line(x, [P([0, 0]), P([0, p.e])], K.ink, 3);
        line(x, [P([0, p.e]), P([p.d, h])], K.cor, 2, [6, 4]);
        line(x, [P([0, p.e]), P([p.d, p.e])], K.ink, 1.5, [3, 3]);
        ang(
          x,
          P,
          [0, p.e],
          0,
          Math.atan2(h - p.e, p.d),
          40,
          K.grn,
          p.th + "°",
          K,
        );
        const q = P([p.d + 3, h]);
        txt(
          x,
          "h = " + f(h, 1) + " m",
          q[0],
          q[1] - 8,
          K.ink,
          14,
          "center",
          700,
        );
      },
      read: (s, p) => {
        const h = p.d * Math.tan(p.th * R2) + p.e;
        return [
          ["Height", f(h, 2) + " m"],
          ["d × tan θ", f(p.d * Math.tan(p.th * R2), 2) + " m"],
          ["+ instrument", p.e + " m"],
          [
            "Error if angle is 1° off",
            f(
              Math.abs(
                p.d * Math.tan((p.th + 1) * R2) - p.d * Math.tan(p.th * R2),
              ),
              2,
            ) + " m",
          ],
        ];
      },
    }),
  };
  OB.E.geo = mode(GEO);

  /* ---------- vec: vectors, matrices, fields, optimisation, robotics ---------- */
  const VEC = {
    add: (S) => ({
      c: [
        ["m1", "Vector a: length", 1, 8, 0.5, 5, ""],
        ["a1", "Vector a: angle", 0, 360, 5, 30, "°"],
        ["m2", "Vector b: length", 1, 8, 0.5, 4, ""],
        ["a2", "Vector b: angle", 0, 360, 5, 120, "°"],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const P = axesW(x, W, H, K, [-10, 10], [-8, 8]),
          A = [p.m1 * Math.cos(p.a1 * R2), p.m1 * Math.sin(p.a1 * R2)],
          B = [p.m2 * Math.cos(p.a2 * R2), p.m2 * Math.sin(p.a2 * R2)],
          Rr = [A[0] + B[0], A[1] + B[1]];
        line(x, [P(B), P(Rr)], K.acc, 1.5, [4, 4]);
        line(x, [P([0, 0]), P(B)], K.cor, 1.5, [4, 4]);
        arrow(x, ...P([0, 0]), ...P(A), K.acc, 3);
        arrow(x, ...P(A), ...P(Rr), K.cor, 3);
        arrow(x, ...P([0, 0]), ...P(Rr), K.grn, 4);
        txt(x, "a", ...P([A[0] / 2, A[1] / 2 + 0.6]), K.acc, 15, "center", 700);
        txt(
          x,
          "b",
          ...P([A[0] + B[0] / 2, A[1] + B[1] / 2 + 0.6]),
          K.cor,
          15,
          "center",
          700,
        );
        txt(
          x,
          "a + b",
          ...P([Rr[0] / 2 + 0.8, Rr[1] / 2 - 0.6]),
          K.grn,
          15,
          "center",
          700,
        );
      },
      read: (s, p) => {
        const A = [p.m1 * Math.cos(p.a1 * R2), p.m1 * Math.sin(p.a1 * R2)],
          B = [p.m2 * Math.cos(p.a2 * R2), p.m2 * Math.sin(p.a2 * R2)],
          R = [A[0] + B[0], A[1] + B[1]];
        return [
          ["|a + b|", f(Math.hypot(...R), 2)],
          ["Direction", f((Math.atan2(R[1], R[0]) / R2 + 360) % 360, 1) + "°"],
          ["Components", `(${f(R[0], 2)}, ${f(R[1], 2)})`],
          ["a · b", f(A[0] * B[0] + A[1] * B[1], 2)],
        ];
      },
    }),
    forces: (S) => ({
      c: [
        ["F1", "Force 1 (pointing east)", 0, 20, 0.5, 10, "N"],
        ["F2", "Force 2", 0, 20, 0.5, 10, "N"],
        ["a2", "Force 2 angle", 0, 360, 5, 120, "°"],
        ["F3", "Force 3", 0, 20, 0.5, 10, "N"],
        ["a3", "Force 3 angle", 0, 360, 5, 240, "°"],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const F = [
            [p.F1, 0],
            [p.F2, p.a2],
            [p.F3, p.a3],
          ].map(([m, a]) => [m * Math.cos(a * R2), m * Math.sin(a * R2)]),
          N = [F[0][0] + F[1][0] + F[2][0], F[0][1] + F[1][1] + F[2][1]],
          C = [K.acc, K.cor, K.grn],
          cx = W * 0.32,
          cy = H / 2,
          sc = Math.min(W * 0.3, H * 0.4) / 20;
        F.forEach((v, i) =>
          arrow(x, cx, cy, cx + v[0] * sc, cy - v[1] * sc, C[i], 3.5),
        );
        dot(x, cx, cy, 10, K.ink);
        if (Math.hypot(...N) > 0.05)
          arrow(x, cx, cy, cx + N[0] * sc * 2, cy - N[1] * sc * 2, K.yel, 3);
        txt(x, "Forces on the object", cx, 24, K.mut, 12, "center");
        let px = W * 0.72,
          py = H * 0.55;
        txt(x, "Triangle of forces", px, 24, K.mut, 12, "center");
        const st = [px, py];
        F.forEach((v, i) => {
          const nx = st[0] + v[0] * sc * 0.8,
            ny = st[1] - v[1] * sc * 0.8;
          arrow(x, st[0], st[1], nx, ny, C[i], 3);
          st[0] = nx;
          st[1] = ny;
        });
        if (Math.hypot(...N) > 0.05) line(x, [st, [px, py]], K.yel, 2, [4, 4]);
      },
      read: (s, p) => {
        const F = [
            [p.F1, 0],
            [p.F2, p.a2],
            [p.F3, p.a3],
          ].map(([m, a]) => [m * Math.cos(a * R2), m * Math.sin(a * R2)]),
          N = [F[0][0] + F[1][0] + F[2][0], F[0][1] + F[1][1] + F[2][1]],
          n = Math.hypot(...N);
        return [
          ["Resultant force", f(n, 2) + " N"],
          [
            "Direction",
            n > 0.05
              ? f((Math.atan2(N[1], N[0]) / R2 + 360) % 360, 0) + "°"
              : "—",
          ],
          [
            "Equilibrium?",
            n < 0.1 ? "yes: the triangle closes" : "no: it would accelerate",
          ],
          ["Sum of x components", f(N[0], 2) + " N"],
        ];
      },
    }),
    matrix: (S) => ({
      c: [
        ["a", "a (top left)", -3, 3, 0.1, 1.5, ""],
        ["b", "b (top right)", -3, 3, 0.1, 0.5, ""],
        ["c", "c (bottom left)", -3, 3, 0.1, 0, ""],
        ["d", "d (bottom right)", -3, 3, 0.1, 1, ""],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const P = axesW(x, W, H, K, [-5, 5], [-4, 4]),
          M = (q) => [p.a * q[0] + p.b * q[1], p.c * q[0] + p.d * q[1]];
        for (let i = -4; i <= 4; i++) {
          line(x, [P(M([i, -4])), P(M([i, 4]))], K.acc + "55", 1);
          line(x, [P(M([-4, i])), P(M([4, i]))], K.acc + "55", 1);
        }
        const sq = [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ];
        poly(x, sq.map(P), null, K.mut, 1.5);
        poly(x, sq.map(M).map(P), K.cor + "55", K.cor, 2.5);
        const Fp = [
          [0, 0],
          [0, 2],
          [1.2, 2],
          [0, 2],
          [0, 1.2],
          [0.9, 1.2],
        ];
        line(
          x,
          Fp.map((q) => P([q[0] - 2.5, q[1] - 1])),
          K.mut,
          2,
        );
        line(
          x,
          Fp.map((q) => P(M([q[0] - 2.5, q[1] - 1]))),
          K.ink,
          3,
        );
        arrow(x, ...P([0, 0]), ...P(M([1, 0])), K.acc, 3);
        arrow(x, ...P([0, 0]), ...P(M([0, 1])), K.grn, 3);
        txt(
          x,
          `[ ${f(p.a, 1)}  ${f(p.b, 1)} ]`,
          14,
          26,
          K.ink,
          15,
          "left",
          700,
        );
        txt(
          x,
          `[ ${f(p.c, 1)}  ${f(p.d, 1)} ]`,
          14,
          46,
          K.ink,
          15,
          "left",
          700,
        );
      },
      read: (s, p) => {
        const D = p.a * p.d - p.b * p.c;
        return [
          ["Determinant ad − bc", f(D, 3)],
          ["Area scale factor", f(Math.abs(D), 3)],
          [
            "Orientation",
            D < 0 ? "flipped" : D === 0 ? "collapsed to a line" : "preserved",
          ],
          ["Inverse exists?", Math.abs(D) > 1e-9 ? "yes" : "no (singular)"],
        ];
      },
    }),
    eigen: (S) => ({
      c: [
        ["a", "a (top left)", -3, 3, 0.1, 2, ""],
        ["b", "b (top right)", -3, 3, 0.1, 1, ""],
        ["c", "c (bottom left)", -3, 3, 0.1, 1, ""],
        ["d", "d (bottom right)", -3, 3, 0.1, 2, ""],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const P = axesW(x, W, H, K, [-5, 5], [-4, 4]),
          tr = p.a + p.d,
          D = p.a * p.d - p.b * p.c,
          disc = tr * tr - 4 * D;
        for (let i = 0; i < 24; i++) {
          const t = (i / 24) * TAU,
            v = [Math.cos(t), Math.sin(t)],
            w = [p.a * v[0] + p.b * v[1], p.c * v[0] + p.d * v[1]];
          line(x, [P(v), P(w)], K.line, 1);
          dot(x, ...P(v), 3, K.mut);
          dot(x, ...P(w), 3.5, K.acc);
        }
        if (disc >= 0) {
          [(tr + Math.sqrt(disc)) / 2, (tr - Math.sqrt(disc)) / 2].forEach(
            (l, k) => {
              let v =
                Math.abs(p.b) > 1e-9
                  ? [p.b, l - p.a]
                  : Math.abs(p.c) > 1e-9
                    ? [l - p.d, p.c]
                    : k
                      ? [0, 1]
                      : [1, 0];
              const n = Math.hypot(...v) || 1;
              v = [v[0] / n, v[1] / n];
              line(
                x,
                [P([-v[0] * 6, -v[1] * 6]), P([v[0] * 6, v[1] * 6])],
                k ? K.grn : K.cor,
                2.5,
                [6, 4],
              );
            },
          );
        } else
          txt(
            x,
            "Complex eigenvalues: every vector is rotated, none stay on their line.",
            14,
            24,
            K.cor,
            13,
          );
      },
      read: (s, p) => {
        const tr = p.a + p.d,
          D = p.a * p.d - p.b * p.c,
          disc = tr * tr - 4 * D;
        if (disc < 0)
          return [
            ["λ", `${f(tr / 2, 3)} ± ${f(Math.sqrt(-disc) / 2, 3)}i`],
            ["Real eigenvectors", "none"],
            ["Trace", f(tr, 2)],
            ["Determinant", f(D, 2)],
          ];
        const l1 = (tr + Math.sqrt(disc)) / 2,
          l2 = (tr - Math.sqrt(disc)) / 2;
        return [
          ["λ₁", f(l1, 3)],
          ["λ₂", f(l2, 3)],
          ["λ₁ + λ₂ = trace", f(tr, 2)],
          ["λ₁ × λ₂ = det", f(D, 2)],
        ];
      },
    }),
    span: (S) => ({
      c: [
        ["ux", "u: x", -3, 3, 0.5, 2, ""],
        ["uy", "u: y", -3, 3, 0.5, 1, ""],
        ["vx", "v: x", -3, 3, 0.5, -1, ""],
        ["vy", "v: y", -3, 3, 0.5, 2, ""],
        ["s", "Coefficient s", -3, 3, 0.1, 1, ""],
        ["t", "Coefficient t", -3, 3, 0.1, 1, ""],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const P = axesW(x, W, H, K, [-8, 8], [-6, 6]),
          u = [p.ux, p.uy],
          v = [p.vx, p.vy];
        for (let i = -6; i <= 6; i++)
          for (let j = -6; j <= 6; j++) {
            const q = [i * u[0] + j * v[0], i * u[1] + j * v[1]];
            if (Math.abs(q[0]) < 8 && Math.abs(q[1]) < 6)
              dot(x, ...P(q), 2.5, K.line);
          }
        const r = [p.s * u[0] + p.t * v[0], p.s * u[1] + p.t * v[1]];
        arrow(x, ...P([0, 0]), ...P([p.s * u[0], p.s * u[1]]), K.acc, 3);
        arrow(x, ...P([p.s * u[0], p.s * u[1]]), ...P(r), K.cor, 3);
        arrow(x, ...P([0, 0]), ...P(r), K.grn, 4);
        txt(
          x,
          "su + tv",
          ...P([r[0] + 0.6, r[1] + 0.4]),
          K.grn,
          14,
          "left",
          700,
        );
      },
      read: (s, p) => {
        const D = p.ux * p.vy - p.uy * p.vx;
        return [
          [
            "Result",
            `(${f(p.s * p.ux + p.t * p.vx, 2)}, ${f(p.s * p.uy + p.t * p.vy, 2)})`,
          ],
          ["Linearly independent?", Math.abs(D) > 1e-9 ? "yes" : "no"],
          [
            "Span",
            Math.abs(D) > 1e-9
              ? "the whole plane (ℝ²)"
              : p.ux || p.uy || p.vx || p.vy
                ? "a line"
                : "just the origin",
          ],
          [
            "Dimension",
            Math.abs(D) > 1e-9 ? "2" : p.ux || p.uy || p.vx || p.vy ? "1" : "0",
          ],
        ];
      },
    }),
    grad: (S) => {
      const F = [
        (a, b) => [a * a + b * b, 2 * a, 2 * b],
        (a, b) => [a * a - b * b, 2 * a, -2 * b],
        (a, b) => [
          Math.sin(a) * Math.cos(b),
          Math.cos(a) * Math.cos(b),
          -Math.sin(a) * Math.sin(b),
        ],
      ];
      let cv = null;
      return {
        c: [
          [
            "fn",
            "Function",
            "sel",
            ["Bowl: x² + y²", "Saddle: x² − y²", "Hills: sin x · cos y"],
            0,
          ],
          ["px", "Point x", -3, 3, 0.1, 1, ""],
          ["py", "Point y", -3, 3, 0.1, 0.5, ""],
        ],
        draw(x, W, H, s, p, K) {
          const g = F[p.fn],
            gw = Math.ceil(W / 5),
            gh = Math.ceil(H / 5);
          if (typeof document !== "undefined") {
            cv = cv || document.createElement("canvas");
            cv.width = gw;
            cv.height = gh;
            const c2 = cv.getContext("2d"),
              im = c2.createImageData(gw, gh);
            let lo = Infinity,
              hi = -Infinity;
            const vals = [];
            for (let j = 0; j < gh; j++)
              for (let i = 0; i < gw; i++) {
                const v = g(
                  (i / gw - 0.5) * 8,
                  (-(j / gh - 0.5) * 8 * H) / W,
                )[0];
                vals.push(v);
                lo = Math.min(lo, v);
                hi = Math.max(hi, v);
              }
            vals.forEach((v, k) => {
              const t = (v - lo) / (hi - lo || 1),
                band = Math.floor(t * 12) % 2;
              im.data[k * 4] = 40 + t * 200;
              im.data[k * 4 + 1] = 70 + (1 - Math.abs(t - 0.5) * 2) * 120;
              im.data[k * 4 + 2] = 240 - t * 190;
              im.data[k * 4 + 3] = band ? 200 : 235;
            });
            c2.putImageData(im, 0, 0);
            x.imageSmoothingEnabled = true;
            x.drawImage(cv, 0, 0, W, H);
          } else {
            x.fillStyle = K.bg;
            x.fillRect(0, 0, W, H);
          }
          const X = (a) => (a / 8 + 0.5) * W,
            Y = (b) => (-b / ((8 * H) / W) + 0.5) * H,
            v = g(p.px, p.py);
          dot(x, X(p.px), Y(p.py), 7, "#fff");
          arrow(
            x,
            X(p.px),
            Y(p.py),
            X(p.px + v[1] * 0.5),
            Y(p.py + v[2] * 0.5),
            "#111",
            3.5,
          );
          txt(
            x,
            "∇f",
            X(p.px + v[1] * 0.5) + 6,
            Y(p.py + v[2] * 0.5),
            "#111",
            14,
            "left",
            700,
          );
        },
        read: (s, p) => {
          const v = F[p.fn](p.px, p.py);
          return [
            ["f(x, y)", f(v[0], 3)],
            ["∂f/∂x", f(v[1], 3)],
            ["∂f/∂y", f(v[2], 3)],
            ["|∇f| (steepest slope)", f(Math.hypot(v[1], v[2]), 3)],
          ];
        },
      };
    },
    complex: (S) => ({
      c: [
        ["r", "Modulus r", 0.5, 1.5, 0.01, 1.05, ""],
        ["th", "Argument θ", 0, 180, 1, 30, "°"],
        ["n", "Powers shown", 1, 24, 1, 12, ""],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const P = axesW(x, W, H, K, [-3, 3], [-2.2, 2.2]);
        x.beginPath();
        x.arc(...P([0, 0]), P.s, 0, TAU);
        x.strokeStyle = K.mut;
        x.setLineDash([4, 4]);
        x.stroke();
        x.setLineDash([]);
        const pts = [];
        for (let k = 1; k <= p.n; k++) {
          const m = p.r ** k,
            a = k * p.th * R2;
          pts.push([m * Math.cos(a), m * Math.sin(a)]);
        }
        line(x, [[...P([0, 0])], ...pts.map(P)], K.line, 1.5);
        pts.forEach((q, k) => {
          dot(x, ...P(q), k ? 4 : 7, k ? K.acc : K.cor);
        });
        txt(
          x,
          "z",
          ...P([pts[0][0] + 0.12, pts[0][1] + 0.12]),
          K.cor,
          15,
          "left",
          700,
        );
        txt(x, "Re", W - 24, P([0, 0])[1] - 6, K.mut, 12);
        txt(x, "Im", P([0, 0])[0] + 6, 16, K.mut, 12);
      },
      read: (s, p) => {
        const a = p.r * Math.cos(p.th * R2),
          b = p.r * Math.sin(p.th * R2);
        return [
          ["z", `${f(a, 3)} ${b < 0 ? "−" : "+"} ${f(Math.abs(b), 3)}i`],
          ["|zⁿ| = rⁿ", sig(p.r ** p.n, 4)],
          ["arg(zⁿ) = nθ", ((p.n * p.th) % 360) + "°"],
          [
            "Spiral",
            p.r > 1
              ? "outward"
              : p.r < 1
                ? "inward"
                : "stays on the unit circle",
          ],
        ];
      },
    }),
    lp: (S) => ({
      c: [
        ["a", "Profit per unit of x", 0, 10, 0.5, 3, ""],
        ["b", "Profit per unit of y", 0, 10, 0.5, 4, ""],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const P = axesW(x, W, H, K, [-1, 10], [-1, 9]),
          V = [
            [0, 0],
            [6, 0],
            [4, 4],
            [3, 5],
            [0, 6],
          ];
        poly(x, V.map(P), K.acc + "44", K.acc, 2);
        [
          [[0, 8], [8, 0], "x + y ≤ 8"],
          [[3, 6], [6, 0], "2x + y ≤ 12"],
          [[0, 6], [9, 3], "x + 3y ≤ 18"],
        ].forEach(([a, b, l]) => {
          line(x, [P(a), P(b)], K.mut, 1.5);
          txt(x, l, ...P(b).map((v, i) => v + (i ? -8 : 4)), K.mut, 11);
        });
        let best = V[0],
          bv = -1;
        V.forEach((q) => {
          const v = p.a * q[0] + p.b * q[1];
          if (v > bv) {
            bv = v;
            best = q;
          }
        });
        V.forEach((q) => dot(x, ...P(q), 5, K.ink));
        if (p.a || p.b) {
          const pts = [];
          for (let t = -2; t <= 12; t += 14) {
            const X = p.b ? t : bv / p.a,
              Y = p.b ? (bv - p.a * t) / p.b : t;
            pts.push([X, Y]);
          }
          line(x, pts.map(P), K.cor, 2.5, [6, 4]);
        }
        dot(x, ...P(best), 9, K.cor);
      },
      read: (s, p) => {
        const V = [
          [0, 0],
          [6, 0],
          [4, 4],
          [3, 5],
          [0, 6],
        ];
        let best = V[0],
          bv = -1;
        V.forEach((q) => {
          const v = p.a * q[0] + p.b * q[1];
          if (v > bv) {
            bv = v;
            best = q;
          }
        });
        return [
          ["Best corner", `(${best[0]}, ${best[1]})`],
          ["Maximum profit", f(bv, 1)],
          ["Objective", `P = ${p.a}x + ${p.b}y`],
          ["Corners checked", "5"],
        ];
      },
    }),
    arm: (S) => ({
      c: [
        ["t1", "Shoulder angle", 0, 180, 1, 45, "°"],
        ["t2", "Elbow angle", -150, 150, 1, -60, "°"],
        ["L1", "Upper arm length", 0.5, 2, 0.1, 1.2, "m"],
        ["L2", "Forearm length", 0.5, 2, 0.1, 1, "m"],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const P = axesW(x, W, H, K, [-4.2, 4.2], [-0.6, 4.2]),
          a = p.t1 * R2,
          b = a + p.t2 * R2,
          J = [p.L1 * Math.cos(a), p.L1 * Math.sin(a)],
          E = [J[0] + p.L2 * Math.cos(b), J[1] + p.L2 * Math.sin(b)];
        x.beginPath();
        x.arc(...P([0, 0]), (p.L1 + p.L2) * P.s, PI, TAU);
        x.strokeStyle = K.mut;
        x.setLineDash([4, 4]);
        x.stroke();
        x.setLineDash([]);
        x.fillStyle = K.ink;
        const o = P([0, 0]);
        x.fillRect(o[0] - 24, o[1], 48, 14);
        line(x, [P([0, 0]), P(J)], K.acc, 12);
        line(x, [P(J), P(E)], K.cor, 10);
        dot(x, ...P([0, 0]), 9, K.ink);
        dot(x, ...P(J), 8, K.ink);
        dot(x, ...P(E), 7, K.yel);
      },
      read: (s, p) => {
        const a = p.t1 * R2,
          b = a + p.t2 * R2,
          E = [
            p.L1 * Math.cos(a) + p.L2 * Math.cos(b),
            p.L1 * Math.sin(a) + p.L2 * Math.sin(b),
          ];
        return [
          ["Gripper x", f(E[0], 2) + " m"],
          ["Gripper y", f(E[1], 2) + " m"],
          ["Distance from base", f(Math.hypot(...E), 2) + " m"],
          ["Max reach", f(p.L1 + p.L2, 2) + " m"],
        ];
      },
    }),
  };
  OB.E.vec = mode(VEC);
})();

/* OpenBench simulation engines, part 2: part, mech, ray, wave, field, orbit, atom, circ, gene */
(function () {
  const OB = window.OB,
    {
      TAU,
      R2,
      PI,
      sig,
      f,
      clamp,
      rnd,
      gauss,
      grid,
      txt,
      fit,
      wrap,
      nice,
      rr,
      dot,
      line,
      poly,
      arrow,
      box,
      legend,
    } = OB.H,
    mode = OB.mode;
  const {
    tone,
    sphere,
    shadow,
    block,
    woodFill,
    floor,
    metalRect,
    coil,
    brass,
    liquid,
    glass,
    beam,
    isDark,
  } = OB.H;
  const BX = (W, H) => ({ x: 16, y: 16, w: W - 32, h: H - 46 });
  function bounce(q, x0, x1, y0, y1) {
    if (q.x < x0) {
      q.x = 2 * x0 - q.x;
      q.vx = Math.abs(q.vx);
    }
    if (q.x > x1) {
      q.x = 2 * x1 - q.x;
      q.vx = -Math.abs(q.vx);
    }
    if (q.y < y0) {
      q.y = 2 * y0 - q.y;
      q.vy = Math.abs(q.vy);
    }
    if (q.y > y1) {
      q.y = 2 * y1 - q.y;
      q.vy = -Math.abs(q.vy);
    }
  }
  const mk = (x, y, k) => {
    const a = Math.random() * TAU,
      s = 0.6 + Math.random() * 0.8;
    return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, k };
  };
  function frame(x, b, K) {
    x.save();
    x.fillStyle = isDark(K) ? "rgba(150,190,230,.05)" : "rgba(220,236,248,.35)";
    x.fillRect(b.x, b.y, b.w, b.h);
    const t = 5;
    x.lineWidth = t;
    rr(x, b.x - t / 2, b.y - t / 2, b.w + t, b.h + t, 6);
    x.strokeStyle = "rgba(120,150,175,.55)";
    x.stroke();
    x.lineWidth = 1.5;
    x.strokeStyle = "rgba(255,255,255,.85)";
    rr(x, b.x - 1, b.y - 1, b.w + 2, b.h + 2, 5);
    x.stroke();
    x.fillStyle = "rgba(255,255,255,.35)";
    x.fillRect(b.x + 6, b.y + 6, Math.max(2, b.w * 0.012), b.h - 12);
    x.fillRect(b.x + 6, b.y + 6, b.w - 12, 2);
    x.restore();
    x.lineWidth = 1;
  }
  function mini(x, X, Y, w, h, series, cols, K, ymax) {
    x.fillStyle = K.bg;
    x.fillRect(X, Y, w, h);
    x.strokeStyle = K.line;
    x.strokeRect(X, Y, w, h);
    const n = Math.max(2, ...series.map((s) => s.length));
    series.forEach((s, k) => {
      x.strokeStyle = cols[k];
      x.lineWidth = 2;
      x.beginPath();
      s.forEach((v, i) => {
        const px = X + (i / (n - 1)) * w,
          py = Y + h - clamp(v / ymax, 0, 1) * h;
        i ? x.lineTo(px, py) : x.moveTo(px, py);
      });
      x.stroke();
    });
    x.lineWidth = 1;
  }

  /* ---------- part: particle models ---------- */
  const PART = {
    diffuse: (S) => ({
      c: [
        ["T", "Temperature", 100, 600, 10, 300, "K"],
        ["N", "Particles", 20, 300, 10, 120, ""],
        ["bar", "Barrier", "sel", ["In place", "Removed"], 1],
      ],
      init(p) {
        const q = [];
        for (let i = 0; i < p.N; i++) {
          const k = i % 2;
          q.push(mk(k ? rnd(0.52, 1) : rnd(0, 0.48), Math.random(), k));
        }
        return { q, t: 0 };
      },
      step(s, p, dt) {
        const sp = 0.25 * Math.sqrt(p.T / 300);
        s.t += dt;
        s.q.forEach((q) => {
          const ox = q.x;
          q.x += q.vx * sp * dt;
          q.y += q.vy * sp * dt * 1.5;
          bounce(q, 0, 1, 0, 1);
          if (p.bar === 0 && (ox - 0.5) * (q.x - 0.5) < 0) {
            q.x = ox;
            q.vx *= -1;
          }
        });
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const b = BX(W, H);
        frame(x, b, K);
        if (p.bar === 0)
          line(
            x,
            [
              [b.x + b.w / 2, b.y],
              [b.x + b.w / 2, b.y + b.h],
            ],
            K.ink,
            3,
          );
        s.q.forEach((q) =>
          dot(x, b.x + q.x * b.w, b.y + q.y * b.h, 3.5, q.k ? K.acc : K.cor),
        );
      },
      read(s) {
        const r = s.q.filter((q) => q.k === 0),
          bl = s.q.filter((q) => q.k === 1),
          rR = r.filter((q) => q.x > 0.5).length,
          bL = bl.filter((q) => q.x < 0.5).length;
        return [
          ["Red on the right", rR + " / " + r.length],
          ["Blue on the left", bL + " / " + bl.length],
          [
            "Mixing",
            Math.round(clamp((rR + bL) / (s.q.length / 2), 0, 1) * 100) + "%",
          ],
          ["Time", f(s.t, 1) + " s"],
        ];
      },
    }),
    osmosis: (S) => ({
      c: [
        ["sL", "Solute particles on the left", 0, 40, 1, 5, ""],
        ["sR", "Solute particles on the right", 0, 40, 1, 25, ""],
      ],
      init(p) {
        const w = [],
          so = [];
        for (let i = 0; i < 160; i++)
          w.push(mk(i % 2 ? rnd(0.52, 1) : rnd(0, 0.48), Math.random(), 0));
        for (let i = 0; i < p.sL; i++)
          so.push(mk(rnd(0.02, 0.46), Math.random(), 1));
        for (let i = 0; i < p.sR; i++)
          so.push(mk(rnd(0.54, 0.98), Math.random(), 2));
        return { w, so, t: 0 };
      },
      step(s, p, dt) {
        s.t += dt;
        s.w.forEach((q) => {
          const ox = q.x;
          q.x += q.vx * 0.3 * dt;
          q.y += q.vy * 0.3 * dt * 1.5;
          bounce(q, 0, 1, 0, 1);
          if ((ox - 0.5) * (q.x - 0.5) < 0) {
            const n = ox < 0.5 ? p.sL : p.sR;
            if (Math.random() > clamp(1 - 0.022 * n, 0.12, 1)) {
              q.x = ox;
              q.vx *= -1;
            }
          }
        });
        s.so.forEach((q) => {
          q.x += q.vx * 0.12 * dt;
          q.y += q.vy * 0.12 * dt * 1.5;
          q.k === 1 ? bounce(q, 0, 0.48, 0, 1) : bounce(q, 0.52, 1, 0, 1);
        });
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const b = BX(W, H),
          nL = s.w.filter((q) => q.x < 0.5).length,
          nR = 160 - nL;
        [
          [0, nL],
          [1, nR],
        ].forEach(([i, n]) => {
          const h = b.h * clamp((n / 160) * 1.6, 0.1, 1);
          x.fillStyle = K.acc;
          x.globalAlpha = 0.12;
          x.fillRect(b.x + (i * b.w) / 2, b.y + b.h - h, b.w / 2, h);
          x.globalAlpha = 1;
        });
        frame(x, b, K);
        x.setLineDash([6, 5]);
        line(
          x,
          [
            [b.x + b.w / 2, b.y],
            [b.x + b.w / 2, b.y + b.h],
          ],
          K.ink,
          2,
          [6, 5],
        );
        s.w.forEach((q) =>
          dot(x, b.x + q.x * b.w, b.y + q.y * b.h, 2.5, K.acc),
        );
        s.so.forEach((q) => dot(x, b.x + q.x * b.w, b.y + q.y * b.h, 7, K.cor));
        txt(
          x,
          "Partially permeable membrane",
          W / 2,
          H - 10,
          K.mut,
          12,
          "center",
        );
      },
      read(s, p) {
        const nL = s.w.filter((q) => q.x < 0.5).length;
        return [
          ["Water on the left", String(nL)],
          ["Water on the right", String(160 - nL)],
          [
            "Net flow",
            Math.abs(nL - 80) < 6
              ? "roughly balanced"
              : nL < 80
                ? "into the right side"
                : "into the left side",
          ],
          ["Time", f(s.t, 1) + " s"],
        ];
      },
    }),
    states: (S) => ({
      c: [["T", "Temperature", -50, 250, 1, 20, "°C"]],
      keep: true,
      init() {
        const q = [];
        for (let i = 0; i < 64; i++) {
          const lx = 0.3 + (i % 8) * 0.057,
            ly = 0.6 + Math.floor(i / 8) * 0.05;
          q.push({ ...mk(lx, ly, 0), lx, ly });
        }
        return { q };
      },
      step(s, p, dt) {
        const T = p.T,
          st = T < 0 ? 0 : T < 100 ? 1 : 2;
        s.q.forEach((q) => {
          if (st === 0) {
            const j = 0.004 + ((T + 50) / 50) * 0.004;
            q.x += (q.lx - q.x) * 0.3 + rnd(-j, j);
            q.y += (q.ly - q.y) * 0.3 + rnd(-j, j);
            q.vx = rnd(-1, 1);
            q.vy = rnd(-1, 1);
          } else {
            const sp =
              st === 1
                ? 0.12 * (1 + T / 100)
                : 0.5 * Math.sqrt((T + 273) / 373);
            if (st === 1) q.vy += 1.2 * dt;
            const n = Math.hypot(q.vx, q.vy) || 1;
            q.vx = q.vx / n;
            q.vy = q.vy / n;
            q.x += q.vx * sp * dt;
            q.y += q.vy * sp * dt;
            bounce(q, 0, 1, st === 1 ? 0.45 : 0, 1);
          }
        });
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const b = BX(W, H);
        frame(x, b, K);
        const st = p.T < 0 ? 0 : p.T < 100 ? 1 : 2;
        s.q.forEach((q) =>
          dot(
            x,
            b.x + q.x * b.w,
            b.y + q.y * b.h,
            5,
            [K.acc, K.grn, K.cor][st],
          ),
        );
        txt(
          x,
          ["Solid (ice)", "Liquid (water)", "Gas (steam)"][st],
          b.x + 10,
          b.y + 22,
          K.ink,
          16,
          "left",
          700,
        );
      },
      read: (s, p) => {
        const st = p.T < 0 ? 0 : p.T < 100 ? 1 : 2;
        return [
          ["State", ["solid", "liquid", "gas"][st]],
          ["Temperature", p.T + 273 + " K"],
          [
            "Particles",
            [
              "vibrate in fixed positions",
              "slide past each other",
              "move fast and freely",
            ][st],
          ],
          [
            "Next change",
            ["melts at 0 °C", "boils at 100 °C", "condenses below 100 °C"][st],
          ],
        ];
      },
    }),
    react: (S) => ({
      c: [
        ["T", "Temperature", 200, 600, 10, 300, "K"],
        ["Ea", "Activation energy", 10, 80, 1, 40, "kJ/mol"],
        ["N", "Particles of each reactant", 10, 80, 5, 40, ""],
        ["cat", "Catalyst", "sel", ["None", "Added"], 0],
      ],
      init(p) {
        const q = [];
        for (let i = 0; i < p.N * 2; i++)
          q.push({
            ...mk(Math.random(), Math.random(), i % 2),
            cd: 0,
            dead: false,
          });
        return { q, t: 0, made: 0, ev: [], hits: 0, succ: 0 };
      },
      step(s, p, dt) {
        const sp = 0.3 * Math.sqrt(p.T / 300),
          Ea = p.cat ? p.Ea * 0.5 : p.Ea,
          pr = Math.exp(-Ea / (0.05 * p.T));
        s.t += dt;
        const L = s.q.filter((q) => !q.dead);
        L.forEach((q) => {
          q.x += q.vx * sp * dt;
          q.y += q.vy * sp * dt * 1.5;
          bounce(q, 0, 1, 0, 1);
          q.cd = Math.max(0, q.cd - dt);
        });
        for (let i = 0; i < L.length; i++) {
          const a = L[i];
          if (a.k !== 0 || a.cd > 0 || a.dead) continue;
          for (let j = 0; j < L.length; j++) {
            const b = L[j];
            if (b.k !== 1 || b.dead || b.cd > 0) continue;
            if (Math.abs(a.x - b.x) < 0.025 && Math.abs(a.y - b.y) < 0.035) {
              s.hits++;
              a.cd = b.cd = 0.3;
              if (Math.random() < pr) {
                a.k = 2;
                b.dead = true;
                s.made++;
                s.succ++;
                s.ev.push(s.t);
              }
              break;
            }
          }
        }
        s.ev = s.ev.filter((t) => t > s.t - 2);
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const b = BX(W, H);
        frame(x, b, K);
        s.q.forEach((q) => {
          if (!q.dead)
            dot(
              x,
              b.x + q.x * b.w,
              b.y + q.y * b.h,
              q.k === 2 ? 6 : 4,
              [K.acc, K.cor, K.grn][q.k],
            );
        });
        txt(
          x,
          "Blue + coral → green product",
          W / 2,
          H - 10,
          K.mut,
          12,
          "center",
        );
      },
      read: (s, p) => [
        ["Reactant left", String(s.q.filter((q) => q.k === 0).length)],
        ["Product formed", String(s.made)],
        ["Rate now", f(s.ev.length / 2, 1) + " per s"],
        [
          "Successful collisions",
          s.hits ? Math.round((100 * s.succ) / s.hits) + "%" : "—",
        ],
      ],
    }),
    equil: (S) => {
      const R = (p) =>
        S.m2 ? [1, 0.5 * Math.exp((p.T - 300) / 50)] : [p.kf, p.kb];
      return {
        c: S.m2
          ? [["T", "Temperature", 250, 450, 5, 300, "K"]]
          : [
              ["kf", "Forward rate (A → B)", 0.1, 2, 0.05, 1, ""],
              ["kb", "Backward rate (B → A)", 0.1, 2, 0.05, 0.5, ""],
            ],
        keep: !!S.m2,
        init() {
          const q = [];
          for (let i = 0; i < 120; i++)
            q.push(mk(Math.random(), Math.random(), 0));
          return { q, hb: [], t: 0 };
        },
        step(s, p, dt) {
          const [kf, kb] = R(p);
          s.t += dt;
          s.q.forEach((q) => {
            q.x += q.vx * 0.25 * dt;
            q.y += q.vy * 0.25 * dt * 1.5;
            bounce(q, 0, 1, 0, 1);
            if (Math.random() < (q.k ? kb : kf) * dt * 0.5) q.k = 1 - q.k;
          });
          if (Math.floor(s.t * 10) > s.hb.length) {
            s.hb.push(s.q.filter((q) => q.k).length);
            if (s.hb.length > 300) s.hb.shift();
          }
        },
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const b = { x: 16, y: 16, w: W - 32, h: (H - 46) * 0.72 };
          frame(x, b, K);
          s.q.forEach((q) =>
            dot(x, b.x + q.x * b.w, b.y + q.y * b.h, 4, q.k ? K.cor : K.acc),
          );
          mini(
            x,
            16,
            b.y + b.h + 8,
            W - 32,
            H - 46 - b.h - 8,
            [s.hb, s.hb.map((v) => 120 - v)],
            [K.cor, K.acc],
            K,
            120,
          );
        },
        read(s, p) {
          const b = s.q.filter((q) => q.k).length,
            [kf, kb] = R(p);
          return [
            ["A (blue)", String(120 - b)],
            ["B (coral)", String(b)],
            ["B ÷ A", f(b / Math.max(1, 120 - b), 2)],
            ["Expected K = kf ÷ kb", f(kf / kb, 2)],
          ];
        },
      };
    },
    decay: (S) => ({
      c: [
        ["N", "Nuclei", 100, 900, 50, 400, ""],
        ["hl", "Half-life", 1, 10, 0.5, 3, "s"],
      ],
      init: (p) => ({ d: new Uint8Array(p.N), t: 0, h: [p.N], hold: 0 }),
      step(s, p, dt) {
        const left = s.d.reduce((a, v) => a + (v ? 0 : 1), 0);
        if (left < p.N * 0.02) {
          s.hold += dt;
          if (s.hold > 2) {
            s.d.fill(0);
            s.t = 0;
            s.h = [p.N];
            s.hold = 0;
          }
          return;
        }
        s.t += dt;
        const pr = 1 - 2 ** (-dt / p.hl);
        for (let i = 0; i < s.d.length; i++)
          if (!s.d[i] && Math.random() < pr) s.d[i] = 1;
        if (Math.floor(s.t * 5) >= s.h.length)
          s.h.push(s.d.reduce((a, v) => a + (v ? 0 : 1), 0));
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const gh = H * 0.66,
          n = p.N,
          cols = Math.ceil(Math.sqrt((n * (W - 32)) / gh)),
          rows = Math.ceil(n / cols),
          cw = (W - 32) / cols,
          ch = gh / rows;
        for (let i = 0; i < n; i++)
          dot(
            x,
            16 + ((i % cols) + 0.5) * cw,
            10 + (Math.floor(i / cols) + 0.5) * ch,
            Math.min(cw, ch) * 0.32,
            s.d[i] ? K.line : K.acc,
          );
        const ex = [];
        for (let i = 0; i < s.h.length; i++)
          ex.push(n * 2 ** (-(i / 5) / p.hl));
        mini(
          x,
          16,
          gh + 18,
          W - 32,
          H - gh - 30,
          [ex, s.h],
          [K.yel, K.cor],
          K,
          n,
        );
      },
      read(s, p) {
        const left = s.d.reduce((a, v) => a + (v ? 0 : 1), 0);
        return [
          ["Undecayed", String(left)],
          ["Half-lives passed", f(s.t / p.hl, 2)],
          ["Expected", f(p.N * 2 ** (-s.t / p.hl), 0)],
          ["Time", f(s.t, 1) + " s"],
        ];
      },
    }),
    brown: (S) => ({
      c: [
        ["T", "Temperature", 100, 600, 10, 300, "K"],
        ["m", "Pollen grain size", 1, 5, 0.5, 3, ""],
      ],
      init(p) {
        const q = [];
        for (let i = 0; i < 150; i++)
          q.push(mk(Math.random(), Math.random(), 0));
        return {
          q,
          B: { x: 0.5, y: 0.5, vx: 0, vy: 0 },
          tr: [[0.5, 0.5]],
          t: 0,
        };
      },
      step(s, p, dt) {
        const sp = 0.4 * Math.sqrt(p.T / 300),
          R = 0.012 * p.m,
          M = p.m ** 3 * 4,
          B = s.B;
        s.t += dt;
        s.q.forEach((q) => {
          q.x += q.vx * sp * dt;
          q.y += q.vy * sp * dt * 1.5;
          bounce(q, 0, 1, 0, 1);
          const dx = q.x - B.x,
            dy = (q.y - B.y) * 0.67,
            d = Math.hypot(dx, dy);
          if (d < R) {
            const nx = dx / d,
              ny = dy / d,
              vn = q.vx * nx + q.vy * ny;
            if (vn < 0) {
              q.vx -= 2 * vn * nx;
              q.vy -= 2 * vn * ny;
              B.vx += (vn * nx * 2) / M;
              B.vy += (vn * ny * 2) / M;
            }
          }
        });
        B.x += B.vx * dt * sp;
        B.y += B.vy * dt * sp * 1.5;
        B.vx *= 0.98;
        B.vy *= 0.98;
        bounce(B, 0.05, 0.95, 0.05, 0.95);
        s.tr.push([B.x, B.y]);
        if (s.tr.length > 600) s.tr.shift();
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const b = BX(W, H);
        frame(x, b, K);
        s.q.forEach((q) => dot(x, b.x + q.x * b.w, b.y + q.y * b.h, 2, K.mut));
        line(
          x,
          s.tr.map((t) => [b.x + t[0] * b.w, b.y + t[1] * b.h]),
          K.cor,
          1.5,
        );
        dot(x, b.x + s.B.x * b.w, b.y + s.B.y * b.h, 0.012 * p.m * b.w, K.yel);
      },
      read: (s) => [
        [
          "Distance moved",
          f(Math.hypot(s.B.x - 0.5, s.B.y - 0.5) * 100, 1) + " units",
        ],
        ["Time", f(s.t, 1) + " s"],
        ["Collisions per second", "thousands (in reality, trillions)"],
        ["Path", "random walk"],
      ],
    }),
    conduct: (S) => {
      const KM = [1, 0.3, 0.05, 0.015],
        NM = ["Copper", "Steel", "Glass", "Wood"];
      return {
        c: [
          ["mat", "Material", "sel", NM, 0],
          ["Th", "Hot end temperature", 50, 500, 10, 300, "°C"],
        ],
        init: () => ({ e: Array(70).fill(20), t: 0 }),
        step(s, p, dt) {
          s.t += dt;
          const k = KM[p.mat],
            n = 10;
          for (let r = 0; r < n; r++) {
            const e = s.e.slice();
            for (let i = 0; i < 70; i++) {
              const c = i % 14,
                rw = Math.floor(i / 14);
              if (c === 0) {
                e[i] = p.Th;
                continue;
              }
              const nb = [
                i - 1,
                c < 13 ? i + 1 : i,
                rw > 0 ? i - 14 : i,
                rw < 4 ? i + 14 : i,
              ].map((j) => s.e[j]);
              e[i] =
                s.e[i] +
                ((k * dt * 8) / n) *
                  (nb.reduce((a, b) => a + b, 0) / 4 - s.e[i]) *
                  4;
              if (c === 13) e[i] -= (e[i] - 20) * 0.02 * dt;
            }
            s.e = e;
          }
        },
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const cw = (W - 60) / 14,
            ch = (H - 70) / 5;
          x.fillStyle = K.cor;
          x.fillRect(10, 24, 22, H - 70);
          txt(x, "heat", 21, H - 30, K.cor, 11, "center");
          for (let i = 0; i < 70; i++) {
            const c = i % 14,
              r = Math.floor(i / 14),
              t = clamp((s.e[i] - 20) / (500 - 20), 0, 1),
              j = t * cw * 0.18;
            dot(
              x,
              44 + (c + 0.5) * cw + rnd(-j, j),
              24 + (r + 0.5) * ch + rnd(-j, j),
              Math.min(cw, ch) * 0.32,
              `hsl(${220 - t * 220} 80% 55%)`,
            );
          }
          txt(x, NM[p.mat] + " bar", 44, H - 12, K.mut, 12);
        },
        read(s, p) {
          const far = s.e.filter((_, i) => i % 14 === 13),
            mid = s.e.filter((_, i) => i % 14 === 7);
          return [
            ["Far end", f(far.reduce((a, b) => a + b, 0) / 5, 0) + " °C"],
            ["Middle", f(mid.reduce((a, b) => a + b, 0) / 5, 0) + " °C"],
            ["Relative conductivity", String(KM[p.mat])],
            ["Time", f(s.t, 1) + " s"],
          ];
        },
      };
    },
    convect: (S) => ({
      c: [["Q", "Heater power", 0, 10, 0.5, 5, ""]],
      init() {
        const q = [];
        for (let i = 0; i < 140; i++)
          q.push({ ...mk(Math.random(), Math.random(), 0), T: 0.3 });
        return { q, t: 0 };
      },
      step(s, p, dt) {
        s.t += dt;
        s.q.forEach((q) => {
          if (q.y > 0.88 && Math.abs(q.x - 0.5) < 0.18)
            q.T = Math.min(1, q.T + p.Q * dt * 0.12);
          if (q.y < 0.12) q.T = Math.max(0, q.T - dt * 0.4);
          q.vy -= (q.T - 0.35) * 1.6 * dt * (p.Q > 0 ? 1 : 0);
          q.vx += rnd(-0.4, 0.4) * dt;
          q.vx *= 0.99;
          q.vy *= 0.99;
          q.x += q.vx * 0.15 * dt;
          q.y += q.vy * 0.15 * dt;
          bounce(q, 0, 1, 0, 1);
        });
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const b = BX(W, H);
        frame(x, b, K);
        x.fillStyle = K.cor;
        x.globalAlpha = 0.2 + p.Q / 12;
        x.fillRect(b.x + b.w * 0.32, b.y + b.h - 6, b.w * 0.36, 6);
        x.globalAlpha = 1;
        s.q.forEach((q) =>
          dot(
            x,
            b.x + q.x * b.w,
            b.y + q.y * b.h,
            4,
            `hsl(${220 - q.T * 220} 80% 55%)`,
          ),
        );
        txt(x, "heater", W / 2, H - 10, K.cor, 12, "center");
      },
      read(s) {
        const up = s.q.filter((q) => q.vy < -0.05).length,
          av = s.q.reduce((a, q) => a + q.T, 0) / s.q.length;
        return [
          ["Rising particles", String(up)],
          ["Average warmth", f(av * 100, 0) + "%"],
          ["Hot fluid", "less dense, so it rises"],
          ["Time", f(s.t, 1) + " s"],
        ];
      },
    }),
    chrom: (S) => {
      const INK = [
        [
          ["yellow", 0.85, 0.4, "#f2b705"],
          ["red", 0.6, 0.55, "#e8452a"],
          ["blue", 0.3, 0.8, "#2b3cff"],
        ],
        [
          ["yellow", 0.75, 0.5, "#f2b705"],
          ["blue", 0.35, 0.7, "#2b3cff"],
        ],
        [
          ["red", 0.6, 0.55, "#e8452a"],
          ["purple", 0.45, 0.3, "#8a4dff"],
          ["blue", 0.3, 0.8, "#2b3cff"],
        ],
      ];
      return {
        c: [
          [
            "ink",
            "Sample",
            "sel",
            ["Black ink", "Green food colouring", "Unknown sample"],
            0,
          ],
          ["sol", "Solvent", "sel", ["Water", "Ethanol"], 0],
        ],
        init: () => ({ t: 0 }),
        step(s, p, dt) {
          s.t = Math.min(8, s.t + dt);
        },
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const pw = Math.min(220, W * 0.5),
            px = W / 2 - pw / 2,
            py = 16,
            ph = H - 40,
            base = py + ph * 0.88,
            front = base - ph * 0.82 * (s.t / 8);
          x.fillStyle = "#fdfcf7";
          x.fillRect(px, py, pw, ph);
          x.strokeStyle = K.line;
          x.strokeRect(px, py, pw, ph);
          x.fillStyle = "rgba(120,160,255,.25)";
          x.fillRect(px, front, pw, base - front + ph * 0.12);
          line(
            x,
            [
              [px, base],
              [px + pw, base],
            ],
            "#555",
            1.5,
          );
          line(
            x,
            [
              [px, front],
              [px + pw, front],
            ],
            K.acc,
            1.5,
            [4, 3],
          );
          INK[p.ink].forEach((d, i) => {
            const rf = d[1 + p.sol],
              y = base - (base - front) * rf;
            x.fillStyle = d[3];
            x.globalAlpha = 0.85;
            x.beginPath();
            x.ellipse(W / 2, y, 12, 8, 0, 0, TAU);
            x.fill();
            x.globalAlpha = 1;
          });
          txt(x, "solvent front", px + pw + 6, front + 4, K.mut, 11);
          txt(x, "start line (pencil)", px + pw + 6, base + 4, K.mut, 11);
        },
        read(s, p) {
          return [
            ["Spots", String(INK[p.ink].length)],
            ...INK[p.ink]
              .slice(0, 3)
              .map((d) => [
                d[0] + " Rf",
                s.t > 7.9 ? f(d[1 + p.sol], 2) : "running…",
              ]),
          ];
        },
      };
    },
    moth: (S) => ({
      c: [
        [
          "bark",
          "Tree bark",
          "sel",
          ["Pale (clean air)", "Dark (polluted air)"],
          1,
        ],
        ["pred", "Bird predation", 0, 0.6, 0.05, 0.3, ""],
      ],
      init() {
        const m = [];
        for (let i = 0; i < 100; i++)
          m.push({ d: i < 10, x: Math.random(), y: Math.random() });
        return { m, g: 0, t: 0, h: [10] };
      },
      step(s, p, dt) {
        s.t += dt;
        if (s.t < 1.2) return;
        s.t = 0;
        s.g++;
        const surv = s.m.filter(
          (q) => Math.random() > p.pred * (q.d === (p.bark === 1) ? 0.2 : 1),
        );
        const par = surv.length ? surv : s.m;
        s.m = [...Array(100)].map(() => {
          const a = par[Math.floor(Math.random() * par.length)];
          return {
            d: Math.random() < 0.01 ? !a.d : a.d,
            x: Math.random(),
            y: Math.random(),
          };
        });
        s.h.push(s.m.filter((q) => q.d).length);
        if (s.h.length > 80) s.h.shift();
      },
      draw(x, W, H, s, p, K) {
        const th = H * 0.68;
        x.fillStyle = p.bark ? "#3b3530" : "#d9d2c3";
        x.fillRect(0, 0, W, th);
        for (let i = 0; i < 12; i++) {
          x.strokeStyle = p.bark ? "#2a2521" : "#c4bba8";
          x.lineWidth = 3;
          x.beginPath();
          x.moveTo((i * W) / 12 + rnd(-4, 4), 0);
          x.lineTo((i * W) / 12 + 10, th);
          x.stroke();
        }
        x.lineWidth = 1;
        s.m.forEach((q) => {
          const X = 12 + q.x * (W - 24),
            Y = 10 + q.y * (th - 20);
          x.fillStyle = q.d ? "#2b2724" : "#e7e1d2";
          x.beginPath();
          x.ellipse(X - 5, Y, 6, 4, -0.4, 0, TAU);
          x.ellipse(X + 5, Y, 6, 4, 0.4, 0, TAU);
          x.fill();
        });
        x.fillStyle = K.bg;
        x.fillRect(0, th, W, H - th);
        mini(x, 16, th + 8, W - 32, H - th - 16, [s.h], [K.cor], K, 100);
        txt(x, "dark moths %", 22, th + 22, K.mut, 11);
      },
      read: (s, p) => {
        const d = s.m.filter((q) => q.d).length;
        return [
          ["Generation", String(s.g)],
          ["Dark moths", d + "%"],
          ["Pale moths", 100 - d + "%"],
          ["Better camouflaged", p.bark ? "dark" : "pale"],
        ];
      },
    }),
    trop: (S) => ({
      c: [
        [
          "src",
          "Stimulus",
          "sel",
          [
            "Light from one side (shoot)",
            "Gravity (root of a seedling on its side)",
          ],
          0,
        ],
        ["ang", "Light direction", -80, 80, 5, 60, "°"],
      ],
      init: () => ({ b: 0, t: 0 }),
      step(s, p, dt) {
        s.t += dt;
        const tg = p.src ? 80 : p.ang * 0.8;
        s.b += (tg - s.b) * dt * 0.25;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const gx = W / 2,
          gy = H * 0.62;
        x.fillStyle = "#8a6a4a";
        x.fillRect(0, gy, W, H - gy);
        const b = s.b * R2;
        if (!p.src) {
          const L = H * 0.45,
            tx = gx + L * Math.sin(b),
            ty = gy - L * Math.cos(b);
          x.strokeStyle = "#3a9a52";
          x.lineWidth = 7;
          x.beginPath();
          x.moveTo(gx, gy);
          x.quadraticCurveTo(gx, gy - L * 0.55, tx, ty);
          x.stroke();
          x.lineWidth = 1;
          dot(x, tx, ty, 8, "#3a9a52");
          const la = p.ang * R2,
            lx = gx + H * 0.55 * Math.sin(la),
            ly = gy - H * 0.55 * Math.cos(la);
          dot(x, lx, ly, 14, K.yel);
          for (let i = 0; i < 5; i++)
            line(
              x,
              [
                [lx, ly],
                [gx + (lx - gx) * 0.4 + (i - 2) * 8, gy - (gy - ly) * 0.4],
              ],
              K.yel,
              1,
              [3, 4],
            );
          for (let i = 0; i < 6; i++)
            dot(
              x,
              gx - (p.ang > 0 ? 7 : -7) + rnd(-2, 2),
              gy - 20 - i * 14,
              2.5,
              K.cor,
            );
          txt(
            x,
            "auxin",
            gx - (p.ang > 0 ? 40 : -40),
            gy - 50,
            K.cor,
            11,
            "center",
          );
        } else {
          x.strokeStyle = "#e8d6b0";
          x.lineWidth = 6;
          x.beginPath();
          x.moveTo(gx - 60, gy + 40);
          x.quadraticCurveTo(
            gx,
            gy + 40,
            gx + 60 * Math.cos(b),
            gy + 40 + 60 * Math.sin(b),
          );
          x.stroke();
          x.lineWidth = 1;
          arrow(x, W - 40, gy + 20, W - 40, gy + 80, K.ink, 3);
          txt(x, "gravity", W - 40, gy + 96, K.ink, 12, "center");
        }
      },
      read: (s, p) => [
        ["Bend", f(Math.abs(s.b), 0) + "°"],
        [
          "Response",
          p.src
            ? "positive gravitropism: root grows down"
            : "positive phototropism: shoot grows toward light",
        ],
        ["Hormone", "auxin"],
        ["Time", f(s.t, 0) + " h (sped up)"],
      ],
    }),
  };
  PART.lechat = (S) => PART.equil({ ...S, m2: true });
  OB.E.part = mode(PART);

  /* ---------- mech: mechanics ---------- */
  const FL = [
      ["Water", 1000],
      ["Sea water", 1025],
      ["Oil", 900],
      ["Mercury", 13600],
    ],
    FLN = FL.map((a) => `${a[0]} (${a[1].toLocaleString("en")})`);
  const MECH = {
    newton: (S) => ({
      c: [
        ["F", "Applied force", 0, 50, 1, 20, "N"],
        ["m", "Mass", 1, 20, 0.5, 5, "kg"],
        ["mu", "Friction coefficient", 0, 0.5, 0.01, 0.1, ""],
      ],
      init: () => ({ x: 0, v: 0 }),
      step(s, p, dt) {
        const fr = p.mu * p.m * 9.8,
          a = p.F > fr ? (p.F - fr) / p.m : 0;
        s.v += a * dt;
        s.x += s.v * dt;
        if (s.x > 20) {
          s.x = 0;
          s.v = 0;
        }
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const gy = H * 0.66,
          sc = (W - 80) / 20,
          cw = 24 + Math.sqrt(p.m) * 12,
          X = 30 + s.x * sc;
        floor(x, gy, 0, W, K, 14);
        for (let d = 0; d <= 20; d += 5)
          txt(x, d + " m", 30 + d * sc, gy + 30, K.mut, 11, "center");
        shadow(x, X + cw / 2, gy + 1, cw * 0.6, 4);
        block(x, X, gy - cw * 0.7 - 10, cw, cw * 0.7, K.acc, p.m + " kg");
        dot(x, X + cw * 0.25, gy - 6, 6, "#3a3f48");
        dot(x, X + cw * 0.75, gy - 6, 6, "#3a3f48");
        const fr = Math.min(p.F, p.mu * p.m * 9.8);
        arrow(
          x,
          X + cw,
          gy - cw * 0.35,
          X + cw + p.F * 2.5,
          gy - cw * 0.35,
          K.grn,
          4,
        );
        txt(
          x,
          "F = " + p.F + " N",
          X + cw + p.F * 2.5 + 6,
          gy - cw * 0.35 + 4,
          K.grn,
          12,
        );
        if (fr > 0) {
          arrow(x, X, gy - 6, X - fr * 2.5, gy - 6, K.cor, 3);
          txt(x, "friction", X - fr * 2.5 - 4, gy - 12, K.cor, 11, "right");
        }
      },
      read(s, p) {
        const fr = p.mu * p.m * 9.8,
          a = p.F > fr ? (p.F - fr) / p.m : 0;
        return [
          ["Friction", f(Math.min(p.F, fr), 1) + " N"],
          ["Net force", f(Math.max(0, p.F - fr), 1) + " N"],
          ["Acceleration a = F/m", f(a, 2) + " m/s²"],
          ["Speed", f(s.v, 1) + " m/s"],
        ];
      },
    }),
    slope: (S) => ({
      c: [
        ["th", "Slope angle", 0, 60, 1, 30, "°"],
        ["mu", "Friction coefficient", 0, 1, 0.01, 0.3, ""],
        ["m", "Mass", 1, 20, 1, 5, "kg"],
      ],
      init: () => ({ s: 0, v: 0, h: 0 }),
      step(s, p, dt) {
        const t = p.th * R2,
          a = Math.tan(t) > p.mu ? 9.8 * (Math.sin(t) - p.mu * Math.cos(t)) : 0;
        if (s.s >= 10) {
          s.h += dt;
          if (s.h > 1) {
            s.s = 0;
            s.v = 0;
            s.h = 0;
          }
          return;
        }
        s.v += a * dt;
        s.s = Math.min(10, s.s + s.v * dt);
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const t = Math.max(p.th, 0.5) * R2,
          by = H - 30,
          Lp = Math.min(W - 80, (H - 80) / Math.sin(t)),
          T = [40, by - Lp * Math.sin(t)],
          B = [40 + Lp * Math.cos(t), by];
        floor(x, by, 0, W, K, 12);
        const rp = new Path2D();
        rp.moveTo(...T);
        rp.lineTo(...B);
        rp.lineTo(40, by);
        rp.closePath();
        woodFill(x, rp, 40, T[1], B[0], by);
        x.strokeStyle = "rgba(80,45,15,.8)";
        x.lineWidth = 1.5;
        x.stroke(rp);
        x.lineWidth = 1;
        const d = (s.s / 10) * Lp * 0.85,
          cx = T[0] + Math.cos(t) * (d + 20),
          cy = T[1] + Math.sin(t) * (d + 20);
        x.save();
        x.translate(cx, cy);
        x.rotate(t);
        shadow(x, 0, 0, 22, 3);
        block(x, -18, -30, 36, 30, K.acc);
        x.restore();
        const mx = cx + Math.sin(t) * 15,
          my = cy - Math.cos(t) * 15;
        arrow(x, mx, my, mx, my + p.m * 5 + 10, K.yel, 3);
        arrow(
          x,
          mx,
          my,
          mx + Math.sin(t) * (p.m * 5 * Math.cos(t) + 10),
          my - Math.cos(t) * (p.m * 5 * Math.cos(t) + 10),
          K.grn,
          3,
        );
        arrow(
          x,
          mx,
          my,
          mx - Math.cos(t) * (p.mu * p.m * 4 + 8),
          my - Math.sin(t) * (p.mu * p.m * 4 + 8),
          K.cor,
          3,
        );
      },
      read(s, p) {
        const t = p.th * R2,
          g = p.m * 9.8;
        return [
          ["Down-slope force", f(g * Math.sin(t), 1) + " N"],
          ["Normal force", f(g * Math.cos(t), 1) + " N"],
          ["Max friction μN", f(p.mu * g * Math.cos(t), 1) + " N"],
          [
            "Acceleration",
            Math.tan(t) > p.mu
              ? f(9.8 * (Math.sin(t) - p.mu * Math.cos(t)), 2) + " m/s²"
              : "0 (stays put)",
          ],
        ];
      },
    }),
    collide: (S) => ({
      c: [
        ["m1", "Mass of A", 1, 10, 0.5, 2, "kg"],
        ["m2", "Mass of B", 1, 10, 0.5, 4, "kg"],
        ["u1", "Velocity of A", 0, 10, 0.5, 6, "m/s"],
        ["u2", "Velocity of B", -10, 5, 0.5, -2, "m/s"],
        ["e", "Elasticity (1 = elastic)", 0, 1, 0.05, 1, ""],
      ],
      init: (p) => ({ a: -7, b: 3, va: p.u1, vb: p.u2, hit: false, t: 0 }),
      step(s, p, dt) {
        s.t += dt;
        s.a += s.va * dt;
        s.b += s.vb * dt;
        if (!s.hit && s.b - s.a <= 1.2) {
          s.hit = true;
          const P = p.m1 * s.va + p.m2 * s.vb,
            M = p.m1 + p.m2,
            ua = s.va,
            ub = s.vb;
          s.va = (P + p.m2 * p.e * (ub - ua)) / M;
          s.vb = (P + p.m1 * p.e * (ua - ub)) / M;
        }
        if (s.t > 7 || s.a < -12 || s.b > 12) {
          Object.assign(s, {
            a: -7,
            b: 3,
            va: p.u1,
            vb: p.u2,
            hit: false,
            t: 0,
          });
        }
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const gy = H * 0.6,
          X = (v) => W / 2 + (v * (W - 40)) / 22;
        floor(x, gy, 0, W, K, 12);
        [
          [s.a, p.m1, K.acc, "A", s.va],
          [s.b, p.m2, K.cor, "B", s.vb],
        ].forEach(([q, m, c, l, v]) => {
          const w = 24 + m * 6;
          shadow(x, X(q), gy + 1, w * 0.6, 4);
          block(x, X(q) - w / 2, gy - w * 0.8 - 8, w, w * 0.8, c, l, {
            sz: 14,
          });
          dot(x, X(q) - w * 0.28, gy - 5, 5, "#3a3f48");
          dot(x, X(q) + w * 0.28, gy - 5, 5, "#3a3f48");
          if (Math.abs(v) > 0.05)
            arrow(
              x,
              X(q),
              gy - w * 0.8 - 14,
              X(q) + v * 8,
              gy - w * 0.8 - 14,
              c,
              3,
            );
          txt(x, f(v, 1) + " m/s", X(q), gy + 22, K.ink, 12, "center");
        });
      },
      read(s, p) {
        const P0 = p.m1 * p.u1 + p.m2 * p.u2,
          K0 = 0.5 * p.m1 * p.u1 ** 2 + 0.5 * p.m2 * p.u2 ** 2,
          P1 = p.m1 * s.va + p.m2 * s.vb,
          K1 = 0.5 * p.m1 * s.va ** 2 + 0.5 * p.m2 * s.vb ** 2;
        return [
          ["Momentum before", f(P0, 1) + " kg m/s"],
          ["Momentum after", s.hit ? f(P1, 1) + " kg m/s" : "—"],
          ["KE before", f(K0, 1) + " J"],
          ["KE after", s.hit ? f(K1, 1) + " J" : "—"],
        ];
      },
    }),
    lever: (S) => ({
      c: S.c || [
        ["m1", "Left mass", 1, 20, 1, 10, "kg"],
        ["d1", "Left distance from pivot", 0.2, 2, 0.1, 1, "m"],
        ["m2", "Right mass", 1, 20, 1, 5, "kg"],
        ["d2", "Right distance from pivot", 0.2, 2, 0.1, 2, "m"],
      ],
      keep: true,
      init: () => ({ a: 0 }),
      step(s, p, dt) {
        const tq = (p.m2 * p.d2 - p.m1 * p.d1) * 9.8,
          tg = clamp(tq * 0.25, -14, 14) * R2;
        s.a += (tg - s.a) * dt * 3;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const cx = W / 2,
          cy = H * 0.55,
          sc = (W - 80) / 4.4;
        floor(x, cy + 50, 0, W, K, 12);
        const fg = x.createLinearGradient(cx - 22, 0, cx + 22, 0);
        fg.addColorStop(0, "#5d6570");
        fg.addColorStop(0.4, "#d5dbe2");
        fg.addColorStop(1, "#4a515b");
        poly(
          x,
          [
            [cx, cy],
            [cx - 22, cy + 50],
            [cx + 22, cy + 50],
          ],
          fg,
          "#3a3f48",
          1,
        );
        const c = Math.cos(s.a),
          sn = Math.sin(s.a),
          P = (d) => [cx + d * sc * c, cy + d * sc * sn];
        x.save();
        x.translate(cx, cy);
        x.rotate(s.a);
        const pl = new Path2D();
        pl.rect(-2.1 * sc, -7, 4.2 * sc, 10);
        x.shadowColor = "rgba(0,0,0,.3)";
        x.shadowBlur = 8;
        x.shadowOffsetY = 4;
        x.fillStyle = "#b98852";
        x.fill(pl);
        x.shadowColor = "transparent";
        woodFill(x, pl, -2.1 * sc, -7, 2.1 * sc, 3);
        x.strokeStyle = "rgba(80,45,15,.8)";
        x.stroke(pl);
        for (let d = -2; d <= 2; d += 0.5) {
          x.fillStyle = "rgba(60,30,5,.6)";
          x.fillRect(d * sc - 0.5, -7, 1, d % 1 === 0 ? 6 : 3);
        }
        x.restore();
        [
          [-p.d1, p.m1, K.acc],
          [p.d2, p.m2, K.cor],
        ].forEach(([d, m, col]) => {
          const [X, Y] = P(d),
            w = 14 + m * 1.6;
          line(
            x,
            [
              [X, Y],
              [X, Y + 18],
            ],
            "#6b7280",
            1.5,
          );
          x.strokeStyle = "#6b7280";
          x.lineWidth = 1.5;
          x.beginPath();
          x.arc(X, Y + 20, 3, 0, TAU);
          x.stroke();
          brass(x, X, Y + 22, w, w);
          txt(x, m + " kg", X, Y + 22 + w + 16, K.ink, 12, "center", 600);
        });
        dot(x, cx, cy, 6, "#c9ced6");
      },
      read(s, p) {
        const L = p.m1 * 9.8 * p.d1,
          R = p.m2 * 9.8 * p.d2;
        return [
          ["Anticlockwise moment", f(L, 1) + " N m"],
          ["Clockwise moment", f(R, 1) + " N m"],
          ["Net moment", f(R - L, 1) + " N m"],
          ["Balanced?", Math.abs(R - L) < 0.5 ? "yes" : "no"],
        ];
      },
    }),
    kin: (S) => ({
      c: [
        ["u", "Initial velocity", 0, 20, 0.5, 2, "m/s"],
        ["a", "Acceleration", -3, 5, 0.1, 1.5, "m/s²"],
      ],
      init: () => ({ t: 0 }),
      step(s, p, dt) {
        s.t += dt;
        if (s.t > 6.5) s.t = 0;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const T = Math.min(s.t, 6),
          S_ = (t) => p.u * t + 0.5 * p.a * t * t,
          V = (t) => p.u + p.a * t;
        let lo = 0,
          hi = 1;
        for (let t = 0; t <= 6; t += 0.1) {
          lo = Math.min(lo, S_(t));
          hi = Math.max(hi, S_(t));
        }
        const X = (v) => 30 + ((v - lo) / (hi - lo)) * (W - 80),
          ry = H * 0.18;
        x.fillStyle = K.mut;
        x.fillRect(0, ry + 12, W, 3);
        rr(x, X(S_(T)) - 14, ry - 8, 32, 18, 5);
        x.fillStyle = K.acc;
        x.fill();
        const g = (gx, fn, lab, c) => {
          const gw = (W - 48) / 2,
            gh = H * 0.55,
            gy = H * 0.36;
          x.strokeStyle = K.line;
          x.strokeRect(gx, gy, gw, gh);
          let a = Infinity,
            b = -Infinity;
          for (let t = 0; t <= 6; t += 0.1) {
            a = Math.min(a, fn(t));
            b = Math.max(b, fn(t));
          }
          a = Math.min(a, 0);
          b = Math.max(b, a + 1);
          const P = (t) => [
            gx + (t / 6) * gw,
            gy + gh - ((fn(t) - a) / (b - a)) * gh,
          ];
          line(
            x,
            [...Array(61).keys()].map((i) => P(i / 10)),
            K.line,
            1.5,
            [4, 4],
          );
          line(
            x,
            [...Array(Math.floor(T * 10) + 1).keys()].map((i) => P(i / 10)),
            c,
            3,
          );
          dot(x, ...P(T), 5, c);
          txt(x, lab, gx + 6, gy + 16, K.mut, 12);
        };
        g(16, S_, "displacement-time", K.acc);
        g(32 + (W - 48) / 2, V, "velocity-time", K.cor);
      },
      read: (s, p) => {
        const t = Math.min(s.t, 6);
        return [
          ["Time", f(t, 1) + " s"],
          [
            "Displacement s = ut + ½at²",
            f(p.u * t + 0.5 * p.a * t * t, 1) + " m",
          ],
          ["Velocity v = u + at", f(p.u + p.a * t, 1) + " m/s"],
          ["Gradient of v-t", f(p.a, 1) + " m/s²"],
        ];
      },
    }),
    circ: (S) => ({
      c: [
        ["r", "Radius", 0.5, 3, 0.1, 1.5, "m"],
        ["v", "Speed", 1, 10, 0.5, 4, "m/s"],
        ["m", "Mass", 0.1, 2, 0.1, 0.5, "kg"],
      ],
      init: () => ({ a: 0 }),
      step(s, p, dt) {
        s.a += (p.v / p.r) * dt * 0.6;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const cx = W / 2,
          cy = H / 2,
          R = (p.r * (Math.min(W, H) / 2 - 30)) / 3,
          X = cx + R * Math.cos(s.a),
          Y = cy + R * Math.sin(s.a);
        x.beginPath();
        x.arc(cx, cy, R, 0, TAU);
        x.strokeStyle = K.line;
        x.setLineDash([5, 5]);
        x.stroke();
        x.setLineDash([]);
        line(
          x,
          [
            [cx, cy],
            [X, Y],
          ],
          K.ink,
          1.5,
        );
        dot(x, cx, cy, 4, K.ink);
        dot(x, X, Y, 8 + p.m * 4, K.acc);
        arrow(
          x,
          X,
          Y,
          X - Math.sin(s.a) * p.v * 8,
          Y + Math.cos(s.a) * p.v * 8,
          K.grn,
          3,
        );
        const ac = (p.v * p.v) / p.r;
        arrow(
          x,
          X,
          Y,
          X - Math.cos(s.a) * Math.min(R * 0.8, ac * 3 + 10),
          Y - Math.sin(s.a) * Math.min(R * 0.8, ac * 3 + 10),
          K.cor,
          3,
        );
        txt(
          x,
          "velocity",
          X - Math.sin(s.a) * p.v * 8,
          Y + Math.cos(s.a) * p.v * 8 - 6,
          K.grn,
          12,
        );
        txt(x, "centripetal force", 14, H - 12, K.cor, 12);
      },
      read: (s, p) => [
        ["Centripetal acceleration v²/r", f((p.v * p.v) / p.r, 2) + " m/s²"],
        ["Centripetal force", f((p.m * p.v * p.v) / p.r, 2) + " N"],
        ["Period 2πr/v", f((TAU * p.r) / p.v, 2) + " s"],
        ["Angular speed", f(p.v / p.r, 2) + " rad/s"],
      ],
    }),
    spring: (S) => ({
      c: [
        ["k", "Spring constant", 5, 100, 1, 40, "N/m"],
        ["m", "Mass", 0.1, 3, 0.1, 1, "kg"],
        ["b", "Damping", 0, 2, 0.05, 0.4, ""],
      ],
      init: () => ({ y: 0, v: 0, t: 0 }),
      step(s, p, dt) {
        const n = 10,
          h = dt / n;
        for (let i = 0; i < n; i++) {
          const a = 9.8 - (p.k / p.m) * s.y - p.b * s.v;
          s.v += a * h;
          s.y += s.v * h;
        }
        s.t += dt;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const eq = (p.m * 9.8) / p.k,
          sc = (H - 110) / Math.max(2 * eq, 0.3),
          cx = W / 2,
          top = 20,
          yb = top + 40 + s.y * sc;
        metalRect(x, cx - 70, top - 12, 140, 12, false, "#7d8691");
        x.strokeStyle = "rgba(0,0,0,.25)";
        for (let i = 0; i < 14; i++) {
          x.beginPath();
          x.moveTo(cx - 66 + i * 10, top - 12);
          x.lineTo(cx - 72 + i * 10, top - 18);
          x.stroke();
        }
        line(
          x,
          [
            [cx, top],
            [cx, top + 6],
          ],
          "#8c949e",
          2,
        );
        coil(x, cx, top + 6, yb - 6, 13, 9, "#a3abb5");
        line(
          x,
          [
            [cx, yb - 6],
            [cx, yb],
          ],
          "#8c949e",
          2,
        );
        const bw = 24 + p.m * 12;
        brass(x, cx, yb, bw, bw * 0.7, p.m + " kg");
        line(
          x,
          [
            [cx - 90, top + 40 + eq * sc],
            [cx + 90, top + 40 + eq * sc],
          ],
          K.grn,
          1.5,
          [5, 4],
        );
        txt(x, "equilibrium", cx + 94, top + 44 + eq * sc, K.grn, 11);
        const rx = cx - 110;
        line(
          x,
          [
            [rx, top + 40],
            [rx, H - 20],
          ],
          K.mut,
          1.5,
        );
        for (let d = 0; d * sc < H - 60; d += nice((0.5 / sc) * 40)) {
          x.fillStyle = K.mut;
          x.fillRect(rx, top + 40 + d * sc, 8, 1);
          txt(x, f(d * 100, 0), rx - 4, top + 44 + d * sc, K.mut, 10, "right");
        }
        txt(x, "cm", rx - 4, top + 30, K.mut, 10, "right");
      },
      read: (s, p) => [
        ["Extension now", f(s.y * 100, 1) + " cm"],
        ["At rest, x = mg/k", f(((p.m * 9.8) / p.k) * 100, 1) + " cm"],
        ["Spring force kx", f(p.k * s.y, 2) + " N"],
        ["Period 2π√(m/k)", f(TAU * Math.sqrt(p.m / p.k), 2) + " s"],
      ],
    }),
    float: (S) => ({
      c: [
        ["rho", "Object density", 100, 3000, 50, 600, "kg/m³"],
        ["fl", "Fluid", "sel", FLN, 0],
        ["V", "Object volume", 0.001, 0.02, 0.001, 0.008, "m³"],
      ],
      init: () => ({ y: -0.5, v: 0 }),
      step(s, p, dt) {
        const fr = p.rho / FL[p.fl][1],
          tg = fr >= 1 ? 1.4 : fr;
        s.v += ((tg - s.y) * 6 - s.v * 2.5) * dt;
        s.y += s.v * dt;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const tx = W * 0.2,
          tw = W * 0.6,
          ty = H * 0.25,
          th = H * 0.65,
          sl = ty + th * 0.25,
          side = Math.min(90, 60 * Math.cbrt(p.V / 0.008));
        floor(x, ty + th + 5, 0, W, K, 12);
        liquid(
          x,
          tx,
          sl,
          tw,
          ty + th - sl,
          ["water", "sea", "oil", "mercury"][p.fl],
          4,
        );
        const by = Math.min(sl - side + s.y * side, ty + th - side);
        const bc =
          p.rho < 1000
            ? "#c8955a"
            : p.rho < 2000
              ? "#9aa3ad"
              : p.rho < 5000
                ? "#7d8691"
                : "#5b616b";
        if (p.rho < 1000) {
          const bp = new Path2D();
          bp.rect(W / 2 - side / 2, by, side, side);
          woodFill(x, bp, W / 2 - side / 2, by, W / 2 + side / 2, by + side);
          x.strokeStyle = "rgba(80,45,15,.8)";
          x.stroke(bp);
        } else block(x, W / 2 - side / 2, by, side, side, bc);
        if (by + side > sl) {
          liquid(
            x,
            W / 2 - side / 2 - 1,
            Math.max(sl, by),
            side + 2,
            Math.min(by + side, ty + th) - Math.max(sl, by),
            ["water", "sea", "oil", "mercury"][p.fl],
            0,
          );
        }
        glass(x, tx, ty, tw, th);
      },
      read: (s, p) => {
        const rf = FL[p.fl][1],
          w = p.rho * p.V * 9.8,
          fr = p.rho / rf;
        return [
          ["Weight", f(w, 1) + " N"],
          ["Max upthrust (fully under)", f(rf * p.V * 9.8, 1) + " N"],
          [
            "Result",
            fr < 1 ? `floats, ${Math.round(fr * 100)}% submerged` : "sinks",
          ],
          ["Density ratio", f(fr, 2)],
        ];
      },
    }),
    pressure: (S) => ({
      c: [
        ["h", "Depth", 0, 50, 0.5, 10, "m"],
        ["fl", "Fluid", "sel", FLN, 0],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const tx = W * 0.15,
          tw = W * 0.5,
          ty = 24,
          th = H - 50,
          rho = FL[p.fl][1];
        liquid(
          x,
          tx,
          ty + 6,
          tw,
          th - 6,
          ["water", "sea", "oil", "mercury"][p.fl],
          3,
        );
        glass(x, tx, ty, tw, th);
        for (let d = 0; d <= 50; d += 10) {
          const y = ty + (d / 50) * th;
          txt(x, d + " m", tx - 6, y + 4, K.mut, 11, "right");
          const L = 6 + ((rho * 9.8 * d) / 1e5) * 4;
          arrow(x, tx + tw + 4 + L, y, tx + tw + 4, y, K.cor, 2);
        }
        const gy = ty + (p.h / 50) * th;
        dot(x, tx + tw / 2, gy, 9, K.yel);
        line(
          x,
          [
            [tx, gy],
            [tx + tw, gy],
          ],
          K.yel,
          1.5,
          [4, 4],
        );
        txt(x, "gauge", tx + tw / 2 + 14, gy + 4, K.ink, 12);
      },
      read: (s, p) => {
        const rho = FL[p.fl][1],
          g = rho * 9.8 * p.h;
        return [
          ["Liquid pressure ρgh", f(g / 1000, 1) + " kPa"],
          ["Total (with atmosphere)", f((g + 101325) / 1000, 1) + " kPa"],
          ["In atmospheres", f((g + 101325) / 101325, 2) + " atm"],
          ["Force on 1 cm²", f((g + 101325) * 1e-4, 2) + " N"],
        ];
      },
    }),
    bern: (S) => ({
      c: [
        ["v1", "Inlet speed", 0.5, 5, 0.1, 2, "m/s"],
        ["A", "Narrow ÷ wide area", 0.2, 1, 0.05, 0.5, ""],
        ["p1", "Inlet pressure", 100, 300, 5, 200, "kPa"],
      ],
      init() {
        const q = [];
        for (let i = 0; i < 90; i++)
          q.push({ x: Math.random(), y: Math.random() });
        return { q };
      },
      step(s, p, dt) {
        s.q.forEach((q) => {
          const nar = q.x > 0.38 && q.x < 0.62;
          q.x += (nar ? p.v1 / p.A : p.v1) * dt * 0.05;
          if (q.x > 1) {
            q.x = 0;
            q.y = Math.random();
          }
        });
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const cy = H * 0.6,
          h1 = H * 0.3,
          h2 = h1 * p.A,
          X = (t) => 16 + t * (W - 32),
          hw = (t) =>
            t < 0.33
              ? h1
              : t < 0.38
                ? h1 + ((h2 - h1) * (t - 0.33)) / 0.05
                : t < 0.62
                  ? h2
                  : t < 0.67
                    ? h2 + ((h1 - h2) * (t - 0.62)) / 0.05
                    : h1;
        const top = [],
          bot = [];
        for (let t = 0; t <= 1.0001; t += 0.01) {
          top.push([X(t), cy - hw(t) / 2]);
          bot.push([X(t), cy + hw(t) / 2]);
        }
        {
          const wg = x.createLinearGradient(0, cy - h1 / 2, 0, cy + h1 / 2);
          wg.addColorStop(0, "rgba(70,140,220,.55)");
          wg.addColorStop(0.4, "rgba(190,225,255,.6)");
          wg.addColorStop(1, "rgba(60,120,200,.6)");
          poly(
            x,
            [...top, ...bot.slice().reverse()],
            wg,
            "rgba(110,140,165,.9)",
            4,
          );
          x.save();
          x.globalAlpha = 0.8;
          line(
            x,
            top.map((q) => [q[0], q[1] + 3]),
            "rgba(255,255,255,.8)",
            1.5,
          );
          x.restore();
        }
        bot.reverse();
        s.q.forEach((q) =>
          dot(x, X(q.x), cy + (q.y - 0.5) * hw(q.x) * 0.9, 2.5, K.acc),
        );
        const v2 = p.v1 / p.A,
          p2 = p.p1 - (0.5 * 1000 * (v2 * v2 - p.v1 * p.v1)) / 1000;
        [
          [0.18, p.p1],
          [0.5, p2],
          [0.82, p.p1],
        ].forEach(([t, pr]) => {
          const hh = clamp(pr / 300, 0, 1) * (cy - h1 / 2 - 20);
          x.strokeStyle = K.ink;
          x.strokeRect(X(t) - 6, cy - hw(t) / 2 - hh - 4, 12, hh + 4);
          x.fillStyle = "#7aa8ff";
          x.fillRect(X(t) - 5, cy - hw(t) / 2 - hh, 10, hh);
          txt(
            x,
            f(pr, 0) + " kPa",
            X(t),
            cy - hw(t) / 2 - hh - 10,
            K.ink,
            11,
            "center",
          );
        });
      },
      read: (s, p) => {
        const v2 = p.v1 / p.A,
          p2 = p.p1 - 0.5 * (v2 * v2 - p.v1 * p.v1);
        return [
          ["Speed in narrow part", f(v2, 2) + " m/s"],
          ["Pressure in narrow part", f(p2, 1) + " kPa"],
          ["Pressure drop", f(p.p1 - p2, 1) + " kPa"],
          ["Same flow rate", "A₁v₁ = A₂v₂"],
        ];
      },
    }),
    visc: (S) => {
      const FLV = [
        ["Water", 0.001, 1000],
        ["Cooking oil", 0.06, 920],
        ["Glycerine", 1.41, 1260],
        ["Honey", 10, 1420],
      ];
      return {
        c: [
          ["fl", "Fluid", "sel", FLV.map((a) => a[0]), 2],
          ["r", "Ball radius", 0.5, 5, 0.1, 2, "mm"],
          ["rho", "Ball density", 2000, 8000, 100, 7800, "kg/m³"],
        ],
        init: () => ({ y: 0 }),
        step(s, p, dt) {
          const F = FLV[p.fl],
            vt = ((2 / 9) * (p.rho - F[2]) * 9.8 * (p.r / 1000) ** 2) / F[1],
            px = clamp(Math.log10(vt / 1e-5) * 40, 5, 400);
          s.y += px * dt;
          if (s.y > 1000) s.y = 0;
        },
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const cw = Math.min(140, W * 0.3),
            cx = W / 2,
            ty = 20,
            th = H - 40;
          liquid(
            x,
            cx - cw / 2,
            ty + 8,
            cw,
            th - 8,
            ["water", "oil", "glycerine", "honey"][p.fl],
            4,
          );
          dot(
            x,
            cx,
            ty + 18 + ((s.y % 1000) / 1000) * (th - 28),
            4 + p.r * 2,
            "#9aa3ad",
          );
          glass(x, cx - cw / 2, ty, cw, th);
          floor(x, ty + th + 5, 0, W, K, 10);
        },
        read(s, p) {
          const F = FLV[p.fl],
            vt = ((2 / 9) * (p.rho - F[2]) * 9.8 * (p.r / 1000) ** 2) / F[1],
            Re = (F[2] * vt * 2 * p.r) / 1000 / F[1];
          return [
            ["Terminal velocity (Stokes)", sig(vt, 3) + " m/s"],
            ["Time to fall 20 cm", sig(0.2 / vt, 3) + " s"],
            ["Viscosity", F[1] + " Pa s"],
            [
              "Reynolds number",
              sig(Re, 2) + (Re > 1 ? " (Stokes law not valid)" : " (laminar)"),
            ],
          ];
        },
      };
    },
    capil: (S) => {
      const LQ = [
        ["Water", 0.0728, 0, 1000],
        ["Ethanol", 0.022, 0, 789],
        ["Mercury", 0.485, 140, 13534],
      ];
      return {
        c: [
          ["r", "Tube radius", 0.1, 2, 0.05, 0.5, "mm"],
          ["li", "Liquid", "sel", LQ.map((a) => a[0]), 0],
        ],
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const L = LQ[p.li],
            h =
              ((2 * L[1] * Math.cos(L[2] * R2)) / ((L[3] * 9.8 * p.r) / 1000)) *
              1000,
            lv = H * 0.65,
            cx = W / 2,
            tw = Math.max(6, p.r * 14),
            col = p.li === 2 ? "#b8bcc6" : "#7aa8ff";
          const lk = p.li === 2 ? "mercury" : p.li === 1 ? "ethanol" : "water";
          liquid(x, W * 0.15, lv, W * 0.7, H - lv - 14, lk, 0);
          const top = lv - clamp(h, -60, lv - 30) * 1.2;
          liquid(
            x,
            cx - tw / 2,
            top,
            tw,
            H - 14 - top,
            lk,
            h < 0 ? -Math.min(4, tw * 0.3) : Math.min(4, tw * 0.3),
          );
          glass(x, cx - tw / 2, 20, tw, H - 50, { t: 2 });
          glass(x, W * 0.15, lv - 20, W * 0.7, H - lv + 6 - 14, { t: 4 });
          txt(
            x,
            f(h, 1) + " mm",
            cx + tw / 2 + 8,
            top + 4,
            K.ink,
            13,
            "left",
            700,
          );
        },
        read(s, p) {
          const L = LQ[p.li],
            h =
              ((2 * L[1] * Math.cos(L[2] * R2)) / ((L[3] * 9.8 * p.r) / 1000)) *
              1000;
          return [
            ["Rise height", f(h, 1) + " mm" + (h < 0 ? " (falls)" : "")],
            ["Surface tension", L[1] + " N/m"],
            ["Contact angle", L[2] + "°"],
            ["Rule", "narrower tube, higher rise"],
          ];
        },
      };
    },
    energy: (S) => ({
      c: [
        ["h", "Drop height", 1, 20, 0.5, 10, "m"],
        ["m", "Mass", 0.5, 10, 0.5, 2, "kg"],
        ["mu", "Friction", 0, 0.5, 0.01, 0.05, ""],
      ],
      init: (p) => ({ x: -1, dir: 1, E: p.m * 9.8 * p.h, hold: 0, t: 0 }),
      step(s, p, dt) {
        const L = 10,
          y = (X) => p.h * X ** 2,
          g = 9.8;
        s.t += dt;
        const sub = 10;
        for (let i = 0; i < sub; i++) {
          const h = dt / sub,
            ke = s.E - p.m * g * y(s.x);
          if (ke <= 1e-6) {
            s.dir *= -1;
            s.x += s.dir * 1e-3;
            if (s.E < p.m * g * p.h * 0.01) {
              s.hold += h;
              if (s.hold > 1.5)
                Object.assign(s, { x: -1, dir: 1, E: p.m * g * p.h, hold: 0 });
            }
            continue;
          }
          const v = Math.sqrt((2 * ke) / p.m),
            sl = (2 * p.h * s.x) / L,
            ds = v * h,
            dx = ds / Math.sqrt(1 + sl * sl) / L;
          s.x = clamp(s.x + s.dir * dx, -1, 1);
          s.E -= p.mu * p.m * g * ds * 0.2;
          if (Math.abs(s.x) >= 1) s.dir *= -1;
        }
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const gw = W * 0.62,
          P = (X) => [
            20 + ((X + 1) / 2) * (gw - 40),
            H - 30 - X * X * (H - 70),
          ];
        line(
          x,
          [...Array(81).keys()]
            .map((i) => P(i / 40 - 1))
            .map((q) => [q[0], q[1] + 4]),
          "#7d8691",
          6,
        );
        dot(x, ...P(s.x).map((v, i) => (i ? v - 10 : v)), 10, K.acc);
        const E0 = p.m * 9.8 * p.h,
          pe = p.m * 9.8 * p.h * s.x * s.x,
          ke = Math.max(0, s.E - pe),
          th = E0 - s.E;
        [
          ["KE", ke, K.acc],
          ["PE", pe, K.grn],
          ["Heat", th, K.cor],
        ].forEach(([l, v, c], i) => {
          const X = gw + i * ((W - gw - 20) / 3) + 10,
            bw = (W - gw - 20) / 3 - 10,
            bh = ((H - 70) * v) / E0;
          if (bh > 1) block(x, X, H - 30 - bh, bw, bh, c);
          txt(x, l, X + bw / 2, H - 12, K.mut, 12, "center");
        });
      },
      read: (s, p) => {
        const pe = p.m * 9.8 * p.h * s.x * s.x,
          ke = Math.max(0, s.E - pe),
          E0 = p.m * 9.8 * p.h;
        return [
          ["Kinetic energy", f(ke, 0) + " J"],
          ["Potential energy", f(pe, 0) + " J"],
          ["Lost as heat", f(E0 - s.E, 0) + " J"],
          ["Speed", f(Math.sqrt((2 * ke) / p.m), 1) + " m/s"],
        ];
      },
    }),
    engine: (S) => ({
      c: [
        ["rpm", "Engine speed", 600, 6000, 100, 1200, "rpm"],
        ["cyl", "Cylinders", "sel", ["1", "4", "6"], 1],
      ],
      init: () => ({ a: 0 }),
      step(s, p, dt) {
        s.a = (s.a + dt * TAU * 0.35 * (p.rpm / 1200)) % (2 * TAU);
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const st = Math.floor(s.a / PI),
          cx = W / 2,
          cr = Math.min(40, H * 0.1),
          cy = H - 30 - cr,
          cl = cr * 3.2,
          cw = cr * 2.6,
          y =
            cr * Math.cos(s.a) + Math.sqrt(cl * cl - (cr * Math.sin(s.a)) ** 2),
          py = cy - y,
          ct = cy - cr - cl - cr * 1.2;
        const gas = [
          "rgba(120,160,255,.35)",
          "rgba(120,160,255,.65)",
          "rgba(255,140,60,.7)",
          "rgba(130,130,130,.5)",
        ][st];
        x.fillStyle = gas;
        x.fillRect(cx - cw / 2, ct, cw, py - ct);
        x.strokeStyle = K.ink;
        x.lineWidth = 3;
        x.strokeRect(cx - cw / 2, ct, cw, cy - ct - cr);
        x.lineWidth = 1;
        metalRect(x, cx - cw / 2 + 3, py, cw - 6, cr * 0.9, true, "#9aa3ad");
        const pin = [cx + cr * Math.sin(s.a), cy - cr * Math.cos(s.a)];
        line(x, [[cx, py + cr * 0.45], pin], K.ink, 6);
        x.beginPath();
        x.arc(cx, cy, cr, 0, TAU);
        x.strokeStyle = K.ink;
        x.lineWidth = 2;
        x.stroke();
        x.lineWidth = 1;
        dot(x, ...pin, 5, K.yel);
        const vo = (X, open, c) => {
          line(
            x,
            [
              [X, ct - 26],
              [X, ct + (open ? 10 : 0)],
            ],
            K.ink,
            3,
          );
          line(
            x,
            [
              [X - 10, ct + (open ? 10 : 0)],
              [X + 10, ct + (open ? 10 : 0)],
            ],
            c,
            4,
          );
        };
        vo(cx - cw * 0.28, st === 0, K.acc);
        vo(cx + cw * 0.28, st === 3, K.mut);
        if (st === 2 && s.a % PI < 0.5) dot(x, cx, ct + 6, 10, K.yel);
        txt(
          x,
          ["1. Intake", "2. Compression", "3. Power", "4. Exhaust"][st],
          14,
          26,
          K.ink,
          18,
          "left",
          700,
        );
      },
      read: (s, p) => {
        const st = Math.floor(s.a / PI),
          c = [1, 4, 6][p.cyl];
        return [
          ["Stroke", ["intake", "compression", "power", "exhaust"][st]],
          ["Crank angle", f(s.a / R2, 0) + "°"],
          ["Power strokes per second", f((p.rpm / 120) * c, 1)],
          [
            "Valves",
            ["intake open", "both closed", "both closed", "exhaust open"][st],
          ],
        ];
      },
    }),
  };
  OB.E.mech = mode(MECH);

  /* ---------- ray: optics ---------- */
  const MED = ["Air (1.00)", "Water (1.33)", "Glass (1.50)", "Diamond (2.42)"],
    NN = [1, 1.33, 1.5, 2.42];
  function wl2rgb(w) {
    let r = 0,
      g = 0,
      b = 0;
    if (w >= 380 && w < 440) {
      r = -(w - 440) / 60;
      b = 1;
    } else if (w < 490) {
      g = (w - 440) / 50;
      b = 1;
    } else if (w < 510) {
      g = 1;
      b = -(w - 510) / 20;
    } else if (w < 580) {
      r = (w - 510) / 70;
      g = 1;
    } else if (w < 645) {
      r = 1;
      g = -(w - 645) / 65;
    } else if (w <= 750) {
      r = 1;
    }
    return `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;
  }
  OB.H.wl2rgb = wl2rgb;
  const GL = new Set([
      "#ffd257",
      "#f2b705",
      "#ff3b30",
      "#ff9500",
      "#ffcc00",
      "#34c759",
      "#007aff",
      "#8e44ff",
    ]),
    glo = (c) => GL.has(c) || /^rgb\(/.test(c);
  const gline = (x, pts, c, w = 2, d) => {
    if (glo(c)) {
      x.save();
      x.shadowColor = c;
      x.shadowBlur = Math.max(8, w * 5);
      line(x, pts, c, w, d);
      x.globalCompositeOperation = "lighter";
      x.globalAlpha = 0.35;
      line(x, pts, "#ffffff", Math.max(0.8, w * 0.35), d);
      x.restore();
    } else line(x, pts, c, w, d);
  };
  const garrow = (x, a, b, c2, d, c, w) => {
    if (glo(c)) {
      x.save();
      x.shadowColor = c;
      x.shadowBlur = Math.max(8, (w || 2.5) * 5);
      arrow(x, a, b, c2, d, c, w);
      x.restore();
    } else arrow(x, a, b, c2, d, c, w);
  };
  function lensG(x, cx, cy, h, th, conc) {
    x.save();
    x.beginPath();
    if (!conc) {
      x.moveTo(cx, cy - h);
      x.quadraticCurveTo(cx + th * 2, cy, cx, cy + h);
      x.quadraticCurveTo(cx - th * 2, cy, cx, cy - h);
    } else {
      const e = th * 0.9;
      x.moveTo(cx - e, cy - h);
      x.lineTo(cx + e, cy - h);
      x.quadraticCurveTo(cx + e * 0.1, cy, cx + e, cy + h);
      x.lineTo(cx - e, cy + h);
      x.quadraticCurveTo(cx - e * 0.1, cy, cx - e, cy - h);
    }
    x.closePath();
    const g = x.createLinearGradient(cx - th, 0, cx + th, 0);
    g.addColorStop(0, "rgba(150,200,255,.35)");
    g.addColorStop(0.45, "rgba(220,240,255,.55)");
    g.addColorStop(1, "rgba(120,170,230,.3)");
    x.fillStyle = g;
    x.fill();
    x.strokeStyle = "rgba(200,230,255,.85)";
    x.lineWidth = 1.5;
    x.stroke();
    x.globalAlpha = 0.6;
    x.strokeStyle = "#fff";
    x.lineWidth = 1.2;
    x.beginPath();
    x.moveTo(cx - th * 0.3, cy - h * 0.75);
    x.quadraticCurveTo(
      cx - th * 0.6,
      cy - h * 0.2,
      cx - th * 0.45,
      cy + h * 0.2,
    );
    x.stroke();
    x.restore();
  }
  function mirrorBar(x, X, Y, w) {
    metalRect(x, X, Y, w, 5, false, "#d9dee5");
    x.fillStyle = "#3a3f48";
    x.fillRect(X, Y + 5, w, 6);
    x.strokeStyle = "rgba(255,255,255,.25)";
    for (let i = 0; i < w; i += 9) {
      x.beginPath();
      x.moveTo(X + i, Y + 11);
      x.lineTo(X + i + 6, Y + 5);
      x.stroke();
    }
  }
  const RAY = {
    reflect: (S) => ({
      c: [
        ["i", "Angle of incidence", 0, 85, 1, 35, "°"],
        ["mt", "Surface", "sel", ["Plane mirror", "Rough surface"], 0],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const P = [W / 2, H * 0.75],
          L = Math.min(W * 0.45, H * 0.65),
          i = p.i * R2;
        mirrorBar(x, W * 0.1, P[1], W * 0.8);
        gline(
          x,
          [
            [P[0], P[1]],
            [P[0], P[1] - L],
          ],
          K.line,
          1.5,
          [5, 4],
        );
        garrow(
          x,
          P[0] - L * Math.sin(i),
          P[1] - L * Math.cos(i),
          P[0],
          P[1],
          K.yel,
          3,
        );
        if (p.mt === 0) {
          garrow(
            x,
            P[0],
            P[1],
            P[0] + L * Math.sin(i),
            P[1] - L * Math.cos(i),
            K.yel,
            3,
          );
          txt(x, "r = " + p.i + "°", P[0] + 30, P[1] - L * 0.4, K.ink, 13);
        } else
          for (let k = 0; k < 7; k++) {
            const a = (-70 + k * 23 + Math.sin(k * 7) * 8) * R2;
            garrow(
              x,
              P[0],
              P[1],
              P[0] + L * 0.7 * Math.sin(a),
              P[1] - L * 0.7 * Math.cos(a),
              K.yel,
              1.5,
            );
          }
        txt(
          x,
          "i = " + p.i + "°",
          P[0] - 30,
          P[1] - L * 0.4,
          K.ink,
          13,
          "right",
        );
        txt(x, "normal", P[0] + 4, P[1] - L + 12, K.mut, 11);
      },
      read: (s, p) => [
        ["Angle of incidence", p.i + "°"],
        [
          "Angle of reflection",
          p.mt ? "scattered in many directions" : p.i + "°",
        ],
        ["Law", "i = r (measured from the normal)"],
        [
          "Image",
          p.mt
            ? "none (diffuse reflection)"
            : "virtual, same size, laterally inverted",
        ],
      ],
    }),
    refract: (S) => ({
      c: [
        ["n1", "Top medium", "sel", MED, 0],
        ["n2", "Bottom medium", "sel", MED, 2],
        ["i", "Angle of incidence", 0, 89, 1, 40, "°"],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const n1 = NN[p.n1],
          n2 = NN[p.n2],
          i = p.i * R2,
          sr = (n1 * Math.sin(i)) / n2,
          P = [W / 2, H / 2],
          L = Math.min(W * 0.45, H * 0.45);
        const MC = [
          "rgba(255,255,255,0)",
          "rgba(60,140,255,.28)",
          "rgba(170,220,255,.22)",
          "rgba(235,245,255,.32)",
        ];
        x.fillStyle = MC[p.n2];
        x.fillRect(0, H / 2, W, H / 2);
        x.fillStyle = MC[p.n1];
        x.fillRect(0, 0, W, H / 2);
        if (p.n2 || p.n1) {
          x.fillStyle = "rgba(255,255,255,.35)";
          x.fillRect(0, H / 2 - 1, W, 2);
        }
        gline(
          x,
          [
            [0, H / 2],
            [W, H / 2],
          ],
          K.ink,
          1.5,
        );
        gline(
          x,
          [
            [P[0], P[1] - L],
            [P[0], P[1] + L],
          ],
          K.line,
          1.5,
          [5, 4],
        );
        garrow(
          x,
          P[0] - L * Math.sin(i),
          P[1] - L * Math.cos(i),
          P[0],
          P[1],
          K.yel,
          3,
        );
        if (sr <= 1) {
          const r = Math.asin(sr);
          garrow(
            x,
            P[0],
            P[1],
            P[0] + L * Math.sin(r),
            P[1] + L * Math.cos(r),
            K.yel,
            3,
          );
          x.globalAlpha = 0.35;
          garrow(
            x,
            P[0],
            P[1],
            P[0] + L * 0.6 * Math.sin(i),
            P[1] - L * 0.6 * Math.cos(i),
            K.yel,
            2,
          );
          x.globalAlpha = 1;
        } else {
          garrow(
            x,
            P[0],
            P[1],
            P[0] + L * Math.sin(i),
            P[1] - L * Math.cos(i),
            K.yel,
            3,
          );
          txt(
            x,
            "Total internal reflection",
            W / 2,
            H - 14,
            K.cor,
            14,
            "center",
            700,
          );
        }
        txt(x, MED[p.n1], 14, 22, K.ink, 13);
        txt(x, MED[p.n2], 14, H - 14, K.ink, 13);
      },
      read: (s, p) => {
        const n1 = NN[p.n1],
          n2 = NN[p.n2],
          sr = (n1 * Math.sin(p.i * R2)) / n2;
        return [
          [
            "Angle of refraction",
            sr <= 1 ? f(Math.asin(sr) / R2, 1) + "°" : "none (TIR)",
          ],
          ["Snell’s law", "n₁ sin i = n₂ sin r"],
          [
            "Critical angle",
            n1 > n2
              ? f(Math.asin(n2 / n1) / R2, 1) + "°"
              : "none (light enters denser medium)",
          ],
          ["Light speed below", f(3e8 / n2 / 1e8, 2) + " × 10⁸ m/s"],
        ];
      },
    }),
    lens: (S) => {
      const TY = [
        "Converging lens",
        "Diverging lens",
        "Concave mirror",
        "Convex mirror",
      ];
      return {
        c: [
          ["ty", "Element", "sel", TY, 0],
          ["f", "Focal length", 5, 30, 1, 15, "cm"],
          ["u", "Object distance", 5, 60, 1, 35, "cm"],
        ],
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const mir = p.ty > 1,
            F = p.ty === 0 || p.ty === 2 ? p.f : -p.f,
            iv = 1 / F - 1 / p.u,
            v = Math.abs(iv) < 1e-9 ? Infinity : 1 / iv,
            m = -v / p.u,
            ho = 7,
            sc = (W - 30) / 140,
            cx = W / 2,
            cy = H / 2,
            P = (q) => [cx + q[0] * sc, cy - q[1] * sc];
          gline(
            x,
            [
              [0, cy],
              [W, cy],
            ],
            K.mut,
            1,
          );
          const fs = mir
            ? [[-p.f * (p.ty === 2 ? 1 : -1), "F"]]
            : [
                [-p.f, "F"],
                [p.f, "F"],
              ];
          fs.forEach(([q, l]) => {
            dot(x, ...P([q, 0]), 4, K.ink);
            txt(x, l, P([q, 0])[0], cy + 18, K.mut, 12, "center");
          });
          if (mir) {
            const R = 2 * p.f * sc,
              cc = p.ty === 2 ? -1 : 1;
            x.beginPath();
            for (let t = -1; t <= 1.0001; t += 0.05) {
              const yy = t * H * 0.38,
                xx = cc * (R - Math.sqrt(Math.max(0, R * R - yy * yy)));
              t === -1
                ? x.moveTo(cx + xx, cy + yy)
                : x.lineTo(cx + xx, cy + yy);
            }
            x.save();
            x.strokeStyle = "#3a3f48";
            x.lineWidth = 8;
            x.stroke();
            x.strokeStyle = "#e6ebf1";
            x.lineWidth = 4;
            x.stroke();
            x.restore();
            x.lineWidth = 1;
          } else lensG(x, cx, cy, H * 0.38, p.ty ? 14 : 12, p.ty === 1);
          const O = [-p.u, ho];
          garrow(x, ...P([-p.u, 0]), ...P(O), K.grn, 4);
          const ix = mir ? -v : v,
            hi = m * ho,
            real = v > 0 && Number.isFinite(v),
            I = [ix, hi];
          [
            [0, ho],
            [0, 0],
          ].forEach((Pi) => {
            gline(x, [P(O), P(Pi)], K.yel, 2);
            let d;
            if (!Number.isFinite(v))
              d = mir ? [-(0 - O[0]), -O[1]] : [-O[0], -O[1]];
            else
              d = real
                ? [I[0] - Pi[0], I[1] - Pi[1]]
                : [Pi[0] - I[0], Pi[1] - I[1]];
            if (mir && Pi[1] === 0 && !Number.isFinite(v)) d = [O[0], -O[1]];
            const n = Math.hypot(...d) || 1;
            gline(
              x,
              [P(Pi), P([Pi[0] + (d[0] / n) * 300, Pi[1] + (d[1] / n) * 300])],
              K.yel,
              2,
            );
            if (!real && Number.isFinite(v))
              gline(x, [P(Pi), P(I)], K.yel, 1.5, [5, 4]);
          });
          if (Number.isFinite(v) && Math.abs(ix) < 75)
            garrow(
              x,
              ...P([ix, 0]),
              ...P([ix, clamp(hi, -30, 30)]),
              K.cor,
              real ? 4 : 2.5,
            );
          txt(x, TY[p.ty], 14, 22, K.ink, 13, "left", 600);
        },
        read(s, p) {
          const F = p.ty === 0 || p.ty === 2 ? p.f : -p.f,
            iv = 1 / F - 1 / p.u;
          if (Math.abs(iv) < 1e-9)
            return [["Image", "at infinity (object at F)"]];
          const v = 1 / iv,
            m = -v / p.u;
          return [
            ["Image distance", f(Math.abs(v), 1) + " cm"],
            ["Magnification", f(Math.abs(m), 2) + "×"],
            [
              "Nature",
              (v > 0 ? "real" : "virtual") +
                ", " +
                (m < 0 ? "inverted" : "upright"),
            ],
            [
              "Size",
              Math.abs(m) > 1.02
                ? "magnified"
                : Math.abs(m) < 0.98
                  ? "diminished"
                  : "same size",
            ],
          ];
        },
      };
    },
    scope: (S) => ({
      c: [
        ["fo", "Objective focal length", 20, 100, 1, 60, "cm"],
        ["fe", "Eyepiece focal length", 2, 20, 0.5, 5, "cm"],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const L = p.fo + p.fe,
          sc = (W - 80) / (L + 30),
          x0 = 30 + 15 * sc,
          cy = H / 2,
          X = (v) => x0 + v * sc,
          al = 4 * R2,
          Py = p.fo * Math.tan(al);
        [
          [0, 14, p.fo],
          [L, 8, p.fe],
        ].forEach(([v, w]) => {
          lensG(x, X(v), cy, H * 0.35, w / 2 + 3, false);
        });
        const sy = (v) => cy - v * sc * 0.9;
        [-1, 0, 1].forEach((k) => {
          const y0 = (k * H * 0.12) / sc / 0.9;
          gline(
            x,
            [
              [X(-15), sy(y0 - 15 * Math.tan(al))],
              [X(0), sy(y0)],
            ],
            K.yel,
            2,
          );
          const ye = y0 + (L * (Py - y0)) / p.fo;
          gline(
            x,
            [
              [X(0), sy(y0)],
              [X(L), sy(ye)],
            ],
            K.yel,
            2,
          );
          const sl = -Py / p.fe;
          gline(
            x,
            [
              [X(L), sy(ye)],
              [X(L + 28), sy(ye + 28 * sl)],
            ],
            K.yel,
            2,
          );
        });
        dot(x, X(p.fo), sy(Py), 4, K.cor);
        txt(x, "objective", X(0), cy + H * 0.38, K.mut, 12, "center");
        txt(x, "eyepiece", X(L), cy + H * 0.38, K.mut, 12, "center");
      },
      read: (s, p) => [
        ["Magnification fo ÷ fe", f(p.fo / p.fe, 1) + "×"],
        ["Tube length", f(p.fo + p.fe, 1) + " cm"],
        ["Image", "inverted"],
        ["Shared focal point", "between the lenses"],
      ],
    }),
    prism: (S) => {
      const C = [
        ["red", 1.513, "#ff3b30"],
        ["orange", 1.517, "#ff9500"],
        ["yellow", 1.519, "#ffcc00"],
        ["green", 1.522, "#34c759"],
        ["blue", 1.528, "#007aff"],
        ["violet", 1.532, "#8e44ff"],
      ];
      const V = {
        a: (u, v) => [u[0] + v[0], u[1] + v[1]],
        s: (u, v) => [u[0] - v[0], u[1] - v[1]],
        m: (u, k) => [u[0] * k, u[1] * k],
        d: (u, v) => u[0] * v[0] + u[1] * v[1],
        n: (u) => {
          const l = Math.hypot(...u) || 1;
          return [u[0] / l, u[1] / l];
        },
      };
      const refr = (d, n, eta) => {
        const c = -V.d(n, d),
          k = 1 - eta * eta * (1 - c * c);
        if (k < 0) return null;
        return V.n(V.a(V.m(d, eta), V.m(n, eta * c - Math.sqrt(k))));
      };
      const trace = (p, W, H) => {
        const A = p.A * R2,
          cy = H * 0.58,
          hgt = Math.min(H * 0.6, W * 0.45),
          P0 = [W * 0.45, cy - hgt * 0.6],
          B1 = [P0[0] - hgt * Math.tan(A / 2), P0[1] + hgt],
          B2 = [P0[0] + hgt * Math.tan(A / 2), P0[1] + hgt],
          M1 = V.m(V.a(P0, B1), 0.5),
          f1 = V.n(V.s(B1, P0)),
          nOut = [-f1[1], f1[0]][0] < 0 ? [-f1[1], f1[0]] : [f1[1], -f1[0]],
          nIn = V.m(nOut, -1),
          i = p.i * R2,
          d = [
            nIn[0] * Math.cos(-i) - nIn[1] * Math.sin(-i),
            nIn[0] * Math.sin(-i) + nIn[1] * Math.cos(-i),
          ];
        const f2 = V.n(V.s(B2, P0)),
          n2 = [f2[1], -f2[0]][0] > 0 ? [f2[1], -f2[0]] : [-f2[1], f2[0]];
        return {
          P0,
          B1,
          B2,
          M1,
          d,
          out: C.map((c) => {
            const t = refr(d, nOut, 1 / c[1]);
            if (!t) return null;
            const den = t[0] * -f2[1] + t[1] * f2[0],
              num = (P0[0] - M1[0]) * -f2[1] + (P0[1] - M1[1]) * f2[0],
              tt = num / den,
              E = V.a(M1, V.m(t, tt)),
              o = refr(t, V.m(n2, -1), c[1]);
            return { t, E, o, c };
          }),
        };
      };
      return {
        c: [
          ["A", "Prism angle", 30, 70, 1, 60, "°"],
          ["i", "Angle of incidence", 20, 80, 1, 50, "°"],
        ],
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const T = trace(p, W, H);
          {
            const pg = x.createLinearGradient(T.B1[0], 0, T.B2[0], 0);
            pg.addColorStop(0, "rgba(160,210,255,.32)");
            pg.addColorStop(0.5, "rgba(230,245,255,.5)");
            pg.addColorStop(1, "rgba(140,190,240,.28)");
            poly(x, [T.P0, T.B1, T.B2], pg, "rgba(210,235,255,.9)", 1.5);
          }
          gline(x, [V.s(T.M1, V.m(T.d, W)), T.M1], "rgb(255,255,255)", 3);
          T.out.forEach((r) => {
            if (!r) return;
            gline(x, [T.M1, r.E], r.c[2], 1.5);
            if (r.o) gline(x, [r.E, V.a(r.E, V.m(r.o, W))], r.c[2], 2.5);
          });
        },
        read(s, p) {
          const T = trace(p, 800, 500),
            dev = (r) =>
              r && r.o
                ? f(Math.acos(clamp(V.d(T.d, r.o), -1, 1)) / R2, 2) + "°"
                : "TIR",
            r = T.out[0],
            v = T.out[5];
          return [
            ["Deviation of red", dev(r)],
            ["Deviation of violet", dev(v)],
            [
              "Spread",
              r && v && r.o && v.o
                ? f(
                    (Math.acos(clamp(V.d(T.d, v.o), -1, 1)) -
                      Math.acos(clamp(V.d(T.d, r.o), -1, 1))) /
                      R2,
                    2,
                  ) + "°"
                : "—",
            ],
            ["Why", "violet slows more in glass"],
          ];
        },
      };
    },
    fibre: (S) => ({
      c: [
        ["n1", "Core index", 1.4, 1.7, 0.01, 1.5, ""],
        ["n2", "Cladding index", 1.3, 1.5, 0.01, 1.4, ""],
        ["i", "Ray angle to the axis", 0, 40, 1, 12, "°"],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const cy = H / 2,
          hw = H * 0.16,
          inc = 90 - p.i,
          cr = p.n2 < p.n1 ? Math.asin(p.n2 / p.n1) / R2 : 90,
          tir = inc > cr;
        {
          const g1 = x.createLinearGradient(0, cy - hw * 1.7, 0, cy + hw * 1.7);
          g1.addColorStop(0, "rgba(150,170,200,.25)");
          g1.addColorStop(0.5, "rgba(200,220,240,.12)");
          g1.addColorStop(1, "rgba(150,170,200,.25)");
          x.fillStyle = g1;
          x.fillRect(0, cy - hw * 1.7, W, hw * 3.4);
          const g2 = x.createLinearGradient(0, cy - hw, 0, cy + hw);
          g2.addColorStop(0, "rgba(170,220,255,.35)");
          g2.addColorStop(0.5, "rgba(230,245,255,.2)");
          g2.addColorStop(1, "rgba(170,220,255,.35)");
          x.fillStyle = g2;
          x.fillRect(0, cy - hw, W, hw * 2);
        }
        let X = 10,
          Y = cy,
          dy = -1;
        const t = Math.tan(Math.max(p.i, 0.5) * R2),
          pts = [[X, Y]];
        while (X < W) {
          const nx = X + (hw * (Y === cy ? 1 : 2)) / t;
          Y = dy < 0 ? cy - hw : cy + hw;
          X = nx;
          pts.push([X, Y]);
          if (!tir) {
            pts.push([X + ((hw * 1.5) / t) * 0.8, Y + dy * hw * 1.2]);
            break;
          }
          dy *= -1;
        }
        gline(x, pts, K.yel, 2.5);
        txt(
          x,
          tir
            ? "Total internal reflection: light is trapped"
            : "Ray escapes into the cladding",
          14,
          22,
          tir ? K.grn : K.cor,
          14,
          "left",
          700,
        );
      },
      read: (s, p) => {
        const cr = p.n2 < p.n1 ? Math.asin(p.n2 / p.n1) / R2 : 90;
        return [
          ["Angle at the wall", 90 - p.i + "°"],
          ["Critical angle", f(cr, 1) + "°"],
          ["Trapped?", 90 - p.i > cr ? "yes" : "no"],
          [
            "Numerical aperture",
            p.n1 > p.n2 ? f(Math.sqrt(p.n1 ** 2 - p.n2 ** 2), 3) : "0",
          ],
        ];
      },
    }),
    polar: (S) => ({
      c: [
        ["th", "Analyser angle", 0, 180, 1, 45, "°"],
        ["I0", "Light intensity", 10, 100, 1, 100, "%"],
      ],
      init: () => ({ t: 0 }),
      step(s, p, dt) {
        s.t += dt;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const cy = H / 2,
          a = p.th * R2,
          X1 = W * 0.33,
          X2 = W * 0.62,
          A = H * 0.2;
        for (let k = 0; k < 4; k++) {
          const b = (k * PI) / 4;
          gline(
            x,
            [
              [W * 0.12 - A * 0.6 * Math.sin(b), cy - A * 0.6 * Math.cos(b)],
              [W * 0.12 + A * 0.6 * Math.sin(b), cy + A * 0.6 * Math.cos(b)],
            ],
            K.yel,
            2,
          );
        }
        const flt = (X, ang, lab) => {
          x.save();
          x.translate(X, cy);
          x.strokeStyle = K.ink;
          x.lineWidth = 2;
          x.strokeRect(-10, -A * 1.3, 20, A * 2.6);
          x.lineWidth = 1;
          for (let i = -4; i <= 4; i++) {
            gline(
              x,
              [
                [-8, i * A * 0.28 - Math.tan(ang) * 0],
                [8, i * A * 0.28],
              ],
              K.mut,
              1,
            );
          }
          x.restore();
          gline(
            x,
            [
              [X - A * 1.1 * Math.sin(ang), cy - A * 1.1 * Math.cos(ang)],
              [X + A * 1.1 * Math.sin(ang), cy + A * 1.1 * Math.cos(ang)],
            ],
            K.acc,
            3,
          );
          txt(x, lab, X, cy + A * 1.3 + 18, K.mut, 12, "center");
        };
        flt(X1, 0, "polariser");
        flt(X2, a, "analyser");
        gline(
          x,
          [
            [(X1 + X2) / 2, cy - A * 0.8],
            [(X1 + X2) / 2, cy + A * 0.8],
          ],
          K.yel,
          3,
        );
        const amp = Math.abs(Math.cos(a));
        gline(
          x,
          [
            [
              W * 0.8 - A * 0.8 * amp * Math.sin(a),
              cy - A * 0.8 * amp * Math.cos(a),
            ],
            [
              W * 0.8 + A * 0.8 * amp * Math.sin(a),
              cy + A * 0.8 * amp * Math.cos(a),
            ],
          ],
          K.yel,
          3,
        );
        x.fillStyle = `rgba(255,210,80,${(p.I0 / 100) * 0.5 * amp * amp})`;
        x.fillRect(W * 0.9, cy - A, W * 0.08, A * 2);
        x.strokeStyle = K.ink;
        x.strokeRect(W * 0.9, cy - A, W * 0.08, A * 2);
      },
      read: (s, p) => {
        const I1 = p.I0 / 2,
          I2 = I1 * Math.cos(p.th * R2) ** 2;
        return [
          ["After polariser", f(I1, 1) + "%"],
          ["After analyser", f(I2, 1) + "%"],
          ["Malus’s law", "I = I₁ cos²θ"],
          ["Dark when", "θ = 90°"],
        ];
      },
    }),
    em: (S) => {
      const B = [
        ["Gamma rays", -20, -11, "cancer treatment, sterilising"],
        ["X-rays", -11, -8, "medical imaging"],
        ["Ultraviolet", -8, Math.log10(3.8e-7), "sterilising, sun tanning"],
        [
          "Visible light",
          Math.log10(3.8e-7),
          Math.log10(7.5e-7),
          "seeing, photography",
        ],
        ["Infrared", Math.log10(7.5e-7), -3, "heaters, remote controls"],
        ["Microwaves", -3, -1, "cooking, satellite links"],
        ["Radio waves", -1, 9, "radio and TV broadcasts"],
      ];
      const band = (l) => B.find((b) => l >= b[1] && l < b[2]) || B[6],
        col = [
          "#8a4dff",
          "#5a6372",
          "#7d4dff",
          "#ffcc33",
          "#e8452a",
          "#f2994a",
          "#2b3cff",
        ];
      return {
        c: [
          ["lg", "Wavelength (power of ten, metres)", -12, 3, 0.05, -6.3, ""],
        ],
        init: () => ({ t: 0 }),
        step(s, p, dt) {
          s.t += dt;
        },
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const X = (l) => 20 + ((l + 12) / 15) * (W - 40),
            by = H * 0.66;
          B.forEach((b, i) => {
            const a = X(Math.max(b[1], -12)),
              e = X(Math.min(b[2], 3));
            if (i === 3) {
              const g = x.createLinearGradient(a, 0, e, 0);
              [
                [0, "#8a2be2"],
                [0.2, "#0000ff"],
                [0.45, "#00ff00"],
                [0.65, "#ffff00"],
                [0.85, "#ff7f00"],
                [1, "#ff0000"],
              ].forEach(([o, c]) => g.addColorStop(o, c));
              x.fillStyle = g;
            } else {
              x.fillStyle = col[i];
              x.globalAlpha = 0.55;
            }
            x.fillRect(a, by, e - a, 26);
            x.globalAlpha = 1;
            if (e - a > 40)
              txt(
                x,
                b[0].split(" ")[0],
                (a + e) / 2,
                by + 44,
                K.mut,
                11,
                "center",
              );
          });
          const mx = X(p.lg);
          garrow(x, mx, by - 24, mx, by - 2, K.ink, 3);
          const wl = 6 + ((p.lg + 12) / 15) * 150;
          x.strokeStyle =
            band(p.lg)[0] === "Visible light"
              ? wl2rgb(10 ** p.lg * 1e9)
              : K.acc;
          x.lineWidth = 2.5;
          x.beginPath();
          for (let X0 = 20; X0 < W - 20; X0 += 2) {
            const Y =
              H * 0.3 + Math.sin(((X0 - s.t * 60) / wl) * TAU) * H * 0.12;
            X0 === 20 ? x.moveTo(X0, Y) : x.lineTo(X0, Y);
          }
          x.stroke();
          x.lineWidth = 1;
        },
        read(s, p) {
          const l = 10 ** p.lg,
            b = band(p.lg),
            u =
              l < 1e-9
                ? [l * 1e12, "pm"]
                : l < 1e-6
                  ? [l * 1e9, "nm"]
                  : l < 1e-3
                    ? [l * 1e6, "μm"]
                    : l < 1
                      ? [l * 1e3, "mm"]
                      : l < 1e3
                        ? [l, "m"]
                        : [l / 1e3, "km"];
          return [
            ["Wavelength", sig(u[0], 3) + " " + u[1]],
            ["Frequency", sig(3e8 / l, 3) + " Hz"],
            ["Photon energy", sig(1240e-9 / l, 3) + " eV"],
            ["Region", b[0] + ": " + b[3]],
          ];
        },
      };
    },
  };
  OB.E.ray = mode(RAY);

  /* ---------- wave: waves and sound ---------- */
  let wcv = null;
  function field2(x, W, H, K, fn) {
    const gw = Math.ceil(W / 4),
      gh = Math.ceil(H / 4);
    if (typeof document === "undefined") {
      x.fillStyle = K.bg;
      x.fillRect(0, 0, W, H);
      return;
    }
    wcv = wcv || document.createElement("canvas");
    if (wcv.width !== gw || wcv.height !== gh) {
      wcv.width = gw;
      wcv.height = gh;
    }
    const c = wcv.getContext("2d"),
      im = c.createImageData(gw, gh),
      dk = K.bg !== "#ffffff",
      bg = [38, 104, 122],
      cr = [214, 246, 255],
      tr = [4, 34, 52];
    for (let j = 0; j < gh; j++)
      for (let i = 0; i < gw; i++) {
        const v = clamp(fn(i * 4, j * 4), -1, 1),
          k = (j * gw + i) * 4,
          t = v > 0 ? cr : tr,
          a = v > 0 ? v : -v * 0.55;
        im.data[k] = bg[0] + (t[0] - bg[0]) * a;
        im.data[k + 1] = bg[1] + (t[1] - bg[1]) * a;
        im.data[k + 2] = bg[2] + (t[2] - bg[2]) * a;
        im.data[k + 3] = 255;
      }
    c.putImageData(im, 0, 0);
    x.imageSmoothingEnabled = true;
    x.drawImage(wcv, 0, 0, W, H);
    const vg = x.createRadialGradient(
      W / 2,
      H / 2,
      Math.min(W, H) * 0.3,
      W / 2,
      H / 2,
      Math.max(W, H) * 0.75,
    );
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,20,30,.45)");
    x.fillStyle = vg;
    x.fillRect(0, 0, W, H);
  }
  function magnet(x, X, Y, w, h, pole) {
    block(x, X, Y, w, h, pole === "N" ? "#d42f2f" : "#2f5fd6", pole, {
      sz: Math.min(22, Math.max(12, Math.min(w, h) * 0.35)),
    });
  }
  function copperLoop(x, cx, cy, rx, ry, lw) {
    x.save();
    x.lineWidth = lw;
    x.strokeStyle = "#8a4a1c";
    x.beginPath();
    x.ellipse(cx, cy, rx, ry, 0, PI, TAU);
    x.stroke();
    x.strokeStyle = "#d98b4a";
    x.lineWidth = lw + 0.5;
    x.beginPath();
    x.ellipse(cx, cy, rx, ry, 0, 0, PI);
    x.stroke();
    x.strokeStyle = "rgba(255,220,180,.8)";
    x.lineWidth = Math.max(0.8, lw * 0.3);
    x.beginPath();
    x.ellipse(cx - lw * 0.2, cy, rx, ry, 0, 0.2, PI - 0.2);
    x.stroke();
    x.restore();
  }
  const MCOL = {
    Magnesium: "#d9dde2",
    Zinc: "#a8b3bd",
    Iron: "#6b6f76",
    Lead: "#7d8088",
    Copper: "#c8743a",
    Silver: "#e6e8ec",
  };
  const WAVE = {
    travel: (S) => ({
      c: [
        ["A", "Amplitude", 0.2, 1, 0.05, 0.6, "m"],
        ["lam", "Wavelength", 0.5, 4, 0.1, 2, "m"],
        ["fr", "Frequency", 0.2, 3, 0.1, 1, "Hz"],
        ["ty", "Type", "sel", ["Transverse", "Longitudinal"], 0],
      ],
      init: () => ({ t: 0 }),
      step(s, p, dt) {
        s.t += dt;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const k = TAU / p.lam,
          w = TAU * p.fr,
          X = (m) => 20 + (m / 10) * (W - 40),
          cy = H / 2,
          sc = H * 0.3;
        if (p.ty === 0) {
          line(
            x,
            [...Array(201).keys()].map((i) => {
              const m = i / 20;
              return [X(m), cy - p.A * sc * Math.sin(k * m - w * s.t)];
            }),
            "#c0632a",
            5,
          );
          for (let m = 0; m <= 10; m += 0.5)
            dot(
              x,
              X(m),
              cy - p.A * sc * Math.sin(k * m - w * s.t),
              m === 2.5 ? 7 : 3,
              m === 2.5 ? K.cor : K.acc,
            );
          const c0 = ((PI / 2 + w * s.t) / k) % p.lam;
          line(
            x,
            [
              [X(c0), cy - p.A * sc - 14],
              [X(c0 + p.lam), cy - p.A * sc - 14],
            ],
            K.yel,
            2,
          );
          txt(
            x,
            "λ",
            X(c0 + p.lam / 2),
            cy - p.A * sc - 20,
            K.ink,
            14,
            "center",
            700,
          );
        } else {
          for (let r = 0; r < 7; r++)
            for (let m = 0; m <= 10; m += 0.2) {
              const d = p.A * 0.3 * Math.sin(k * m - w * s.t);
              dot(
                x,
                X(m + d),
                cy - H * 0.3 + r * H * 0.1,
                3,
                Math.abs(m - 2.6) < 0.1 && r === 3 ? K.cor : K.acc,
              );
            }
        }
      },
      read: (s, p) => [
        ["Wave speed v = fλ", f(p.fr * p.lam, 2) + " m/s"],
        ["Period T = 1/f", f(1 / p.fr, 2) + " s"],
        ["Max particle speed", f(TAU * p.fr * p.A, 2) + " m/s"],
        [
          "Particles move",
          p.ty
            ? "back and forth, along the wave"
            : "up and down, across the wave",
        ],
      ],
    }),
    super: (S) => ({
      c: [
        ["A1", "Amplitude 1", 0, 1, 0.05, 0.6, ""],
        ["l1", "Wavelength 1", 0.5, 4, 0.1, 2, "m"],
        ["A2", "Amplitude 2", 0, 1, 0.05, 0.6, ""],
        ["l2", "Wavelength 2", 0.5, 4, 0.1, 2, "m"],
        ["ph", "Phase difference", 0, 360, 5, 0, "°"],
      ],
      init: () => ({ t: 0 }),
      step(s, p, dt) {
        s.t += dt;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const X = (m) => 20 + (m / 10) * (W - 40),
          y1 = (m) => p.A1 * Math.sin((TAU / p.l1) * (m - 2 * s.t)),
          y2 = (m) => p.A2 * Math.sin((TAU / p.l2) * (m - 2 * s.t) + p.ph * R2),
          L = [
            [H * 0.16, y1, K.acc, H * 0.1],
            [H * 0.4, y2, K.cor, H * 0.1],
            [H * 0.74, (m) => y1(m) + y2(m), K.grn, H * 0.1],
          ];
        L.forEach(([cy, fn, c, sc], i) => {
          line(
            x,
            [
              [20, cy],
              [W - 20, cy],
            ],
            K.line,
            1,
          );
          line(
            x,
            [...Array(201).keys()].map((j) => [
              X(j / 20),
              cy - fn(j / 20) * sc,
            ]),
            c,
            i === 2 ? 3 : 2.2,
          );
          txt(
            x,
            ["wave 1", "wave 2", "sum (superposition)"][i],
            20,
            cy - H * 0.11,
            K.mut,
            12,
          );
        });
      },
      read(s, p) {
        let mx = 0;
        for (let m = 0; m < 10; m += 0.02) {
          const v = Math.abs(
            p.A1 * Math.sin((TAU / p.l1) * m) +
              p.A2 * Math.sin((TAU / p.l2) * m + p.ph * R2),
          );
          mx = Math.max(mx, v);
        }
        const same = Math.abs(p.l1 - p.l2) < 0.01;
        return [
          ["Biggest combined amplitude", f(mx, 2)],
          [
            "Interference",
            !same
              ? "changing (beats pattern)"
              : p.ph < 20 || p.ph > 340
                ? "constructive"
                : Math.abs(p.ph - 180) < 20
                  ? "destructive"
                  : "partial",
          ],
          ["Phase difference", p.ph + "°"],
          ["Rule", "displacements add"],
        ];
      },
    }),
    stand: (S) => ({
      c: [
        ["n", "Harmonic number", 1, 8, 1, 2, ""],
        ["L", "String length", 0.5, 2, 0.05, 1, "m"],
        ["v", "Wave speed", 50, 400, 10, 200, "m/s"],
      ],
      init: () => ({ t: 0 }),
      step(s, p, dt) {
        s.t += dt;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const X = (t) => 30 + t * (W - 60),
          cy = H / 2,
          A = H * 0.3,
          fn = (t, c) => A * Math.sin(p.n * PI * t) * c;
        line(
          x,
          [...Array(201).keys()].map((i) => [X(i / 200), cy - fn(i / 200, 1)]),
          K.line,
          1.5,
          [4, 4],
        );
        line(
          x,
          [...Array(201).keys()].map((i) => [X(i / 200), cy + fn(i / 200, 1)]),
          K.line,
          1.5,
          [4, 4],
        );
        line(
          x,
          [...Array(201).keys()].map((i) => [
            X(i / 200),
            cy - fn(i / 200, Math.cos(s.t * 5)),
          ]),
          "#c0632a",
          5,
        );
        for (let k = 0; k <= p.n; k++) dot(x, X(k / p.n), cy, 6, K.grn);
        for (let k = 0; k < p.n; k++)
          txt(
            x,
            "A",
            X((k + 0.5) / p.n),
            cy - A - 10,
            K.cor,
            12,
            "center",
            700,
          );
        block(x, 4, cy - 34, 26, 68, "#3a3f48");
        txt(x, "vibrator", 17, cy + 50, K.mut, 10, "center");
        metalRect(x, W - 30, cy - 40, 12, 80, true, "#9aa3ad");
        metalRect(x, W - 36, cy + 36, 24, 8, false, "#7d8691");
      },
      read: (s, p) => [
        ["Frequency fₙ = nv / 2L", f((p.n * p.v) / (2 * p.L), 1) + " Hz"],
        ["Wavelength 2L / n", f((2 * p.L) / p.n, 3) + " m"],
        ["Nodes", String(p.n + 1)],
        ["Antinodes", String(p.n)],
      ],
    }),
    twosrc: (S) => ({
      c: [
        ["d", "Source separation", 1, 8, 0.5, 4, "wavelengths"],
        ["lam", "Wavelength on screen", 10, 40, 1, 22, "px"],
        ["vw", "View", "sel", ["Ripples", "Intensity"], 0],
      ],
      init: () => ({ t: 0 }),
      step(s, p, dt) {
        s.t += dt;
      },
      draw(x, W, H, s, p, K) {
        const k = TAU / p.lam,
          sx = W * 0.08,
          y1 = H / 2 - (p.d * p.lam) / 2,
          y2 = H / 2 + (p.d * p.lam) / 2;
        field2(x, W, H, K, (X, Y) => {
          const r1 = Math.hypot(X - sx, Y - y1),
            r2 = Math.hypot(X - sx, Y - y2);
          if (X < sx) return 0;
          return p.vw
            ? Math.cos((k * (r1 - r2)) / 2) ** 2 * 1.6 - 0.6
            : (Math.cos(k * r1 - s.t * 5) + Math.cos(k * r2 - s.t * 5)) * 0.5;
        });
        dot(x, sx, y1, 5, K.cor);
        dot(x, sx, y2, 5, K.cor);
      },
      read: (s, p) => [
        ["Bright where", "path difference = nλ"],
        ["Dark where", "path difference = (n + ½)λ"],
        ["Bright fringe orders", "up to n = " + Math.floor(p.d)],
        ["Wider spacing when", "sources closer or λ longer"],
      ],
    }),
    slit: (S) => ({
      c: [
        ["a", "Slit width", 0.5, 6, 0.25, 1.5, "wavelengths"],
        ["lam", "Wavelength on screen", 10, 40, 1, 22, "px"],
      ],
      init: () => ({ t: 0 }),
      step(s, p, dt) {
        s.t += dt;
      },
      draw(x, W, H, s, p, K) {
        const k = TAU / p.lam,
          bx = W * 0.3,
          hw = (p.a * p.lam) / 2,
          N = 9,
          src = [...Array(N)].map(
            (_, i) => H / 2 - hw + (i * (2 * hw)) / (N - 1),
          );
        field2(x, W, H, K, (X, Y) => {
          if (X < bx) return Math.cos(k * X - s.t * 5) * 0.8;
          let v = 0;
          src.forEach(
            (y) => (v += Math.cos(k * Math.hypot(X - bx, Y - y) - s.t * 5)),
          );
          return (v / N) * 1.4;
        });
        metalRect(x, bx - 4, 0, 8, H / 2 - hw, true, "#8c949e");
        metalRect(x, bx - 4, H / 2 + hw, 8, H / 2 - hw, true, "#8c949e");
      },
      read: (s, p) => [
        [
          "First minimum angle",
          p.a >= 1
            ? f(Math.asin(1 / p.a) / R2, 1) + "°"
            : "none: spreads in all directions",
        ],
        ["Rule", "sin θ = λ / a"],
        ["Most spreading", "when slit ≈ wavelength"],
        ["Slit width", p.a + " λ"],
      ],
    }),
    doppler: (S) => ({
      c: [
        ["vs", "Source speed", 0, 1.5, 0.05, 0.5, "× wave speed"],
        ["fr", "Source frequency", 200, 800, 10, 440, "Hz"],
      ],
      init: () => ({ t: 0, c: [], xs: 0 }),
      step(s, p, dt) {
        s.t += dt;
        s.xs += p.vs * dt;
        if (Math.floor(s.t / 0.35) > Math.floor((s.t - dt) / 0.35))
          s.c.push([s.xs, s.t]);
        if (s.xs > 2.4) {
          s.xs = 0;
          s.c = [];
        }
        s.c = s.c.filter((c) => s.t - c[1] < 4);
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const sc = W / 4,
          X = (v) => W * 0.2 + v * sc * 0.6,
          cy = H / 2;
        s.c.forEach((c) => {
          x.beginPath();
          x.arc(X(c[0]), cy, (s.t - c[1]) * sc * 0.6, 0, TAU);
          x.strokeStyle = K.acc;
          x.lineWidth = 2;
          x.stroke();
        });
        x.lineWidth = 1;
        dot(x, X(s.xs), cy, 9, K.cor);
        txt(x, "observer behind", 14, H - 12, K.mut, 12);
        txt(x, "observer ahead", W - 14, H - 12, K.mut, 12, "right");
      },
      read: (s, p) => [
        [
          "Heard ahead",
          p.vs < 1
            ? f(p.fr / (1 - p.vs), 0) + " Hz"
            : "shock wave (sonic boom)",
        ],
        ["Heard behind", f(p.fr / (1 + p.vs), 0) + " Hz"],
        ["Emitted", p.fr + " Hz"],
        ["Wavefronts ahead", "squashed together"],
      ],
    }),
    sound: (S) => {
      const MD = [
        ["Air", 343],
        ["Water", 1480],
        ["Steel", 5960],
      ];
      return {
        c: [
          ["fr", "Frequency", 20, 2000, 10, 440, "Hz"],
          ["A", "Amplitude", 0.1, 1, 0.05, 0.5, ""],
          ["md", "Medium", "sel", MD.map((a) => `${a[0]} (${a[1]} m/s)`), 0],
        ],
        init: () => ({ t: 0 }),
        step(s, p, dt) {
          s.t += dt;
        },
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const lv = clamp(9000 / p.fr, 40, W * 0.9),
            w = TAU * clamp(p.fr / 200, 0.6, 4),
            gh = H * 0.55;
          for (let r = 0; r < 8; r++)
            for (let X0 = 20; X0 < W - 20; X0 += 8) {
              const d = p.A * 7 * Math.sin((TAU * X0) / lv - w * s.t);
              dot(x, X0 + d, 20 + (r * gh) / 8, 2.5, K.acc);
            }
          line(
            x,
            [...Array(Math.floor((W - 40) / 3)).keys()].map((i) => {
              const X0 = 20 + i * 3;
              return [
                X0,
                gh + 50 - p.A * 40 * Math.cos((TAU * X0) / lv - w * s.t),
              ];
            }),
            K.cor,
            2.5,
          );
          txt(x, "pressure", 20, gh + 30, K.mut, 12);
        },
        read: (s, p) => {
          const v = MD[p.md][1];
          return [
            ["Wavelength λ = v/f", f(v / p.fr, 3) + " m"],
            ["Period", f(1000 / p.fr, 2) + " ms"],
            ["Pitch", p.fr < 250 ? "low" : p.fr < 1000 ? "medium" : "high"],
            [
              "Loudness",
              p.A < 0.35 ? "quiet" : p.A < 0.7 ? "moderate" : "loud",
            ],
          ];
        },
      };
    },
  };
  OB.E.wave = mode(WAVE);

  /* ---------- field: electricity and magnetism ---------- */
  let fcv = null;
  const FIELD = {
    efield: (S) => ({
      c: [
        ["q1", "Charge 1", -5, 5, 1, 3, "μC"],
        ["q2", "Charge 2", -5, 5, 1, -3, "μC"],
        ["d", "Separation", 2, 10, 0.5, 6, "cm"],
        ["vw", "View", "sel", ["Field lines", "Potential map"], 0],
      ],
      draw(x, W, H, s, p, K) {
        const sc = (W * 0.7) / 12;
        let C = [
          [W / 2 - (p.d / 2) * sc, H / 2, p.q1],
          [W / 2 + (p.d / 2) * sc, H / 2, p.q2],
        ];
        if (p._c) {
          const c = p._c.map((q) => [q[0] * W, q[1] * H]),
            dd = Math.hypot(c[0][0] - c[1][0], c[0][1] - c[1][1]) / sc;
          if (Math.abs(dd - p.d) < 0.3)
            C = [
              [...c[0], p.q1],
              [...c[1], p.q2],
            ];
          else p._c = null;
        }
        const E = (X, Y) => {
          let ex = 0,
            ey = 0;
          C.forEach(([cx, cy, q]) => {
            const dx = X - cx,
              dy = Y - cy,
              r2 = dx * dx + dy * dy + 40,
              r = Math.sqrt(r2);
            ex += (q * dx) / (r2 * r);
            ey += (q * dy) / (r2 * r);
          });
          return [ex, ey];
        };
        if (p.vw === 1) {
          field2(x, W, H, K, (X, Y) => {
            let v = 0;
            C.forEach(
              ([cx, cy, q]) => (v += q / (Math.hypot(X - cx, Y - cy) + 8)),
            );
            return Math.tanh(v * 6);
          });
        } else {
          grid(x, W, H, K);
          for (let X = 14; X < W; X += 26)
            for (let Y = 14; Y < H; Y += 26) {
              const [ex, ey] = E(X, Y),
                m = Math.hypot(ex, ey);
              if (m < 1e-9) continue;
              x.globalAlpha = clamp(Math.log10(m * 1e5) / 3, 0.1, 0.9);
              arrow(
                x,
                X - (ex / m) * 6,
                Y - (ey / m) * 6,
                X + (ex / m) * 6,
                Y + (ey / m) * 6,
                K.mut,
                1.2,
              );
              x.globalAlpha = 1;
            }
          const src = C.filter((c) => c[2] > 0).length
            ? C.filter((c) => c[2] > 0)
            : C.filter((c) => c[2] < 0);
          src.forEach(([cx, cy, q]) => {
            const n = Math.abs(q) * 4,
              sg = q > 0 ? 1 : -1;
            for (let i = 0; i < n; i++) {
              let X = cx + 10 * Math.cos((i / n) * TAU),
                Y = cy + 10 * Math.sin((i / n) * TAU);
              x.beginPath();
              x.moveTo(X, Y);
              for (let k = 0; k < 400; k++) {
                const [ex, ey] = E(X, Y),
                  m = Math.hypot(ex, ey);
                if (m < 1e-12) break;
                X += ((sg * ex) / m) * 4;
                Y += ((sg * ey) / m) * 4;
                x.lineTo(X, Y);
                if (
                  X < 0 ||
                  Y < 0 ||
                  X > W ||
                  Y > H ||
                  C.some(
                    (c) =>
                      c !== C[0] &&
                      c[2] * q < 0 &&
                      Math.hypot(X - c[0], Y - c[1]) < 8,
                  ) ||
                  C.some(
                    (c) => c[2] * q < 0 && Math.hypot(X - c[0], Y - c[1]) < 8,
                  )
                )
                  break;
              }
              x.strokeStyle = K.acc;
              x.lineWidth = 1.6;
              x.stroke();
              x.lineWidth = 1;
            }
          });
        }
        C.forEach(([cx, cy, q]) => {
          dot(x, cx, cy, 13, q > 0 ? K.cor : q < 0 ? K.acc : K.mut);
          txt(
            x,
            q > 0 ? "+" : q < 0 ? "−" : "0",
            cx,
            cy + 5,
            "#fff",
            16,
            "center",
            700,
          );
        });
      },
      read: (s, p) => {
        const F = (8.99e9 * p.q1 * p.q2 * 1e-12) / (p.d / 100) ** 2,
          Em = (8.99e9 * (p.q1 - p.q2) * 1e-6) / (p.d / 200) ** 2;
        return [
          ["Force between them", f(Math.abs(F), 2) + " N"],
          ["Type", F < 0 ? "attractive" : F > 0 ? "repulsive" : "none"],
          ["Field at midpoint", sig(Math.abs(Em), 3) + " N/C"],
          ["Coulomb’s law", "F = kq₁q₂ / r²"],
        ];
      },
    }),
    bfield: (S) => ({
      c: [
        [
          "src",
          "Source",
          "sel",
          ["Straight wire (current out of page)", "Bar magnet", "Solenoid"],
          0,
        ],
        ["I", "Current or strength", 1, 20, 1, 5, "A"],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const cx = W / 2,
          cy = H / 2,
          Lm = p.src === 1 ? W * 0.22 : W * 0.36,
          B = (X, Y) => {
            if (p.src === 0) {
              const dx = X - cx,
                dy = Y - cy,
                r2 = dx * dx + dy * dy + 50;
              return [-dy / r2, dx / r2];
            }
            let bx = 0,
              by = 0;
            [
              [cx + Lm / 2, 1],
              [cx - Lm / 2, -1],
            ].forEach(([px, m]) => {
              const dx = X - px,
                dy = Y - cy,
                r2 = dx * dx + dy * dy + 80,
                r = Math.sqrt(r2);
              bx += (m * dx) / (r2 * r);
              by += (m * dy) / (r2 * r);
            });
            if (
              p.src === 2 &&
              Math.abs(X - cx) < Lm / 2 &&
              Math.abs(Y - cy) < H * 0.12
            ) {
              bx -= (0.0004 * p.I) / 5;
            }
            return [bx, by];
          };
        for (let X = 16; X < W; X += 28)
          for (let Y = 16; Y < H; Y += 28) {
            const [bx, by] = B(X, Y),
              m = Math.hypot(bx, by);
            if (m < 1e-12) continue;
            const ux = (bx / m) * 9,
              uy = (by / m) * 9;
            x.globalAlpha = clamp(Math.log10((m * 1e6 * p.I) / 5) / 3, 0.15, 1);
            line(
              x,
              [
                [X, Y],
                [X + ux, Y + uy],
              ],
              K.cor,
              3,
            );
            line(
              x,
              [
                [X, Y],
                [X - ux, Y - uy],
              ],
              K.ink,
              3,
            );
            x.globalAlpha = 1;
          }
        if (p.src === 0) {
          dot(x, cx, cy, 14, K.yel);
          dot(x, cx, cy, 4, K.ink);
        } else if (p.src === 1) {
          x.fillStyle = K.acc;
          x.fillRect(cx - Lm / 2, cy - 16, Lm / 2, 32);
          x.fillStyle = K.cor;
          x.fillRect(cx, cy - 16, Lm / 2, 32);
          txt(x, "S", cx - Lm / 4, cy + 6, "#fff", 16, "center", 700);
          txt(x, "N", cx + Lm / 4, cy + 6, "#fff", 16, "center", 700);
        } else {
          for (let i = 0; i < 12; i++) {
            x.beginPath();
            x.ellipse(cx - Lm / 2 + (i * Lm) / 11, cy, 5, H * 0.13, 0, 0, TAU);
            x.strokeStyle = K.yel;
            x.lineWidth = 2;
            x.stroke();
          }
          x.lineWidth = 1;
        }
      },
      read: (s, p) => [
        [
          "B at 5 cm from the wire",
          p.src === 0 ? f(((2e-7 * p.I) / 0.05) * 1e6, 1) + " μT" : "—",
        ],
        [
          "Field direction",
          p.src === 0
            ? "circles round the wire (right-hand grip rule)"
            : "from N to S outside the magnet",
        ],
        ["Compass needles", "red end points along B"],
        [
          "Strongest",
          p.src === 2 ? "inside the coil (uniform)" : "close to the source",
        ],
      ],
    }),
    motor: (S) => ({
      c: [
        ["B", "Magnetic field", 0, 1, 0.05, 0.5, "T"],
        ["I", "Current", -10, 10, 0.5, 4, "A"],
        ["L", "Wire length in the field", 0.05, 0.5, 0.01, 0.2, "m"],
      ],
      init: () => ({ t: 0 }),
      step(s, p, dt) {
        s.t += dt;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const cx = W / 2,
          cy = H / 2,
          F = p.B * p.I * p.L;
        magnet(x, 16, cy - H * 0.3, W * 0.16, H * 0.6, "N");
        magnet(x, W - 16 - W * 0.16, cy - H * 0.3, W * 0.16, H * 0.6, "S");
        for (let k = -2; k <= 2; k++)
          arrow(
            x,
            W * 0.2,
            cy + k * H * 0.12,
            W * 0.8,
            cy + k * H * 0.12,
            K.line,
            1.5,
          );
        const y =
          cy -
          clamp(F * 30, -H * 0.25, H * 0.25) * (0.6 + 0.4 * Math.sin(s.t * 3));
        sphere(x, cx, y, 16, "#c8743a");
        if (p.I > 0) dot(x, cx, y, 4, K.ink);
        else if (p.I < 0) {
          line(
            x,
            [
              [cx - 8, y - 8],
              [cx + 8, y + 8],
            ],
            K.ink,
            2,
          );
          line(
            x,
            [
              [cx - 8, y + 8],
              [cx + 8, y - 8],
            ],
            K.ink,
            2,
          );
        }
        if (Math.abs(F) > 0.001)
          arrow(
            x,
            cx,
            y,
            cx,
            y - Math.sign(F) * clamp(Math.abs(F) * 40 + 20, 20, H * 0.3),
            K.grn,
            4,
          );
      },
      read: (s, p) => {
        const F = p.B * p.I * p.L;
        return [
          ["Force F = BIL", f(Math.abs(F), 3) + " N"],
          ["Direction", F > 0 ? "up" : F < 0 ? "down" : "none"],
          [
            "Current",
            p.I > 0 ? "out of the page ⊙" : p.I < 0 ? "into the page ⊗" : "off",
          ],
          ["Rule", "Fleming’s left-hand rule"],
        ];
      },
    }),
    induce: (S) => ({
      c: [
        ["sp", "Magnet speed", 0.2, 3, 0.1, 1, ""],
        ["N", "Turns on the coil", 10, 200, 10, 50, ""],
        ["B", "Magnet strength", 0.1, 1, 0.05, 0.4, "T"],
      ],
      init: () => ({ t: 0, h: [], pk: 0 }),
      step(s, p, dt) {
        s.t += dt;
        const X = 2.2 * Math.sin(p.sp * s.t),
          v = 2.2 * p.sp * Math.cos(p.sp * s.t),
          e = p.N * p.B * Math.exp((-X * X) / 0.8) * ((2 * X) / 0.8) * v * 0.02;
        s.e = e;
        s.X = X;
        s.pk = Math.max(s.pk * 0.999, Math.abs(e));
        s.h.push(e);
        if (s.h.length > 300) s.h.shift();
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const cx = W / 2,
          cy = H * 0.32,
          sc = W / 7,
          X = s.X || 0;
        for (let i = 0; i < 10; i++) {
          x.save();
          x.translate(cx - 34 + i * 7.5, cy);
          x.rotate(PI / 2);
          copperLoop(x, 0, 0, H * 0.14, 6, 2.4);
          x.restore();
        }
        x.lineWidth = 1;
        const mx = cx + X * sc;
        block(x, mx, cy - 12, 50, 24, "#d42f2f", "N");
        block(x, mx - 50, cy - 12, 50, 24, "#2f5fd6", "S");
        const gx = W - 60,
          gy = cy;
        x.save();
        x.shadowColor = "rgba(0,0,0,.3)";
        x.shadowBlur = 8;
        rr(x, gx - 44, gy - 42, 88, 56, 8);
        x.fillStyle = "#2f3640";
        x.fill();
        x.restore();
        x.beginPath();
        x.arc(gx, gy, 34, PI, TAU);
        x.lineTo(gx, gy);
        x.closePath();
        x.fillStyle = "#fbf8ef";
        x.fill();
        for (let k = -5; k <= 5; k++) {
          const a2 = -PI / 2 + k * 0.22;
          line(
            x,
            [
              [gx + 28 * Math.cos(a2), gy + 28 * Math.sin(a2)],
              [gx + 33 * Math.cos(a2), gy + 33 * Math.sin(a2)],
            ],
            "#333",
            1,
          );
        }
        txt(x, "G", gx, gy - 8, "#555", 11, "center", 700);
        const a =
          -PI / 2 +
          clamp((s.e || 0) / Math.max(0.05, s.pk || 0.05), -1, 1) * 1.2;
        line(
          x,
          [
            [gx, gy],
            [gx + 30 * Math.cos(a), gy + 30 * Math.sin(a)],
          ],
          K.cor,
          3,
        );
        const ph = H * 0.36,
          py = H * 0.58,
          mx2 = Math.max(0.01, ...s.h.map(Math.abs));
        line(
          x,
          [
            [16, py + ph / 2],
            [W - 16, py + ph / 2],
          ],
          K.line,
          1,
        );
        line(
          x,
          s.h.map((v, i) => [
            16 + (i / 300) * (W - 32),
            py + ph / 2 - (v / mx2) * ph * 0.45,
          ]),
          K.acc,
          2,
        );
        txt(x, "induced emf", 16, py + 4, K.mut, 12);
      },
      read: (s, p) => [
        ["emf now", sig(s.e || 0, 3) + " V"],
        ["Peak so far", sig(s.pk, 3) + " V"],
        ["Bigger emf with", "faster motion, more turns, stronger magnet"],
        ["Faraday’s law", "emf = −N dΦ/dt"],
      ],
    }),
    gen: (S) => ({
      c: [
        ["rpm", "Coil speed", 60, 3000, 60, 600, "rpm"],
        ["N", "Turns", 10, 500, 10, 100, ""],
        ["B", "Field strength", 0.05, 1, 0.05, 0.2, "T"],
        ["A", "Coil area", 10, 200, 5, 50, "cm²"],
      ],
      init: () => ({ t: 0, h: [] }),
      step(s, p, dt) {
        s.t += dt;
        s.h.push(Math.sin((s.t * TAU * 0.5 * Math.min(p.rpm, 1200)) / 600));
        if (s.h.length > 320) s.h.shift();
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const cx = W * 0.25,
          cy = H / 2,
          a = (s.t * TAU * 0.5 * Math.min(p.rpm, 1200)) / 600,
          w = W * 0.12 * Math.cos(a),
          h = H * 0.3;
        magnet(x, 16, cy - h, W * 0.06, 2 * h, "N");
        magnet(x, W * 0.44 - W * 0.06, cy - h, W * 0.06, 2 * h, "S");
        [
          ["#7a3f12", 6],
          ["#d98b4a", 4],
          ["#f6c9a0", 1.2],
        ].forEach(([c, lw]) => {
          x.strokeStyle = c;
          x.lineWidth = lw;
          x.strokeRect(
            cx - Math.abs(w),
            cy - h * 0.7,
            2 * Math.abs(w) || 2,
            h * 1.4,
          );
        });
        x.lineWidth = 1;
        const gx = W * 0.5,
          gw = W * 0.46;
        line(
          x,
          [
            [gx, cy],
            [gx + gw, cy],
          ],
          K.line,
          1,
        );
        line(
          x,
          s.h.map((v, i) => [gx + (i / 320) * gw, cy - v * h]),
          K.acc,
          2.5,
        );
        txt(x, "emf", gx, cy - h - 6, K.mut, 12);
      },
      read: (s, p) => {
        const w = (TAU * p.rpm) / 60,
          pk = p.N * p.B * p.A * 1e-4 * w;
        return [
          ["Peak emf NBAω", f(pk, 2) + " V"],
          ["RMS emf", f(pk / Math.SQRT2, 2) + " V"],
          ["Frequency", f(p.rpm / 60, 1) + " Hz"],
          ["Output", "alternating current"],
        ];
      },
    }),
    transformer: (S) => ({
      c: [
        ["Np", "Primary turns", 50, 1000, 10, 200, ""],
        ["Ns", "Secondary turns", 10, 2000, 10, 50, ""],
        ["Vp", "Primary voltage", 1, 240, 1, 230, "V"],
        ["Ip", "Primary current", 0.1, 5, 0.1, 1, "A"],
      ],
      init: () => ({ t: 0 }),
      step(s, p, dt) {
        s.t += dt;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const cx = W / 2,
          cy = H / 2,
          cw = W * 0.36,
          ch = H * 0.6;
        x.strokeStyle = "#4a515b";
        x.lineWidth = 22;
        x.strokeRect(cx - cw / 2, cy - ch / 2, cw, ch);
        x.strokeStyle = "#7d8691";
        x.lineWidth = 16;
        x.strokeRect(cx - cw / 2, cy - ch / 2, cw, ch);
        x.strokeStyle = "rgba(30,33,38,.35)";
        x.lineWidth = 1;
        for (let k = -3; k <= 3; k++) {
          x.strokeRect(
            cx - cw / 2 - k * 2,
            cy - ch / 2 - k * 2,
            cw + k * 4,
            ch + k * 4,
          );
        }
        x.lineWidth = 1;
        const coil = (X, n, c) => {
          const k = clamp(Math.round(n / 25), 3, 24);
          for (let i = 0; i < k; i++) {
            const y = cy - ch * 0.35 + (i * ch * 0.7) / k;
            copperLoop(x, X, y, 17, 4.5, 3);
          }
        };
        coil(cx - cw / 2, p.Np);
        coil(cx + cw / 2, p.Ns);
        const Vs = (p.Vp * p.Ns) / p.Np,
          wv = (X0, amp, c) =>
            line(
              x,
              [...Array(60).keys()].map((i) => [
                X0 + i * 1.4,
                cy - clamp(amp, 2, ch * 0.45) * Math.sin(i / 10 + s.t * 4),
              ]),
              c,
              2,
            );
        wv(10, (p.Vp / 240) * ch * 0.4, K.acc);
        wv(W - 94, (Vs / 240) * ch * 0.4, K.cor);
        txt(
          x,
          `${p.Np} turns`,
          cx - cw / 2,
          cy + ch / 2 + 26,
          K.acc,
          12,
          "center",
        );
        txt(
          x,
          `${p.Ns} turns`,
          cx + cw / 2,
          cy + ch / 2 + 26,
          K.cor,
          12,
          "center",
        );
      },
      read: (s, p) => {
        const Vs = (p.Vp * p.Ns) / p.Np,
          Is = (p.Ip * p.Np) / p.Ns;
        return [
          ["Secondary voltage", f(Vs, 1) + " V"],
          ["Secondary current (ideal)", f(Is, 2) + " A"],
          [
            "Type",
            p.Ns > p.Np ? "step-up" : p.Ns < p.Np ? "step-down" : "1 : 1",
          ],
          ["Power in = out", f(p.Vp * p.Ip, 1) + " W"],
        ];
      },
    }),
    cap: (S) => {
      const DI = [1, 3.7, 5, 80];
      return {
        c: [
          ["A", "Plate area", 10, 400, 10, 100, "cm²"],
          ["d", "Plate separation", 0.5, 10, 0.5, 2, "mm"],
          ["V", "Voltage", 1, 24, 1, 12, "V"],
          [
            "k",
            "Dielectric",
            "sel",
            ["Air (1)", "Paper (3.7)", "Glass (5)", "Water (80)"],
            0,
          ],
        ],
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const ph = clamp(Math.sqrt(p.A) * 12, 40, H * 0.8),
            gap = p.d * 16,
            cx = W / 2,
            cy = H / 2,
            C = (8.85e-12 * DI[p.k] * p.A * 1e-4) / (p.d * 1e-3),
            Q = C * p.V;
          if (p.k) {
            x.fillStyle = K.yel;
            x.globalAlpha = 0.25;
            x.fillRect(cx - gap / 2, cy - ph / 2, gap, ph);
            x.globalAlpha = 1;
          }
          x.fillStyle = K.cor;
          x.fillRect(cx - gap / 2 - 8, cy - ph / 2, 8, ph);
          x.fillStyle = K.acc;
          x.fillRect(cx + gap / 2, cy - ph / 2, 8, ph);
          const n = clamp(Math.round(Q * 1e10), 2, 14);
          for (let i = 0; i < n; i++) {
            const y = cy - ph / 2 + ((i + 0.5) * ph) / n;
            txt(x, "+", cx - gap / 2 - 18, y + 5, K.cor, 14, "center", 700);
            txt(x, "−", cx + gap / 2 + 18, y + 5, K.acc, 14, "center", 700);
            if (gap > 16)
              arrow(x, cx - gap / 2 + 2, y, cx + gap / 2 - 2, y, K.mut, 1.2);
          }
        },
        read(s, p) {
          const C = (8.85e-12 * DI[p.k] * p.A * 1e-4) / (p.d * 1e-3);
          return [
            ["Capacitance", sig(C * 1e12, 3) + " pF"],
            ["Charge Q = CV", sig(C * p.V * 1e9, 3) + " nC"],
            ["Field E = V/d", sig(p.V / (p.d * 1e-3), 3) + " V/m"],
            ["Energy ½CV²", sig(0.5 * C * p.V * p.V * 1e9, 3) + " nJ"],
          ];
        },
      };
    },
  };
  OB.E.field = mode(FIELD);

  /* ---------- orbit: gravitation and the solar system ---------- */
  function sun(x, X, Y, r) {
    const g = x.createRadialGradient(X, Y, r * 0.4, X, Y, r * 4);
    g.addColorStop(0, "rgba(255,220,120,.55)");
    g.addColorStop(0.35, "rgba(255,160,40,.18)");
    g.addColorStop(1, "rgba(255,120,0,0)");
    x.fillStyle = g;
    x.beginPath();
    x.arc(X, Y, r * 4, 0, TAU);
    x.fill();
    const c = x.createRadialGradient(
      X - r * 0.2,
      Y - r * 0.2,
      r * 0.1,
      X,
      Y,
      r,
    );
    c.addColorStop(0, "#fffbe6");
    c.addColorStop(0.5, "#ffd34d");
    c.addColorStop(1, "#ff8a00");
    x.fillStyle = c;
    x.beginPath();
    x.arc(X, Y, r, 0, TAU);
    x.fill();
  }
  function planet(x, X, Y, r, c, sx, sy, ring) {
    const a = Math.atan2(sy - Y, sx - X),
      hx = X + Math.cos(a) * r * 0.45,
      hy = Y + Math.sin(a) * r * 0.45;
    if (ring) {
      x.save();
      x.strokeStyle = "rgba(230,210,160,.7)";
      x.lineWidth = r * 0.35;
      x.beginPath();
      x.ellipse(X, Y, r * 2, r * 0.6, -0.35, PI * 0.95, PI * 2.05);
      x.stroke();
      x.restore();
    }
    const g = x.createRadialGradient(hx, hy, r * 0.1, X, Y, r * 1.05);
    g.addColorStop(0, tone(c, 0.45));
    g.addColorStop(0.55, c);
    g.addColorStop(1, "#05060c");
    x.fillStyle = g;
    x.beginPath();
    x.arc(X, Y, r, 0, TAU);
    x.fill();
    if (ring) {
      x.save();
      x.strokeStyle = "rgba(230,210,160,.8)";
      x.lineWidth = r * 0.35;
      x.beginPath();
      x.ellipse(X, Y, r * 2, r * 0.6, -0.35, PI * 0.05, PI * 0.95);
      x.stroke();
      x.restore();
    }
  }
  const ORBIT = {
    orbit: (S) => ({
      c: [
        ["M", "Star mass", 0.5, 3, 0.1, 1, "Suns"],
        ["v", "Launch speed", 0.3, 1.6, 0.01, 1, "× circular speed"],
        ["r", "Starting distance", 0.5, 2, 0.05, 1, "AU"],
      ],
      init: (p) => {
        const GM = 4 * PI * PI * p.M,
          vc = Math.sqrt(GM / p.r);
        return { x: p.r, y: 0, vx: 0, vy: p.v * vc, tr: [], t: 0, GM };
      },
      step(s, p, dt) {
        const n = 40,
          h = (dt * 0.25) / n;
        for (let i = 0; i < n; i++) {
          const r = Math.hypot(s.x, s.y),
            a = -s.GM / (r * r * r);
          s.vx += a * s.x * h;
          s.vy += a * s.y * h;
          s.x += s.vx * h;
          s.y += s.vy * h;
          s.t += h;
        }
        s.tr.push([s.x, s.y]);
        if (s.tr.length > 900) s.tr.shift();
        if (Math.hypot(s.x, s.y) > p.r * 6 || Math.hypot(s.x, s.y) < 0.02)
          Object.assign(s, ORBIT.orbit(S).init(p));
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const sc = Math.min(W, H) / 2 / (p.r * 2.8),
          cx = W / 2,
          cy = H / 2,
          P = (q) => [cx + q[0] * sc, cy - q[1] * sc];
        const tr = s.tr.map(P);
        for (let i = 1; i < tr.length; i++) {
          x.strokeStyle = `rgba(125,170,255,${(i / tr.length) * 0.8})`;
          x.lineWidth = 1.6;
          x.beginPath();
          x.moveTo(...tr[i - 1]);
          x.lineTo(...tr[i]);
          x.stroke();
        }
        sun(x, cx, cy, 10 + p.M * 3);
        planet(x, ...P([s.x, s.y]), 7, "#3d8bff", cx, cy);
      },
      read(s, p) {
        const r = Math.hypot(s.x, s.y),
          v = Math.hypot(s.vx, s.vy),
          a = 1 / (2 / r - (v * v) / s.GM);
        return [
          ["Distance", f(r, 2) + " AU"],
          ["Speed", f(v * 4.74, 1) + " km/s"],
          [
            "Period",
            a > 0
              ? f(Math.sqrt(a ** 3 / p.M), 2) + " years"
              : "escapes (unbound)",
          ],
          [
            "Orbit",
            p.v >= Math.SQRT2
              ? "escape"
              : Math.abs(p.v - 1) < 0.02
                ? "circle"
                : "ellipse",
          ],
        ];
      },
    }),
    solar: (S) => {
      const PL = [
        ["Mercury", 0.39, 0.24, "#a3a3a3"],
        ["Venus", 0.72, 0.62, "#e8c56a"],
        ["Earth", 1, 1, "#2b8cff"],
        ["Mars", 1.52, 1.88, "#e8452a"],
        ["Jupiter", 5.2, 11.86, "#d9a441"],
        ["Saturn", 9.58, 29.46, "#e8d08a"],
      ];
      return {
        c: [["sp", "Simulation speed", 0.1, 4, 0.1, 1, "years per second"]],
        init: () => ({ t: 0 }),
        step(s, p, dt) {
          s.t += dt * p.sp;
        },
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const cx = W / 2,
            cy = H / 2,
            R = Math.min(W, H) / 2 - 18,
            rad = (a) => Math.sqrt(a / 9.58) * R;
          sun(x, cx, cy, 10);
          PL.forEach(([n, a, T, c]) => {
            x.beginPath();
            x.arc(cx, cy, rad(a), 0, TAU);
            x.strokeStyle = "rgba(255,255,255,.12)";
            x.stroke();
            const t = (s.t / T) * TAU;
            planet(
              x,
              cx + rad(a) * Math.cos(t),
              cy - rad(a) * Math.sin(t),
              n === "Jupiter"
                ? 8
                : n === "Saturn"
                  ? 7
                  : n === "Earth" || n === "Venus"
                    ? 5
                    : 4,
              c,
              cx,
              cy,
              n === "Saturn",
            );
            if (W > 400)
              txt(
                x,
                n,
                cx + rad(a) * Math.cos(t) + 8,
                cy - rad(a) * Math.sin(t) - 6,
                K.mut,
                11,
              );
          });
          txt(x, "Distances on a square-root scale", 14, H - 10, K.mut, 11);
        },
        read: (s) => [
          ["Years passed", f(s.t, 1)],
          ["Mercury orbits", f(s.t / 0.24, 1)],
          ["Mars orbits", f(s.t / 1.88, 1)],
          ["Kepler’s third law", "T² ∝ a³"],
        ],
      };
    },
  };
  OB.E.orbit = mode(ORBIT);

  /* ---------- atom: atoms, bonding, moles ---------- */
  const EL =
    "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr".split(
      " ",
    );
  const ELN =
    "Hydrogen Helium Lithium Beryllium Boron Carbon Nitrogen Oxygen Fluorine Neon Sodium Magnesium Aluminium Silicon Phosphorus Sulfur Chlorine Argon Potassium Calcium Scandium Titanium Vanadium Chromium Manganese Iron Cobalt Nickel Copper Zinc Gallium Germanium Arsenic Selenium Bromine Krypton".split(
      " ",
    );
  const TR = {
    rad: [
      53, 31, 167, 112, 87, 67, 56, 48, 42, 38, 190, 145, 118, 111, 98, 88, 79,
      71, 243, 194,
    ],
    ie: [
      1312, 2372, 520, 900, 801, 1086, 1402, 1314, 1681, 2081, 496, 738, 578,
      787, 1012, 1000, 1251, 1521, 419, 590,
    ],
    en: [
      2.2, 0, 0.98, 1.57, 2.04, 2.55, 3.04, 3.44, 3.98, 0, 0.93, 1.31, 1.61,
      1.9, 2.19, 2.58, 3.16, 0, 0.82, 1,
    ],
  };
  const SUBS = [
    ["1s", 2],
    ["2s", 2],
    ["2p", 6],
    ["3s", 2],
    ["3p", 6],
    ["4s", 2],
    ["3d", 10],
    ["4p", 6],
  ];
  function config(Z) {
    let r = Z;
    const o = SUBS.map(([n, c]) => {
      const k = Math.min(c, r);
      r -= k;
      return [n, k];
    });
    if (Z === 24) {
      o[5][1] = 1;
      o[6][1] = 5;
    }
    if (Z === 29) {
      o[5][1] = 1;
      o[6][1] = 10;
    }
    return o.filter((a) => a[1] > 0);
  }
  const VS = {
    "2,0": ["Linear", 180, "CO₂"],
    "3,0": ["Trigonal planar", 120, "BF₃"],
    "2,1": ["Bent", 118, "SO₂"],
    "4,0": ["Tetrahedral", 109.5, "CH₄"],
    "3,1": ["Trigonal pyramidal", 107, "NH₃"],
    "2,2": ["Bent", 104.5, "H₂O"],
    "5,0": ["Trigonal bipyramidal", "90 and 120", "PCl₅"],
    "4,1": ["Seesaw", "≈ 90 and 117", "SF₄"],
    "3,2": ["T-shaped", "≈ 87", "ClF₃"],
    "2,3": ["Linear", 180, "XeF₂"],
    "6,0": ["Octahedral", 90, "SF₆"],
    "5,1": ["Square pyramidal", "≈ 84", "BrF₅"],
    "4,2": ["Square planar", 90, "XeF₄"],
  };
  const DOM = {
    2: [
      [1, 0, 0],
      [-1, 0, 0],
    ],
    3: [
      [1, 0, 0],
      [-0.5, 0.866, 0],
      [-0.5, -0.866, 0],
    ],
    4: [
      [0, 1, 0],
      [0.943, -0.333, 0],
      [-0.471, -0.333, 0.816],
      [-0.471, -0.333, -0.816],
    ],
    5: [
      [1, 0, 0],
      [-0.5, 0, 0.866],
      [-0.5, 0, -0.866],
      [0, 1, 0],
      [0, -1, 0],
    ],
    6: [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
      [0, 1, 0],
      [0, -1, 0],
    ],
  };
  const RX = [
    {
      n: "H₂ + O₂ → H₂O",
      sp: [
        ["H₂", { H: 2 }],
        ["O₂", { O: 2 }],
        ["H₂O", { H: 2, O: 1 }],
      ],
      L: 2,
    },
    {
      n: "CH₄ + O₂ → CO₂ + H₂O",
      sp: [
        ["CH₄", { C: 1, H: 4 }],
        ["O₂", { O: 2 }],
        ["CO₂", { C: 1, O: 2 }],
        ["H₂O", { H: 2, O: 1 }],
      ],
      L: 2,
    },
    {
      n: "N₂ + H₂ → NH₃",
      sp: [
        ["N₂", { N: 2 }],
        ["H₂", { H: 2 }],
        ["NH₃", { N: 1, H: 3 }],
      ],
      L: 2,
    },
    {
      n: "Fe + O₂ → Fe₂O₃",
      sp: [
        ["Fe", { Fe: 1 }],
        ["O₂", { O: 2 }],
        ["Fe₂O₃", { Fe: 2, O: 3 }],
      ],
      L: 2,
    },
  ];
  const ATOM = {
    bohr: (S) => ({
      c: [
        ["Z", "Protons", 1, 20, 1, 6, "", [1, 36]],
        ["N", "Neutrons", 0, 22, 1, 6, ""],
        ["E", "Electrons", 0, 20, 1, 6, ""],
      ],
      init: () => ({ t: 0 }),
      step(s, p, dt) {
        s.t += dt;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const cx = W / 2,
          cy = H / 2,
          R = Math.min(W, H) / 2 - 16,
          nr = Math.sqrt(p.Z + p.N) * 4.5 + 6;
        let pc = 0,
          nc = 0;
        for (let i = 0; i < p.Z + p.N; i++) {
          const isP = (i % 2 === 0 && pc < p.Z) || nc >= p.N;
          isP ? pc++ : nc++;
          const a = i * 2.4,
            r = Math.sqrt(i) * 4.6;
          dot(
            x,
            cx + r * Math.cos(a),
            cy + r * Math.sin(a),
            4.6,
            isP ? K.cor : K.mut,
          );
        }
        const cap = [2, 8, 8, 2];
        let e = p.E;
        cap.forEach((c, i) => {
          const n = Math.min(c, e);
          e -= n;
          if (n <= 0) return;
          const r = nr + 12 + ((i + 1) * (R - nr - 12)) / 4.3;
          x.beginPath();
          x.arc(cx, cy, r, 0, TAU);
          x.strokeStyle = K.line;
          x.stroke();
          for (let j = 0; j < n; j++) {
            const a = (j / n) * TAU + s.t * 0.3 * (i % 2 ? 1 : -1);
            dot(x, cx + r * Math.cos(a), cy + r * Math.sin(a), 4.5, K.acc);
          }
        });
      },
      read: (s, p) => {
        const ch = p.Z - p.E,
          cap = [2, 8, 8, 2];
        let e = p.E;
        const sh = [];
        cap.forEach((c) => {
          const n = Math.min(c, e);
          if (n > 0) sh.push(n);
          e -= n;
        });
        return [
          ["Element", `${ELN[p.Z - 1]} (${EL[p.Z - 1]})`],
          [
            "Mass number",
            String(p.Z + p.N) + ` (${ELN[p.Z - 1].toLowerCase()}-${p.Z + p.N})`,
          ],
          [
            "Charge",
            ch === 0 ? "neutral atom" : ch > 0 ? `${ch}+ ion` : `${-ch}− ion`,
          ],
          ["Electron shells", sh.join(", ") || "none"],
        ];
      },
    }),
    levels: (S) => ({
      c: [
        ["hi", "Upper level n", 2, 6, 1, 3, ""],
        ["lo", "Lower level n", 1, 5, 1, 2, ""],
      ],
      init: () => ({ t: 0 }),
      step(s, p, dt) {
        s.t = (s.t + dt) % 2.4;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const lo = Math.min(p.lo, p.hi - 1),
          E = (n) => -13.6 / (n * n),
          Y = (e) =>
            24 + (1 - (e + 13.6) / 13.6) * 0 + H * 0.72 * (-e / 13.6) + 0,
          gx = W * 0.1,
          gw = W * 0.42;
        for (let n = 1; n <= 6; n++) {
          const y = H * 0.78 - ((E(n) + 13.6) / 13.6) * (H * 0.7);
          line(
            x,
            [
              [gx, y],
              [gx + gw, y],
            ],
            n === lo || n === p.hi ? K.ink : K.line,
            n === lo || n === p.hi ? 2.5 : 1.2,
          );
          txt(x, "n = " + n, gx - 6, y + 4, K.mut, 11, "right");
        }
        const yh = H * 0.78 - ((E(p.hi) + 13.6) / 13.6) * (H * 0.7),
          yl = H * 0.78 - ((E(lo) + 13.6) / 13.6) * (H * 0.7),
          k = clamp(s.t / 1, 0, 1);
        dot(x, gx + gw * 0.5, yh + (yl - yh) * k, 7, K.acc);
        const de = 13.6 * (1 / (lo * lo) - 1 / (p.hi * p.hi)),
          wl = 1240 / de,
          vis = wl >= 380 && wl <= 750;
        if (s.t > 1) {
          const c = vis ? OB.H.wl2rgb(wl) : K.cor;
          line(
            x,
            [...Array(40).keys()].map((i) => [
              gx + gw * 0.5 + i * 4,
              yl - Math.sin(i * 0.9) * 6 - (s.t - 1) * 30,
            ]),
            c,
            2.5,
          );
        }
        const sx = W * 0.6,
          sw = W * 0.36,
          sy = H * 0.82;
        const g = x.createLinearGradient(sx, 0, sx + sw, 0);
        [
          [0, "#8a2be2"],
          [0.2, "#0000ff"],
          [0.45, "#00ff00"],
          [0.65, "#ffff00"],
          [0.85, "#ff7f00"],
          [1, "#ff0000"],
        ].forEach(([o, c]) => g.addColorStop(o, c));
        x.fillStyle = "#111";
        x.fillRect(sx, sy, sw, 22);
        if (vis) {
          x.fillStyle = OB.H.wl2rgb(wl);
          x.fillRect(sx + ((wl - 380) / 370) * sw - 2, sy, 4, 22);
        }
        txt(x, "visible spectrum (380-750 nm)", sx, sy - 6, K.mut, 11);
      },
      read: (s, p) => {
        const lo = Math.min(p.lo, p.hi - 1),
          de = 13.6 * (1 / (lo * lo) - 1 / (p.hi * p.hi)),
          wl = 1240 / de;
        return [
          ["Photon energy", f(de, 2) + " eV"],
          ["Wavelength", f(wl, 0) + " nm"],
          [
            "Series",
            ["Lyman", "Balmer", "Paschen", "Brackett", "Pfund"][lo - 1],
          ],
          [
            "Region",
            wl < 380 ? "ultraviolet" : wl <= 750 ? "visible" : "infrared",
          ],
        ];
      },
    }),
    trend: (S) => ({
      c: [
        [
          "pr",
          "Property",
          "sel",
          [
            "Atomic radius (pm)",
            "First ionisation energy (kJ/mol)",
            "Electronegativity (Pauling)",
          ],
          0,
        ],
        ["Z", "Highlight element", 1, 20, 1, 11, "", [1, 20]],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const d = [TR.rad, TR.ie, TR.en][p.pr],
          mx = Math.max(...d) * 1.12,
          b = box(
            x,
            W,
            H,
            K,
            [0.4, 20.6],
            [0, mx],
            "Atomic number",
            "",
            [1, 3, 5, 10, 11, 18, 19].map((z) => [z, EL[z - 1]]),
          );
        d.forEach((v, i) => {
          const z = i + 1,
            w = (b.X(1) - b.X(0)) * 0.78,
            per = z <= 2 ? 1 : z <= 10 ? 2 : z <= 18 ? 3 : 4;
          x.fillStyle =
            z === p.Z ? K.cor : [K.acc, K.grn, K.acc, K.grn][per - 1];
          x.globalAlpha = z === p.Z ? 1 : 0.7;
          if (v) x.fillRect(b.X(z) - w / 2, b.Y(v), w, b.B - b.Y(v));
          x.globalAlpha = 1;
        });
      },
      read: (s, p) => {
        const d = [TR.rad, TR.ie, TR.en][p.pr],
          v = d[p.Z - 1];
        return [
          ["Element", ELN[p.Z - 1]],
          ["Value", v ? String(v) : "not defined (noble gas)"],
          [
            "Across a period",
            ["radius shrinks", "energy rises", "electronegativity rises"][p.pr],
          ],
          [
            "Down a group",
            ["radius grows", "energy falls", "electronegativity falls"][p.pr],
          ],
        ];
      },
    }),
    orbital: (S) => ({
      c: [["Z", "Atomic number", 1, 36, 1, 8, "", [1, 36]]],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const cf = config(p.Z),
          full = SUBS.map(([n, c]) => [
            n,
            c,
            (cf.find((q) => q[0] === n) || [n, 0])[1],
          ]),
          bw = Math.min(34, (W - 140) / 10),
          rows = full.length,
          rh = Math.min(40, (H - 30) / rows);
        full.forEach(([n, c, e], i) => {
          const y = H - 20 - (i + 0.5) * rh,
            bx = 80,
            nb = c / 2;
          txt(x, n, bx - 12, y + 5, K.ink, 14, "right", 700);
          const fill = [];
          for (let k = 0; k < nb; k++) fill.push(0);
          for (let k = 0; k < e; k++) fill[k % nb]++;
          for (let k = 0; k < nb; k++) {
            const X = bx + k * bw;
            x.strokeStyle = K.ink;
            x.strokeRect(X, y - rh * 0.38, bw - 2, rh * 0.76);
            if (fill[k] > 0)
              arrow(
                x,
                X + bw * 0.32,
                y + rh * 0.25,
                X + bw * 0.32,
                y - rh * 0.25,
                K.acc,
                2,
              );
            if (fill[k] > 1)
              arrow(
                x,
                X + bw * 0.66,
                y - rh * 0.25,
                X + bw * 0.66,
                y + rh * 0.25,
                K.cor,
                2,
              );
          }
        });
      },
      read: (s, p) => {
        const cf = config(p.Z),
          str = cf.map(([n, e]) => n + e).join(" ");
        let un = 0;
        cf.forEach(([n, e]) => {
          const nb = { s: 1, p: 3, d: 5 }[n[1]];
          un += e <= nb ? e : 2 * nb - e;
        });
        return [
          ["Element", ELN[p.Z - 1]],
          [
            "Configuration",
            str.replace(/(\d+)$|(?<=[spd])(\d+)/g, (m) =>
              m.replace(
                /./g,
                (c) =>
                  ({
                    0: "⁰",
                    1: "¹",
                    2: "²",
                    3: "³",
                    4: "⁴",
                    5: "⁵",
                    6: "⁶",
                    7: "⁷",
                    8: "⁸",
                    9: "⁹",
                  })[c],
              ),
            ),
          ],
          ["Unpaired electrons", String(un)],
          [
            "Note",
            p.Z === 24 || p.Z === 29
              ? "exception: half or full 3d is more stable"
              : "filled in order of energy",
          ],
        ];
      },
    }),
    photo: (S) => {
      const MT = [
        ["Caesium", 2.1],
        ["Sodium", 2.3],
        ["Zinc", 4.3],
        ["Copper", 4.7],
      ];
      return {
        c: [
          ["lam", "Light wavelength", 150, 700, 5, 400, "nm"],
          ["I", "Brightness", 0, 100, 5, 50, "%"],
          ["met", "Metal", "sel", MT.map((a) => `${a[0]} (${a[1]} eV)`), 1],
        ],
        init: () => ({ t: 0, e: [], ph: [] }),
        step(s, p, dt) {
          s.t += dt;
          const E = 1240 / p.lam,
            KE = E - MT[p.met][1];
          if (Math.random() < (p.I / 100) * dt * 12) s.ph.push({ x: 0 });
          s.ph.forEach((q) => (q.x += dt * 1.2));
          s.ph = s.ph.filter((q) => {
            if (q.x >= 1) {
              if (KE > 0)
                s.e.push({ x: 0, y: Math.random(), v: Math.sqrt(KE) });
              return false;
            }
            return true;
          });
          s.e.forEach((q) => (q.x += q.v * dt * 0.5));
          s.e = s.e.filter((q) => q.x < 1);
        },
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const px = W * 0.55,
            c = p.lam >= 380 && p.lam <= 700 ? OB.H.wl2rgb(p.lam) : "#8a4dff",
            PC = {
              Caesium: "#e6d39a",
              Sodium: "#dfe3e8",
              Zinc: "#a8b3bd",
              Copper: "#c8743a",
            };
          x.save();
          rr(x, W * 0.1, H * 0.12, W * 0.86, H * 0.78, H * 0.3);
          x.fillStyle = "rgba(215,232,245,.35)";
          x.fill();
          x.strokeStyle = "rgba(120,150,175,.7)";
          x.lineWidth = 4;
          x.stroke();
          x.strokeStyle = "rgba(255,255,255,.85)";
          x.lineWidth = 1.5;
          x.stroke();
          x.fillStyle = "rgba(255,255,255,.35)";
          x.fillRect(W * 0.2, H * 0.15, W * 0.6, 4);
          x.restore();
          txt(x, "vacuum", W * 0.8, H * 0.86, K.mut, 11, "center");
          block(x, 8, 16, 44, 48, "#2f3640");
          {
            const g = x.createRadialGradient(
              40,
              40,
              2,
              40,
              40,
              26 * (0.5 + p.I / 100),
            );
            g.addColorStop(0, "#ffffff");
            g.addColorStop(0.3, c);
            g.addColorStop(1, "rgba(0,0,0,0)");
            x.fillStyle = g;
            x.beginPath();
            x.arc(40, 40, 26 * (0.5 + p.I / 100), 0, TAU);
            x.fill();
          }
          x.save();
          x.globalAlpha = (0.12 * p.I) / 100;
          x.fillStyle = c;
          x.beginPath();
          x.moveTo(52, 30);
          x.lineTo(px, H * 0.18);
          x.lineTo(px, H * 0.82);
          x.lineTo(52, 52);
          x.closePath();
          x.fill();
          x.restore();
          s.ph.forEach((q) => {
            const X = 40 + q.x * (px - 40),
              Y = 40 + q.x * (H * 0.5 - 40);
            line(
              x,
              [...Array(10).keys()].map((i) => [
                X + i * 2,
                Y + i * 1.6 + Math.sin(i) * 3,
              ]),
              c,
              2,
            );
          });
          metalRect(x, px, H * 0.2, 16, H * 0.6, true, PC[MT[p.met][0]]);
          metalRect(x, W * 0.9, H * 0.25, 10, H * 0.5, true, "#9aa3ad");
          txt(x, MT[p.met][0], px + 8, H * 0.85, K.ink, 12, "center");
          s.e.forEach((q) => {
            const X = px + 20 + q.x * (W * 0.9 - px - 24),
              Y = H * 0.2 + q.y * H * 0.6;
            x.save();
            x.shadowColor = "#59a8ff";
            x.shadowBlur = 8;
            dot(x, X, Y, 3.5, "#59a8ff");
            x.restore();
          });
        },
        read(s, p) {
          const E = 1240 / p.lam,
            KE = E - MT[p.met][1];
          return [
            ["Photon energy hf", f(E, 2) + " eV"],
            ["Work function", MT[p.met][1] + " eV"],
            ["Max kinetic energy", KE > 0 ? f(KE, 2) + " eV" : "none emitted"],
            ["Brighter light means", "more electrons, not faster ones"],
          ];
        },
      };
    },
    ruth: (S) => ({
      c: [
        ["E", "Alpha particle energy", 1, 10, 0.5, 5, "MeV"],
        ["Z", "Nucleus charge", 10, 92, 1, 79, "", [1, 118]],
      ],
      init: () => ({ a: [], n: 0, d10: 0, d90: 0 }),
      step(s, p, dt) {
        if (Math.random() < dt * 14 && s.a.length < 40)
          s.a.push({
            x: -1,
            y: (Math.random() - 0.5) * 1.1,
            vx: 1,
            vy: 0,
            tr: [],
          });
        const k = (0.0009 * p.Z) / p.E;
        s.a.forEach((q) => {
          for (let i = 0; i < 10; i++) {
            const h = dt * 0.08,
              r2 = q.x * q.x + q.y * q.y + 1e-5,
              r = Math.sqrt(r2);
            q.vx += ((k * q.x) / (r2 * r)) * h;
            q.vy += ((k * q.y) / (r2 * r)) * h;
            const sp = Math.hypot(q.vx, q.vy);
            q.vx /= sp;
            q.vy /= sp;
            q.x += q.vx * h * 10;
            q.y += q.vy * h * 10;
          }
          q.tr.push([q.x, q.y]);
          if (q.tr.length > 80) q.tr.shift();
        });
        s.a = s.a.filter((q) => {
          if (Math.abs(q.x) > 1.05 || Math.abs(q.y) > 0.7) {
            s.n++;
            const ang = Math.acos(clamp(q.vx, -1, 1)) / R2;
            if (ang > 10) s.d10++;
            if (ang > 90) s.d90++;
            return false;
          }
          return true;
        });
      },
      draw(x, W, H, s, p, K) {
        OB.H.scene(x, W, H, { scene: "optics" });
        const sc = W / 2.1,
          P = (q) => [W / 2 + q[0] * sc, H / 2 + q[1] * sc];
        x.save();
        x.globalCompositeOperation = "lighter";
        s.a.forEach((q) => {
          const t = q.tr.map(P);
          for (let i = 1; i < t.length; i++) {
            x.strokeStyle = `rgba(120,210,255,${(i / t.length) * 0.9})`;
            x.lineWidth = 1.6;
            x.beginPath();
            x.moveTo(...t[i - 1]);
            x.lineTo(...t[i]);
            x.stroke();
          }
          const hd = P([q.x, q.y]),
            g = x.createRadialGradient(...hd, 0, ...hd, 7);
          g.addColorStop(0, "rgba(220,245,255,1)");
          g.addColorStop(1, "rgba(80,180,255,0)");
          x.fillStyle = g;
          x.beginPath();
          x.arc(...hd, 7, 0, TAU);
          x.fill();
        });
        x.restore();
        {
          const g = x.createRadialGradient(W / 2, H / 2, 1, W / 2, H / 2, 26);
          g.addColorStop(0, "rgba(255,200,80,.7)");
          g.addColorStop(1, "rgba(255,160,40,0)");
          x.fillStyle = g;
          x.beginPath();
          x.arc(W / 2, H / 2, 26, 0, TAU);
          x.fill();
        }
        sphere(x, W / 2, H / 2, 7, "#e8a33a");
        txt(
          x,
          "gold nucleus (zoomed in; really 10 000× smaller than the atom)",
          W / 2 + 14,
          H / 2 - 12,
          "#c9ced6",
          11,
        );
        block(x, 4, H / 2 - H * 0.3, 14, H * 0.6, "#5b616b");
        txt(x, "α source", 11, H / 2 + H * 0.3 + 16, "#c9ced6", 11, "center");
      },
      read: (s, p) => [
        ["Alphas fired", String(s.n)],
        ["Deflected over 10°", s.n ? f((s.d10 / s.n) * 100, 1) + "%" : "—"],
        [
          "Bounced back (over 90°)",
          s.n ? f((s.d90 / s.n) * 100, 2) + "%" : "—",
        ],
        ["Closest approach (head-on)", f((1.44 * 2 * p.Z) / p.E, 0) + " fm"],
      ],
    }),
    vsepr: (S) => ({
      c: [
        ["bp", "Bonding pairs", 2, 6, 1, 4, ""],
        ["lp", "Lone pairs", 0, 3, 1, 0, ""],
      ],
      init: () => ({ t: 0 }),
      step(s, p, dt) {
        s.t += dt;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const n = p.bp + p.lp,
          key = p.bp + "," + p.lp;
        if (!VS[key]) {
          txt(
            x,
            "No common shape with this many electron pairs. Try fewer.",
            W / 2,
            H / 2,
            K.cor,
            14,
            "center",
            600,
          );
          return;
        }
        const D = DOM[n],
          cx = W / 2,
          cy = H / 2,
          R = Math.min(W, H) * 0.32,
          a = s.t * 0.5,
          idx = D.map((d, i) => i),
          lone =
            n === 5
              ? [1, 2, 0].slice(0, p.lp)
              : n === 6
                ? [4, 5, 0].slice(0, p.lp)
                : idx.slice(n - p.lp);
        const pts = D.map((d, i) => {
          const X = d[0] * Math.cos(a) - d[2] * Math.sin(a),
            Z = d[0] * Math.sin(a) + d[2] * Math.cos(a);
          return { X: cx + X * R, Y: cy - d[1] * R, Z, lp: lone.includes(i) };
        }).sort((u, v) => u.Z - v.Z);
        pts.forEach((q) => {
          if (q.Z < 0) draw1(q);
        });
        dot(x, cx, cy, 22, K.ink);
        pts.forEach((q) => {
          if (q.Z >= 0) draw1(q);
        });
        function draw1(q) {
          if (q.lp) {
            x.fillStyle = K.yel;
            x.globalAlpha = 0.7;
            x.beginPath();
            x.ellipse(
              (cx + q.X) / 2 + (q.X - cx) * 0.15,
              (cy + q.Y) / 2 + (q.Y - cy) * 0.15,
              16,
              10,
              Math.atan2(q.Y - cy, q.X - cx),
              0,
              TAU,
            );
            x.fill();
            x.globalAlpha = 1;
          } else {
            line(
              x,
              [
                [cx, cy],
                [q.X, q.Y],
              ],
              K.mut,
              5,
            );
            dot(x, q.X, q.Y, 13 + q.Z * 3, K.acc);
          }
        }
      },
      read: (s, p) => {
        const v = VS[p.bp + "," + p.lp];
        return v
          ? [
              ["Shape", v[0]],
              ["Bond angle", v[1] + "°"],
              ["Example", v[2]],
              ["Electron pairs", String(p.bp + p.lp)],
            ]
          : [["Shape", "—"]];
      },
    }),
    molar: (S) => {
      const NM = {
        C6H12O6: "glucose",
        H2O: "water",
        CO2: "carbon dioxide",
        CH4: "methane",
        C2H6O: "ethanol",
        H3N: "ammonia",
        C12H22O11: "sucrose",
        C2H6: "ethane",
        O2: "oxygen",
        C3H8: "propane",
        C2H4O2: "ethanoic acid",
        CH4N2O: "urea",
      };
      return {
        c: [
          ["C", "Carbon atoms", 0, 12, 1, 6, ""],
          ["H", "Hydrogen atoms", 0, 24, 1, 12, ""],
          ["O", "Oxygen atoms", 0, 12, 1, 6, ""],
          ["N", "Nitrogen atoms", 0, 6, 1, 0, ""],
        ],
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const all = [
            ["C", p.C, "#333"],
            ["H", p.H, "#ddd"],
            ["N", p.N, "#2b6cff"],
            ["O", p.O, "#e8452a"],
          ];
          let i = 0;
          const cols = Math.floor((W - 30) / 30);
          all.forEach(([e, n, c]) => {
            for (let k = 0; k < n; k++, i++) {
              const X = 20 + (i % cols) * 30,
                Y = 50 + Math.floor(i / cols) * 30;
              dot(x, X, Y, 12, c);
              x.strokeStyle = K.ink;
              x.beginPath();
              x.arc(X, Y, 12, 0, TAU);
              x.stroke();
              txt(
                x,
                e,
                X,
                Y + 4,
                e === "H" ? "#111" : "#fff",
                11,
                "center",
                700,
              );
            }
          });
          const fm =
            (p.C ? "C" + (p.C > 1 ? p.C : "") : "") +
            (p.H ? "H" + (p.H > 1 ? p.H : "") : "") +
            (p.N ? "N" + (p.N > 1 ? p.N : "") : "") +
            (p.O ? "O" + (p.O > 1 ? p.O : "") : "");
          txt(
            x,
            fm.replace(/\d+/g, (d) =>
              d.replace(/./g, (c) => "₀₁₂₃₄₅₆₇₈₉"[c]),
            ) || "—",
            20,
            28,
            K.ink,
            20,
            "left",
            700,
          );
        },
        read(s, p) {
          const M = 12.01 * p.C + 1.008 * p.H + 16 * p.O + 14.01 * p.N,
            hill =
              (p.C ? "C" + (p.C > 1 ? p.C : "") : "") +
              (p.H ? "H" + (p.H > 1 ? p.H : "") : "") +
              (p.N ? "N" + (p.N > 1 ? p.N : "") : "") +
              (p.O ? "O" + (p.O > 1 ? p.O : "") : ""),
            alt =
              (p.H ? "H" + (p.H > 1 ? p.H : "") : "") +
              (p.N ? "N" + (p.N > 1 ? p.N : "") : "");
          return [
            ["Molar mass", f(M, 2) + " g/mol"],
            [
              "% carbon by mass",
              M ? f(((12.01 * p.C) / M) * 100, 1) + "%" : "—",
            ],
            ["Atoms", String(p.C + p.H + p.O + p.N)],
            ["Known as", NM[hill] || NM[alt] || "—"],
          ];
        },
      };
    },
    bal: (S) => ({
      c: [
        ["rx", "Reaction", "sel", RX.map((r) => r.n), 0],
        ["a", "Coefficient 1", 1, 6, 1, 1, ""],
        ["b", "Coefficient 2", 1, 6, 1, 1, ""],
        ["c", "Coefficient 3", 1, 6, 1, 1, ""],
        ["d", "Coefficient 4", 1, 6, 1, 1, ""],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const r = RX[p.rx],
          co = [p.a, p.b, p.c, p.d],
          cnt = (side) => {
            const o = {};
            r.sp.forEach(([n, el], i) => {
              if (i < r.L === side)
                for (const e in el) o[e] = (o[e] || 0) + el[e] * co[i];
            });
            return o;
          },
          L = cnt(true),
          R = cnt(false),
          els = [...new Set([...Object.keys(L), ...Object.keys(R)])];
        const eq = r.sp
          .map(([n], i) => (co[i] > 1 ? co[i] : "") + n)
          .reduce(
            (a, t, i) => a + (i === 0 ? "" : i === r.L ? " → " : " + ") + t,
            "",
          );
        txt(x, eq, W / 2, 40, K.ink, Math.min(26, W / 18), "center", 700);
        els.forEach((e, i) => {
          const y = 90 + i * 36,
            ok = L[e] === R[e];
          txt(x, e, W * 0.3, y, K.ink, 16, "center", 700);
          txt(x, String(L[e] || 0), W * 0.45, y, K.acc, 16, "center", 700);
          txt(x, String(R[e] || 0), W * 0.6, y, K.cor, 16, "center", 700);
          txt(
            x,
            ok ? "✓" : "✗",
            W * 0.72,
            y,
            ok ? K.grn : K.cor,
            18,
            "center",
            700,
          );
        });
        txt(x, "left", W * 0.45, 68, K.mut, 12, "center");
        txt(x, "right", W * 0.6, 68, K.mut, 12, "center");
      },
      read(s, p) {
        const r = RX[p.rx],
          co = [p.a, p.b, p.c, p.d],
          cnt = (side) => {
            const o = {};
            r.sp.forEach(([n, el], i) => {
              if (i < r.L === side)
                for (const e in el) o[e] = (o[e] || 0) + el[e] * co[i];
            });
            return o;
          },
          L = cnt(true),
          R = cnt(false),
          ok = Object.keys({ ...L, ...R }).every((e) => L[e] === R[e]);
        return [
          ["Balanced?", ok ? "yes" : "no"],
          [
            "Atoms on the left",
            Object.entries(L)
              .map(([e, n]) => e + n)
              .join(" "),
          ],
          [
            "Atoms on the right",
            Object.entries(R)
              .map(([e, n]) => e + n)
              .join(" "),
          ],
          ["Hint", "change coefficients, never formulae"],
        ];
      },
    }),
    limit: (S) => ({
      c: [
        ["h", "Hydrogen, H₂", 0, 10, 0.5, 6, "mol"],
        ["o", "Oxygen, O₂", 0, 10, 0.5, 2, "mol"],
      ],
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const w = Math.min(p.h, 2 * p.o),
          hl = p.h - w,
          ol = p.o - w / 2,
          mx = Math.max(10, p.h, p.o, w),
          bw = (W - 80) / 7,
          by = H - 40,
          bh = H - 90,
          bar = (i, v, c, l) => {
            const X = 30 + i * bw;
            x.fillStyle = c;
            x.fillRect(X, by - (bh * v) / mx, bw * 0.8, (bh * v) / mx);
            txt(x, l, X + bw * 0.4, by + 16, K.mut, 11, "center");
            txt(
              x,
              f(v, 1),
              X + bw * 0.4,
              by - (bh * v) / mx - 6,
              K.ink,
              12,
              "center",
              600,
            );
          };
        txt(x, "Before", 30 + bw, 30, K.ink, 14, "center", 700);
        txt(x, "After", 30 + bw * 4.5, 30, K.ink, 14, "center", 700);
        bar(0, p.h, K.acc, "H₂");
        bar(1, p.o, K.cor, "O₂");
        bar(3.2, hl, K.acc, "H₂ left");
        bar(4.2, ol, K.cor, "O₂ left");
        bar(5.2, w, K.grn, "H₂O");
      },
      read: (s, p) => {
        const w = Math.min(p.h, 2 * p.o);
        return [
          ["Equation", "2H₂ + O₂ → 2H₂O"],
          [
            "Limiting reagent",
            p.h < 2 * p.o
              ? "hydrogen"
              : p.h > 2 * p.o
                ? "oxygen"
                : "neither (exact ratio)",
          ],
          ["Water formed", f(w, 1) + " mol (" + f(w * 18, 0) + " g)"],
          [
            "Left over",
            p.h > 2 * p.o
              ? f(p.h - w, 1) + " mol H₂"
              : f(p.o - w / 2, 1) + " mol O₂",
          ],
        ];
      },
    }),
  };
  OB.E.atom = mode(ATOM);

  /* ---------- circ: circuits and electrochemistry ---------- */
  const MET = [
    ["Magnesium", -2.37],
    ["Zinc", -0.76],
    ["Iron", -0.44],
    ["Lead", -0.13],
    ["Copper", 0.34],
    ["Silver", 0.8],
  ];
  function flow(x, path, ph, c) {
    let L = 0;
    const seg = [];
    for (let i = 1; i < path.length; i++) {
      const d = Math.hypot(
        path[i][0] - path[i - 1][0],
        path[i][1] - path[i - 1][1],
      );
      seg.push([path[i - 1], path[i], L, d]);
      L += d;
    }
    for (let d = ((ph % 22) + 22) % 22; d < L; d += 22) {
      const sg = seg.find((q) => d >= q[2] && d < q[2] + q[3]);
      if (!sg) continue;
      const t = (d - sg[2]) / sg[3];
      dot(
        x,
        sg[0][0] + (sg[1][0] - sg[0][0]) * t,
        sg[0][1] + (sg[1][1] - sg[0][1]) * t,
        3,
        c,
      );
    }
  }
  function resistor(x, X, Y, vert, K, lab) {
    x.fillStyle = K.bg;
    vert
      ? x.fillRect(X - 10, Y - 24, 20, 48)
      : x.fillRect(X - 24, Y - 10, 48, 20);
    x.strokeStyle = K.cor;
    x.lineWidth = 2.5;
    vert
      ? x.strokeRect(X - 8, Y - 22, 16, 44)
      : x.strokeRect(X - 22, Y - 8, 44, 16);
    x.lineWidth = 1;
    if (lab)
      txt(
        x,
        lab,
        vert ? X + 14 : X,
        vert ? Y + 4 : Y - 14,
        K.ink,
        12,
        vert ? "left" : "center",
        600,
      );
  }
  const CIRC = {
    sp: (S) => ({
      c: [
        ["lay", "Layout", "sel", ["Series", "Parallel"], 0],
        ["V", "Battery voltage", 1, 24, 0.5, 12, "V"],
        ["R1", "R1", 1, 50, 1, 10, "Ω"],
        ["R2", "R2", 1, 50, 1, 20, "Ω"],
        ["R3", "R3 (0 = not connected)", 0, 50, 1, 30, "Ω"],
      ],
      init: () => ({ ph: 0 }),
      step(s, p, dt) {
        s.ph += dt * 60;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const Rs = [p.R1, p.R2, p.R3].filter((r) => r > 0),
          L = 40,
          R = W - 40,
          T = 40,
          B = H - 40,
          cy = (T + B) / 2;
        if (p.lay === 0) {
          const Rt = Rs.reduce((a, b) => a + b, 0),
            I = p.V / Rt;
          line(
            x,
            [
              [L, T],
              [R, T],
              [R, B],
              [L, B],
              [L, T],
            ],
            K.ink,
            3,
          );
          flow(
            x,
            [
              [L, cy],
              [L, T],
              [R, T],
              [R, B],
              [L, B],
              [L, cy],
            ],
            -s.ph * I,
            K.acc,
          );
          Rs.forEach((r, i) =>
            resistor(
              x,
              L + ((i + 1) * (R - L)) / (Rs.length + 1),
              T,
              false,
              K,
              `${r} Ω: ${f(I * r, 2)} V`,
            ),
          );
          txt(x, f(I, 3) + " A", W / 2, cy + 8, K.acc, 22, "center", 700);
        } else {
          const xs = Rs.map(
            (r, i) => L + ((i + 1) * (R - L)) / (Rs.length + 1) + 20,
          );
          line(
            x,
            [
              [L, T],
              [xs[xs.length - 1], T],
            ],
            K.ink,
            3,
          );
          line(
            x,
            [
              [L, B],
              [xs[xs.length - 1], B],
            ],
            K.ink,
            3,
          );
          line(
            x,
            [
              [L, T],
              [L, B],
            ],
            K.ink,
            3,
          );
          Rs.forEach((r, i) => {
            line(
              x,
              [
                [xs[i], T],
                [xs[i], B],
              ],
              K.ink,
              3,
            );
            flow(
              x,
              [
                [L, T],
                [xs[i], T],
                [xs[i], B],
                [L, B],
              ],
              (-s.ph * p.V) / r,
              K.acc,
            );
            resistor(x, xs[i], cy, true, K, `${r} Ω: ${f(p.V / r, 2)} A`);
          });
        }
        x.fillStyle = K.bg;
        x.fillRect(L - 14, cy - 18, 28, 36);
        x.fillStyle = K.ink;
        x.fillRect(L - 16, cy - 6, 32, 4);
        x.fillRect(L - 9, cy + 4, 18, 4);
        txt(x, p.V + " V", L + 20, cy - 14, K.ink, 12, "left", 600);
      },
      read(s, p) {
        const Rs = [p.R1, p.R2, p.R3].filter((r) => r > 0);
        if (p.lay === 0) {
          const Rt = Rs.reduce((a, b) => a + b, 0),
            I = p.V / Rt;
          return [
            ["Total resistance", f(Rt, 1) + " Ω"],
            ["Current (same everywhere)", f(I, 3) + " A"],
            ["Voltages", Rs.map((r) => f(I * r, 2) + " V").join(" + ")],
            ["Sum of voltages", f(p.V, 2) + " V (Kirchhoff’s loop law)"],
          ];
        }
        const Rt = 1 / Rs.reduce((a, r) => a + 1 / r, 0),
          Is = Rs.map((r) => p.V / r);
        return [
          ["Total resistance", f(Rt, 2) + " Ω"],
          ["Total current", f(p.V / Rt, 3) + " A"],
          ["Branch currents", Is.map((i) => f(i, 2)).join(" + ") + " A"],
          ["Junction rule", "currents in = currents out"],
        ];
      },
    }),
    cell: (S) => ({
      c: [
        ["a", "Left electrode", "sel", MET.map((m) => m[0]), 1],
        ["b", "Right electrode", "sel", MET.map((m) => m[0]), 4],
      ],
      init: () => ({ ph: 0 }),
      step(s, p, dt) {
        s.ph += dt * 40;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const ea = MET[p.a][1],
          eb = MET[p.b][1],
          E = Math.abs(eb - ea),
          bw = W * 0.28,
          bh = H * 0.4,
          by = H - 24 - bh,
          lx = W * 0.12,
          rx = W - W * 0.12 - bw;
        [
          [lx, MET[p.a][0]],
          [rx, MET[p.b][0]],
        ].forEach(([X, n]) => {
          liquid(
            x,
            X,
            by + bh * 0.25,
            bw,
            bh * 0.75,
            n === "Copper" ? "cuso4" : "water",
            3,
          );
          metalRect(
            x,
            X + bw / 2 - 8,
            by - 30,
            16,
            bh * 0.8,
            true,
            MCOL[n] || "#9aa3ad",
          );
          glass(x, X, by, bw, bh);
          txt(x, n, X + bw / 2, H - 6, K.ink, 12, "center", 600);
        });
        [
          ["rgba(140,170,195,.8)", 14],
          ["rgba(245,240,225,.95)", 9],
          ["rgba(255,255,255,.7)", 2],
        ].forEach(([c, lw]) => {
          x.strokeStyle = c;
          x.lineWidth = lw;
          x.lineJoin = "round";
          x.beginPath();
          x.moveTo(lx + bw * 0.8, by + bh * 0.4);
          x.lineTo(lx + bw * 0.8, by - 10);
          x.lineTo(rx + bw * 0.2, by - 10);
          x.lineTo(rx + bw * 0.2, by + bh * 0.4);
          x.stroke();
        });
        x.lineWidth = 1;
        const path = [
          [lx + bw / 2, by - 30],
          [lx + bw / 2, 30],
          [rx + bw / 2, 30],
          [rx + bw / 2, by - 30],
        ];
        line(x, path, K.ink, 2);
        if (E > 0)
          flow(x, ea < eb ? path : path.slice().reverse(), s.ph, K.acc);
        x.save();
        x.shadowColor = "rgba(0,0,0,.3)";
        x.shadowBlur = 8;
        rr(x, W / 2 - 34, 8, 68, 44, 8);
        x.fillStyle = "#2f3640";
        x.fill();
        x.restore();
        rr(x, W / 2 - 28, 14, 56, 24, 4);
        x.fillStyle = "#b9d7a8";
        x.fill();
        txt(x, f(E, 2) + " V", W / 2, 31, "#1d2b14", 14, "center", 700);
        txt(x, "salt bridge", W / 2, by - 16, K.mut, 11, "center");
      },
      read: (s, p) => {
        const ea = MET[p.a][1],
          eb = MET[p.b][1],
          an = ea < eb ? MET[p.a][0] : MET[p.b][0],
          ca = ea < eb ? MET[p.b][0] : MET[p.a][0];
        return [
          ["Cell voltage", f(Math.abs(eb - ea), 2) + " V"],
          [
            "Negative electrode (anode)",
            p.a === p.b ? "—" : an + " (oxidised)",
          ],
          [
            "Positive electrode (cathode)",
            p.a === p.b ? "—" : ca + " (reduced)",
          ],
          ["Electrons flow", "from the more reactive metal"],
        ];
      },
    }),
    elec: (S) => {
      const EL2 = [
        ["Copper(II) sulfate", "copper metal", "oxygen gas"],
        ["Sodium chloride solution", "hydrogen gas", "chlorine gas"],
        ["Acidified water", "hydrogen gas", "oxygen gas"],
      ];
      return {
        c: [
          ["el", "Electrolyte", "sel", EL2.map((e) => e[0]), 0],
          ["I", "Current", 0.1, 5, 0.1, 1, "A"],
          ["t", "Time", 1, 60, 1, 10, "min"],
        ],
        init: () => ({ b: [] }),
        step(s, p, dt) {
          if (Math.random() < p.I * dt * 6)
            s.b.push({
              x: Math.random(),
              y: 0,
              k: Math.random() < (p.el === 0 ? 0 : 0.5) ? 0 : 1,
            });
          s.b.forEach((q) => (q.y += dt * 0.4));
          s.b = s.b.filter((q) => q.y < 1);
        },
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const bx = W * 0.2,
            bw = W * 0.6,
            by = H * 0.3,
            bh = H * 0.62;
          liquid(
            x,
            bx,
            by + bh * 0.12,
            bw,
            bh * 0.88,
            p.el === 0 ? "cuso4" : "water",
            4,
          );
          const cX = bx + bw * 0.28,
            aX = bx + bw * 0.72;
          metalRect(x, cX - 6, by - 20, 12, bh * 0.85, true, "#3a3f48");
          metalRect(x, aX - 6, by - 20, 12, bh * 0.85, true, "#3a3f48");
          if (p.el === 0) {
            const th = clamp((p.I * p.t) / 60, 0, 6);
            x.fillStyle = "#c87533";
            x.fillRect(cX - 6 - th, by + bh * 0.12, 12 + th * 2, bh * 0.7);
          }
          s.b.forEach((q) => {
            const X = (q.k ? aX : cX) + (q.x - 0.5) * 14,
              Y = by + bh * 0.8 - q.y * bh * 0.68;
            if (p.el === 0 && !q.k) return;
            x.beginPath();
            x.arc(X, Y, 3.5, 0, TAU);
            x.fillStyle =
              p.el === 1 && q.k
                ? "rgba(200,230,120,.45)"
                : "rgba(255,255,255,.4)";
            x.fill();
            x.strokeStyle = "rgba(255,255,255,.9)";
            x.stroke();
          });
          glass(x, bx, by, bw, bh);
          txt(x, "cathode (−)", cX, by - 26, K.acc, 12, "center", 600);
          txt(x, "anode (+)", aX, by - 26, K.cor, 12, "center", 600);
        },
        read(s, p) {
          const Q = p.I * p.t * 60,
            ne = Q / 96485,
            E = EL2[p.el],
            cat =
              p.el === 0
                ? f((ne / 2) * 63.5, 3) + " g of copper"
                : f((ne / 2) * 24000, 0) + " cm³ of hydrogen",
            an =
              p.el === 1
                ? f((ne / 2) * 24000, 0) + " cm³ of chlorine"
                : f((ne / 4) * 24000, 0) + " cm³ of oxygen";
          return [
            ["Charge passed", f(Q, 0) + " C"],
            ["Electrons", sig(ne, 3) + " mol"],
            ["At the cathode", cat],
            ["At the anode", an],
          ];
        },
      };
    },
  };
  OB.E.circ = mode(CIRC);

  /* ---------- gene: DNA, protein synthesis, mutation ---------- */
  const CODE =
      "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG",
    AA = {
      A: "Ala",
      R: "Arg",
      N: "Asn",
      D: "Asp",
      C: "Cys",
      Q: "Gln",
      E: "Glu",
      G: "Gly",
      H: "His",
      I: "Ile",
      L: "Leu",
      K: "Lys",
      M: "Met",
      F: "Phe",
      P: "Pro",
      S: "Ser",
      T: "Thr",
      W: "Trp",
      Y: "Tyr",
      V: "Val",
      "*": "Stop",
    };
  const tr = (c) => {
    const m = { T: 0, U: 0, C: 1, A: 2, G: 3 };
    return CODE[m[c[0]] * 16 + m[c[1]] * 4 + m[c[2]]];
  };
  const translate = (seq) => {
    const o = [];
    for (let i = 0; i + 3 <= seq.length; i += 3) {
      const a = tr(seq.slice(i, i + 3));
      o.push(AA[a]);
      if (a === "*") break;
    }
    return o;
  };
  const COMP = { A: "T", T: "A", G: "C", C: "G" },
    BC = {
      A: "#e8452a",
      T: "#2b3cff",
      U: "#7d4dff",
      G: "#138a52",
      C: "#f2b705",
    };
  const rseq = (n) =>
    [...Array(n)].map(() => "ATGC"[Math.floor(Math.random() * 4)]).join("");
  function strand(x, seq, X, Y, w, K, lab) {
    const cw = Math.min(28, w / seq.length);
    [...seq].forEach((b, i) => {
      x.fillStyle = BC[b] || K.mut;
      x.fillRect(X + i * cw + 1, Y, cw - 2, cw);
      txt(
        x,
        b,
        X + i * cw + cw / 2,
        Y + cw * 0.7,
        "#fff",
        Math.min(14, cw * 0.55),
        "center",
        700,
      );
    });
    if (lab) txt(x, lab, X, Y - 6, K.mut, 11);
    return cw;
  }
  const GENE = {
    pair: (S) => ({
      c: [
        ["len", "Strand length", 6, 24, 1, 12, "bases"],
        [
          "show",
          "Show",
          "sel",
          ["DNA double strand", "Transcription to mRNA"],
          0,
        ],
      ],
      init: (p) => ({ s: rseq(p.len) }),
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const w = W - 40,
          cw = strand(
            x,
            s.s,
            20,
            H * 0.25,
            w,
            K,
            p.show ? "DNA template strand" : "DNA strand 1",
          );
        const c = [...s.s]
          .map((b) =>
            p.show ? { A: "U", T: "A", G: "C", C: "G" }[b] : COMP[b],
          )
          .join("");
        const nb = s.s.length;
        line(
          x,
          [
            [20, H * 0.25 - 9],
            [20 + nb * cw, H * 0.25 - 9],
          ],
          "#8f7fd0",
          6,
        );
        if (!p.show)
          line(
            x,
            [
              [20, H * 0.55 + cw + 9],
              [20 + nb * cw, H * 0.55 + cw + 9],
            ],
            "#8f7fd0",
            6,
          );
        for (let i = 0; i < nb; i++) {
          const X = 20 + i * cw + cw / 2,
            hb = s.s[i] === "G" || s.s[i] === "C" ? 3 : 2;
          dot(x, X, H * 0.25 - 9, 4.6, "#f2b705");
          if (!p.show) dot(x, X, H * 0.55 + cw + 9, 4.6, "#f2b705");
          for (let k = 0; k < hb; k++) {
            const o = (k - (hb - 1) / 2) * Math.min(5, cw * 0.16);
            line(
              x,
              [
                [X + o, H * 0.25 + cw + 3],
                [X + o, H * 0.55 - 3],
              ],
              "#7d8691",
              1.2,
              [3, 3],
            );
          }
        }
        if (W > 500) {
          txt(x, "sugar-phosphate backbone", 20, H * 0.25 - 18, K.mut, 11);
          txt(
            x,
            "hydrogen bonds: A-T has 2, G-C has 3",
            20 + nb * cw + 10,
            H * 0.4,
            K.mut,
            11,
          );
        }
        strand(
          x,
          c,
          20,
          H * 0.55,
          w,
          K,
          p.show ? "mRNA (U replaces T)" : "DNA strand 2 (complementary)",
        );
      },
      read: (s, p) => {
        const gc = [...s.s].filter((b) => b === "G" || b === "C").length;
        return [
          ["Sequence", s.s],
          ["GC content", Math.round((gc / s.s.length) * 100) + "%"],
          ["Pairing", p.show ? "A-U, T-A, G-C, C-G" : "A-T, G-C"],
          ["Press Reset", "for a new sequence"],
        ];
      },
    }),
    trans: (S) => ({
      c: [
        ["codons", "Codons in the mRNA", 3, 10, 1, 6, ""],
        ["sp", "Ribosome speed", 0.5, 3, 0.5, 1, "codons/s"],
      ],
      init(p) {
        let m = "AUG";
        for (let i = 1; i < p.codons - 1; i++) {
          let c;
          do c = rseq(3).replace(/T/g, "U");
          while (tr(c) === "*");
          m += c;
        }
        m += "UAA";
        return { m, t: 0 };
      },
      step(s, p, dt) {
        s.t += dt * p.sp;
        if (s.t > s.m.length / 3 + 2) s.t = 0;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const cw = strand(x, s.m, 20, H * 0.55, W - 40, K, "mRNA"),
          k = Math.min(Math.floor(s.t), s.m.length / 3 - 1);
        x.strokeStyle = K.ink;
        x.lineWidth = 3;
        rr(x, 20 + k * 3 * cw - 6, H * 0.55 - 20, cw * 3 + 12, cw + 40, 14);
        x.stroke();
        x.lineWidth = 1;
        const aa = translate(s.m).slice(0, k + 1);
        aa.forEach((a, i) => {
          const X = 30 + i * Math.min(56, ((W - 60) / s.m.length) * 3);
          dot(
            x,
            X,
            H * 0.25,
            20,
            a === "Stop" ? K.cor : `hsl(${i * 47} 60% 55%)`,
          );
          txt(x, a, X, H * 0.25 + 4, "#fff", 11, "center", 700);
        });
        txt(x, "polypeptide chain", 20, H * 0.12, K.mut, 12);
      },
      read(s) {
        const k = Math.min(Math.floor(s.t), s.m.length / 3 - 1),
          cod = s.m.slice(k * 3, k * 3 + 3);
        return [
          ["Current codon", cod],
          ["Amino acid", AA[tr(cod)]],
          [
            "Chain so far",
            translate(s.m)
              .slice(0, k + 1)
              .filter((a) => a !== "Stop")
              .join("-"),
          ],
          ["Start / stop", "AUG starts, UAA stops"],
        ];
      },
    }),
    mut: (S) => {
      const G = "ATGGCTTGGAAACCCGGATAA";
      const mutate = (p) => {
        const i = p.pos - 1;
        if (p.ty === 0) return G;
        if (p.ty === 1)
          return (
            G.slice(0, i) +
            { A: "G", G: "A", C: "T", T: "C" }[G[i]] +
            G.slice(i + 1)
          );
        if (p.ty === 2) return G.slice(0, i + 1) + "A" + G.slice(i + 1);
        return G.slice(0, i) + G.slice(i + 1);
      };
      return {
        c: [
          [
            "ty",
            "Mutation",
            "sel",
            ["None", "Substitution", "Insertion", "Deletion"],
            1,
          ],
          ["pos", "Position", 1, 18, 1, 5, ""],
        ],
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const M = mutate(p),
            cw = Math.min(26, (W - 40) / (M.length + 1));
          strand(x, G, 20, H * 0.15, W - 40, K, "original gene");
          const cw2 = strand(x, M, 20, H * 0.48, W - 40, K, "mutated gene");
          for (let i = 0; i < M.length; i++)
            if (M[i] !== G[i]) {
              x.strokeStyle = K.yel;
              x.lineWidth = 3;
              x.strokeRect(20 + i * cw2, H * 0.48, cw2, cw2);
              x.lineWidth = 1;
              break;
            }
          [
            [G, H * 0.15],
            [M, H * 0.48],
          ].forEach(([q, y]) => {
            const a = translate(q);
            a.forEach((t, i) =>
              txt(
                x,
                t,
                20 + (i * 3 + 1.5) * cw2,
                y + cw2 + 18,
                t === "Stop" ? K.cor : K.ink,
                11,
                "center",
                600,
              ),
            );
          });
        },
        read(s, p) {
          const a = translate(G).join("-"),
            b = translate(mutate(p)).join("-");
          const ta = translate(G),
            tb = translate(mutate(p));
          let ef = "none";
          if (p.ty === 1)
            ef =
              a === b
                ? "silent (same amino acids)"
                : tb.length < ta.length
                  ? "nonsense (early stop)"
                  : "missense (one amino acid changes)";
          if (p.ty > 1) ef = "frameshift: every codon after it changes";
          return [
            ["Original protein", a],
            ["Mutant protein", b],
            ["Effect", ef],
            ["Type", ["—", "point mutation", "frameshift", "frameshift"][p.ty]],
          ];
        },
      };
    },
    crispr: (S) => {
      const G = "TACGGATCCAGTTGCAAGGTCTAGCATG",
        T0 = 8,
        GD = G.slice(T0, T0 + 8);
      return {
        c: [["pos", "Cas9 scanning position", 0, 18, 1, 3, ""]],
        init: () => ({ t: 0 }),
        step(s, p, dt) {
          s.t += dt;
        },
        draw(x, W, H, s, p, K) {
          grid(x, W, H, K);
          const cw = strand(x, G, 20, H * 0.42, W - 40, K, "target DNA"),
            ok = p.pos === T0;
          txt(
            x,
            "guide RNA: " + GD.replace(/T/g, "U"),
            20,
            H * 0.2,
            K.ink,
            15,
            "left",
            700,
          );
          x.fillStyle = ok ? K.grn : K.acc;
          x.globalAlpha = 0.3;
          rr(x, 20 + p.pos * cw - 6, H * 0.42 - 24, cw * 10 + 12, cw + 48, 16);
          x.fill();
          x.globalAlpha = 1;
          for (let i = 0; i < 8; i++) {
            const m = G[p.pos + i] === GD[i];
            txt(
              x,
              m ? "✓" : "✗",
              20 + (p.pos + i) * cw + cw / 2,
              H * 0.42 + cw + 18,
              m ? K.grn : K.cor,
              13,
              "center",
              700,
            );
          }
          if (ok) {
            const cx = 20 + (T0 + 5) * cw;
            line(
              x,
              [
                [cx, H * 0.42 - 14],
                [cx, H * 0.42 + cw + 30],
              ],
              K.cor,
              3,
              [4, 3],
            );
            txt(x, "cut", cx + 4, H * 0.42 + cw + 42, K.cor, 12, "left", 700);
          }
          txt(x, "PAM (NGG) must follow the target", 20, H - 14, K.mut, 12);
        },
        read(s, p) {
          let mm = 0;
          for (let i = 0; i < 8; i++) if (G[p.pos + i] !== GD[i]) mm++;
          const pam = G.slice(p.pos + 8, p.pos + 11);
          return [
            ["Mismatches", String(mm)],
            ["PAM after site", pam + (pam.slice(1) === "GG" ? " ✓" : " ✗")],
            [
              "Cas9 action",
              mm === 0 && pam.slice(1) === "GG"
                ? "cuts both strands"
                : "keeps scanning",
            ],
            ["Next", "cell repairs the cut, editing the gene"],
          ];
        },
      };
    },
    align: (S) => ({
      c: [
        ["mu", "Mutation rate", 0, 0.5, 0.01, 0.1, ""],
        ["len", "Sequence length", 10, 40, 1, 24, ""],
      ],
      init(p) {
        const a = rseq(p.len),
          b = [...a]
            .map((c) =>
              Math.random() < p.mu
                ? "ATGC".replace(c, "")[Math.floor(Math.random() * 3)]
                : c,
            )
            .join("");
        return { a, b };
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const cw = strand(x, s.a, 20, H * 0.25, W - 40, K, "species A");
        strand(x, s.b, 20, H * 0.55, W - 40, K, "species B");
        for (let i = 0; i < s.a.length; i++) {
          const m = s.a[i] === s.b[i];
          txt(
            x,
            m ? "|" : "×",
            20 + i * cw + cw / 2,
            H * 0.25 + cw + (H * 0.3 - cw) / 2 + 5,
            m ? K.grn : K.cor,
            14,
            "center",
            700,
          );
        }
      },
      read(s) {
        let m = 0;
        for (let i = 0; i < s.a.length; i++) if (s.a[i] === s.b[i]) m++;
        const id = (m / s.a.length) * 100;
        return [
          ["Identity", f(id, 0) + "%"],
          ["Differences", String(s.a.length - m)],
          [
            "Interpretation",
            id > 95
              ? "very closely related"
              : id > 80
                ? "related"
                : "distantly related",
          ],
          ["Press Reset", "for new sequences"],
        ];
      },
    }),
  };
  OB.E.gene = mode(GENE);
})();

/* Open Bench Labs: hands-on interaction layer.
   Adds drag, tap and hover to every simulation engine. Handlers mirror each engine's drawing geometry.
   drag(s, p, X, Y, W, H, phase) is called with phase 'down' | 'move' | 'up' in canvas pixels. */
(function () {
  const OB = window.OB,
    { TAU, R2, PI, clamp, sig, txt, dot, line, rr } = OB.H;
  const ctl = (o, k) => (o.c || []).find((c) => c[0] === k);
  function set(o, p, k, v) {
    if (!Number.isFinite(v)) return;
    const c = ctl(o, k);
    if (!c) {
      p[k] = v;
      return;
    }
    if (c[2] === "sel") {
      p[k] = clamp(Math.round(v), 0, c[3].length - 1);
      return;
    }
    const st = c[4];
    let r = Math.round((v - c[2]) / st) * st + c[2];
    p[k] = +clamp(r, c[2], c[3]).toFixed(6);
  }
  const cyc = (o, p, k) => {
    const c = ctl(o, k);
    if (!c) return;
    if (c[2] === "sel") p[k] = (p[k] + 1) % c[3].length;
    else p[k] = p[k] + c[4] > c[3] + 1e-9 ? c[2] : +(p[k] + c[4]).toFixed(6);
  };
  const deg = (a) => a / R2,
    hyp = Math.hypot,
    near = (X, Y, x, y, r) => hyp(X - x, Y - y) <= r;
  const inv = (s, X, Y) => (s._T && s._T.inv ? s._T.inv(X, Y) : null);
  const tapOnly = (fn, hint) => ({
    hint,
    drag(s, p, X, Y, W, H, ph) {
      if (ph === "down") fn(s, p, X, Y, W, H);
    },
  });
  const restart = (o, hint) =>
    tapOnly((s, p) => Object.assign(s, o.init(p)), hint);
  function label(x, X, Y, rows, W, K) {
    x.save();
    x.font = "600 12px Inter,sans-serif";
    const w = Math.max(...rows.map((r) => x.measureText(r[0]).width)) + 20,
      h = rows.length * 17 + 10;
    let bx = X + 12;
    if (bx + w > W - 6) bx = X - 12 - w;
    rr(x, bx, Y, w, h, 8);
    x.fillStyle = K.bg;
    x.globalAlpha = 0.94;
    x.fill();
    x.globalAlpha = 1;
    x.strokeStyle = K.line;
    x.stroke();
    rows.forEach((r, i) =>
      txt(x, r[0], bx + 10, Y + 19 + i * 17, r[1], 12, "left", 600),
    );
    x.restore();
  }
  function stir(arrs, s, X, Y, ph, b, guard) {
    if (ph === "down") {
      s._last = [X, Y];
      return;
    }
    if (ph !== "move" || !s._last) return;
    const dx = (X - s._last[0]) / b.w,
      dy = (Y - s._last[1]) / b.h,
      px = (X - b.x) / b.w,
      py = (Y - b.y) / b.h;
    s._last = [X, Y];
    arrs.forEach((a) =>
      (a || []).forEach((q) => {
        if (q.dead) return;
        const d = hyp(q.x - px, ((q.y - py) * b.h) / b.w);
        if (d < 0.09) {
          const k = 1 - d / 0.09,
            ox = q.x;
          q.x = clamp(q.x + dx * k, 0, 1);
          q.y = clamp(q.y + dy * k, 0, 1);
          q.vx += dx * 6 * k;
          q.vy += dy * 6 * k;
          const m = hyp(q.vx, q.vy);
          if (m > 3) {
            q.vx *= 3 / m;
            q.vy *= 3 / m;
          }
          if (guard && guard(ox, q.x)) q.x = ox;
        }
      }),
    );
  }
  function wrap(name, table) {
    const orig = OB.E[name];
    if (!orig) return;
    OB.E[name] = (S) => {
      const o = orig(S),
        h = (typeof S.m === "string" && table[S.m]) || table["*"],
        st0 = o.step,
        ext = h ? h(S, o, st0) || {} : {},
        d0 = o.draw;
      if (ext.drag) o.drag = ext.drag;
      if (ext.hint) o.hint = ext.hint;
      o.draw = function (x, W, H, s, p, K) {
        OB.H.last = null;
        d0.call(o, x, W, H, s, p, K);
        if (s && typeof s === "object") {
          s._T = OB.H.last;
          if (ext.post) ext.post(x, W, H, s, p, K);
          if (s._ptr && ext.ov) ext.ov(x, W, H, s, p, K);
        }
      };
      if (st0 || ext.step) {
        const fn = ext.step || st0;
        o.step = function (s, p, dt) {
          if (s._h && !ext.runHeld) return;
          fn.call(o, s, p, dt);
        };
      }
      return o;
    };
  }
  OB.IX = { set, label };

  /* ---------- graphs: drag the marker, hover for exact values ---------- */
  const keyOf = (m) => {
    if (!m) return null;
    const src = m.toString().replace(/\s+/g, "");
    const r =
      src.match(/^\(?p\)?=>p\.(\w+)$/) ||
      src.match(/^\(?p\)?=>Math\.min\(p\.(\w+),/);
    return r && r[1];
  };
  wrap("plot", {
    "*": (S, o) => {
      const key = keyOf(S.m),
        c = key && ctl(o, key),
        ok = c && c[2] !== "sel";
      return {
        hint: ok
          ? `Drag across the graph to change ${c[1].toLowerCase()}. Hover to read exact values.`
          : "Hover over the graph to read exact values.",
        drag: ok
          ? (s, p, X, Y, W, H, ph) => {
              const b = s._T;
              if (!b || ph === "up") return;
              set(o, p, key, b.Xi(clamp(X, b.L, b.R)));
            }
          : null,
        ov(x, W, H, s, p, K) {
          const b = s._T;
          if (!b || !S.f || !b.Xi) return;
          const [X, Y] = s._ptr;
          if (X < b.L || X > b.R || Y < b.T - 10 || Y > b.B + 6) return;
          const xv = b.Xi(X);
          let v = S.f(xv, p);
          v = Array.isArray(v) ? v : [v];
          const C = [K.acc, K.cor, K.grn, K.yel];
          line(
            x,
            [
              [X, b.T],
              [X, b.B],
            ],
            K.mut,
            1,
            [3, 3],
          );
          const XA = typeof S.x === "function" ? S.x(p) : S.x,
            rows = [
              [
                (XA[0] ? XA[0].replace(/ \(.*\)$/, "") : "x") +
                  " = " +
                  sig(xv, 4),
                K.ink,
              ],
            ];
          v.forEach((y, k) => {
            if (!Number.isFinite(y)) return;
            const col = S.col && S.col[k] ? K[S.col[k]] : C[k % 4],
              Yp = b.Y(y);
            if (Yp >= b.T - 6 && Yp <= b.B + 6) dot(x, X, Yp, 5, col);
            rows.push([((S.L && S.L[k]) || "value") + " = " + sig(y, 4), col]);
          });
          label(x, X, b.T, rows, W, K);
        },
      };
    },
  });
  wrap("ode", {
    "*": (S, o) => ({
      hint: "Hover over the graph to read the values at any moment. Change a setting to run it again.",
      ov(x, W, H, s, p, K) {
        const b = s._T;
        if (!b || !b.Xi || !s.h.length) return;
        const [X, Y] = s._ptr;
        if (X < b.L || X > b.R || Y < b.T - 10 || Y > b.B + 6) return;
        const t = b.Xi(X);
        let r = s.h[0];
        for (const q of s.h) {
          if (q[0] > t) break;
          r = q;
        }
        if (t > r[0] + S.T * 0.02) return;
        const C = [K.acc, K.cor, K.grn, K.yel],
          rows = [["time = " + sig(r[0], 3) + " " + (S.tu || "s"), K.ink]];
        line(
          x,
          [
            [X, b.T],
            [X, b.B],
          ],
          K.mut,
          1,
          [3, 3],
        );
        S.v.forEach((v, k) => {
          if (v[2] === 0) return;
          rows.push([v[0] + " = " + sig(r[k + 1], 4), C[k % 4]]);
          dot(x, X, b.Y(clamp(r[k + 1], b.Yi(b.B), b.Yi(b.T))), 5, C[k % 4]);
        });
        label(x, X, b.T, rows, W, K);
      },
    }),
  });

  /* ---------- sorting: drag and drop ---------- */
  wrap("sort", {
    "*": (S, o) => {
      const cl = o.click;
      return {
        hint: "Drag each item into its group, or tap an item and then a group.",
        drag(s, p, X, Y, W, H, ph) {
          const hit = (ty) =>
            s.hit.find(
              (r) =>
                (!ty || r.ty === ty) &&
                X >= r.x &&
                X <= r.x + r.w &&
                Y >= r.y &&
                Y <= r.y + r.h,
            );
          if (ph === "down") {
            const h = hit();
            cl(s, p, X, Y);
            if (h && h.ty === "i")
              s._d = {
                i: h.i,
                X,
                Y,
                ox: X - h.x,
                oy: Y - h.y,
                w: h.w,
                h: h.h,
                mv: false,
              };
          } else if (ph === "move" && s._d) {
            s._d.X = X;
            s._d.Y = Y;
            if (hyp(X - s._d.ox, Y) > 0) s._d.mv = true;
          } else if (ph === "up" && s._d) {
            const d = s._d;
            s._d = null;
            if (d.mv && hit("b")) cl(s, p, X, Y);
          }
        },
        post(x, W, H, s, p, K) {
          const d = s._d;
          if (!d || !d.mv) return;
          const it = s.it[d.i];
          if (!it || it.at >= 0) return;
          x.save();
          x.globalAlpha = 0.94;
          rr(x, d.X - d.ox, d.Y - d.oy, d.w, d.h, d.h / 2);
          x.fillStyle = K.acc;
          x.fill();
          x.font = "500 13px Inter,sans-serif";
          txt(
            x,
            OB.H.fit(x, it.t, d.w - 16),
            d.X - d.ox + 8,
            d.Y - d.oy + d.h / 2 + 5,
            "#fff",
            13,
          );
          x.restore();
        },
      };
    },
  });

  /* ---------- particles ---------- */
  const BX = (W, H) => ({ x: 16, y: 16, w: W - 32, h: H - 46 }),
    half = (a, b) => (a - 0.5) * (b - 0.5) < 0;
  const stirH = (hint, arr, guard) => (S, o) => ({
    hint,
    drag(s, p, X, Y, W, H, ph) {
      const b =
        S.m === "equil" || S.m === "lechat"
          ? { x: 16, y: 16, w: W - 32, h: (H - 46) * 0.72 }
          : BX(W, H);
      stir(arr(s), s, X, Y, ph, b, guard ? (a, c) => guard(p, a, c) : null);
    },
  });
  wrap("part", {
    diffuse: stirH(
      "Drag through the gas to stir it. Does stirring speed up the mixing?",
      (s) => [s.q],
      (p, a, c) => p.bar === 0 && half(a, c),
    ),
    osmosis: stirH(
      "Drag through the water to stir it. Water can cross the membrane; solute can’t.",
      (s) => [s.w],
      (p, a, c) => half(a, c),
    ),
    states: stirH(
      "Drag through the particles to disturb them, then watch how each state responds.",
      (s) => [s.q],
    ),
    react: stirH(
      "Drag to stir the reactants. Stirring brings particles together more often.",
      (s) => [s.q],
    ),
    equil: stirH(
      "Drag to stir. Does stirring change where the equilibrium settles?",
      (s) => [s.q],
    ),
    lechat: stirH(
      "Drag to stir, then change the temperature and watch the balance shift.",
      (s) => [s.q],
    ),
    brown: stirH(
      "Drag to stir the water and watch how the pollen grain is jostled.",
      (s) => [s.q],
    ),
    convect: stirH(
      "Drag to stir the fluid and watch the convection current re-form.",
      (s) => [s.q],
    ),
    decay: (S, o) =>
      tapOnly(
        (s, p) => Object.assign(s, o.init(p)),
        "Tap the sample to start again with fresh nuclei.",
      ),
    conduct: (S, o) => ({
      hint: "Drag along the bar with a “flame” to heat any spot.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        const cw = (W - 60) / 14,
          ch = (H - 70) / 5;
        for (let i = 0; i < 70; i++) {
          const c = i % 14,
            r = Math.floor(i / 14),
            cx = 44 + (c + 0.5) * cw,
            cy = 24 + (r + 0.5) * ch;
          if (hyp(cx - X, cy - Y) < Math.max(cw, ch) * 1.2)
            s.e[i] = Math.max(s.e[i], p.Th);
        }
      },
    }),
    chrom: (S, o) =>
      tapOnly((s) => {
        s.t = 0;
      }, "Tap the paper to run the chromatogram again."),
    moth: (S, o) => ({
      hint: "You are the bird: tap moths to eat them. Which ones do you spot first?",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "down") return;
        const th = H * 0.68;
        let best = -1,
          bd = 16;
        s.m.forEach((q, i) => {
          const d = hyp(12 + q.x * (W - 24) - X, 10 + q.y * (th - 20) - Y);
          if (d < bd) {
            bd = d;
            best = i;
          }
        });
        if (best >= 0) {
          s.m.splice(best, 1);
          s.eaten = (s.eaten || 0) + 1;
        }
      },
    }),
    trop: (S, o) => ({
      hint: "Drag the light to move it around the shoot.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up" || p.src) return;
        set(o, p, "ang", deg(Math.atan2(X - W / 2, H * 0.62 - Y)));
      },
    }),
  });

  /* ---------- mechanics ---------- */
  wrap("mech", {
    newton: (S, o) => ({
      hint: "Drag the cart back along the track, then let go.",
      drag(s, p, X, Y, W, H, ph) {
        const sc = (W - 80) / 20,
          cw = 24 + Math.sqrt(p.m) * 12;
        if (ph === "down") {
          if (Math.abs(X - (30 + s.x * sc + cw / 2)) < cw) s._h = 1;
        } else if (ph === "move" && s._h) {
          s.x = clamp((X - 30 - cw / 2) / sc, 0, 20);
          s.v = 0;
        } else s._h = 0;
      },
    }),
    slope: (S, o) => ({
      hint: "Drag the block back up the slope, then let go.",
      drag(s, p, X, Y, W, H, ph) {
        const t = Math.max(p.th, 0.5) * R2,
          by = H - 30,
          Lp = Math.min(W - 80, (H - 80) / Math.sin(t)),
          T = [40, by - Lp * Math.sin(t)];
        if (ph === "down") s._h = 1;
        else if (ph === "move" && s._h) {
          const d = (X - T[0]) * Math.cos(t) + (Y - T[1]) * Math.sin(t) - 20;
          s.s = clamp((d / (Lp * 0.85)) * 10, 0, 10);
          s.v = 0;
          s.h = 0;
        } else s._h = 0;
      },
    }),
    collide: (S, o) => restart(o, "Tap the track to run the collision again."),
    kin: (S, o) =>
      tapOnly((s) => {
        s.t = 0;
      }, "Tap to run the motion again from the start."),
    lever: (S, o) => ({
      hint: "Drag either mass along the beam.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") {
          s._k = 0;
          return;
        }
        const cx = W / 2,
          sc = (W - 80) / 4.4;
        if (ph === "down") s._k = X < cx ? 1 : 2;
        if (s._k) {
          const d = Math.abs(X - cx) / sc / Math.cos(s.a || 0);
          set(o, p, s._k === 1 ? "d1" : "d2", d);
        }
      },
    }),
    circ: (S, o) => ({
      hint: "Drag the ball outward or inward to change the radius.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        set(
          o,
          p,
          "r",
          hyp(X - W / 2, Y - H / 2) / ((Math.min(W, H) / 2 - 30) / 3),
        );
      },
    }),
    spring: (S, o) => ({
      hint: "Pull the mass down (or push it up) and let go.",
      drag(s, p, X, Y, W, H, ph) {
        const eq = (p.m * 9.8) / p.k,
          sc = (H - 110) / Math.max(2 * eq, 0.3);
        if (ph === "down") s._h = 1;
        else if (ph === "move" && s._h) {
          s.y = clamp((Y - 60) / sc, -eq, (H - 110) / sc);
          s.v = 0;
        } else s._h = 0;
      },
    }),
    float: (S, o) => ({
      hint: "Push the block under the surface (or lift it out) and let go.",
      drag(s, p, X, Y, W, H, ph) {
        const ty = H * 0.25,
          th = H * 0.65,
          sl = ty + th * 0.25,
          side = Math.min(90, 60 * Math.cbrt(p.V / 0.008));
        if (ph === "down") s._h = 1;
        else if (ph === "move" && s._h) {
          s.y = clamp((Y - side / 2 - sl + side) / side, -1.2, 3);
          s.v = 0;
        } else s._h = 0;
      },
    }),
    pressure: (S, o) => ({
      hint: "Drag the gauge up or down to change its depth.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up") set(o, p, "h", ((Y - 24) / (H - 50)) * 50);
      },
    }),
    bern: (S, o) => ({
      hint: "Drag up or down on the narrow section to squeeze or widen it.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up")
          set(o, p, "A", (Math.abs(Y - H * 0.6) * 2) / (H * 0.3));
      },
    }),
    visc: (S, o) =>
      tapOnly((s) => {
        s.y = 0;
      }, "Tap the tube to drop the ball again."),
    capil: (S, o) => ({
      hint: "Drag sideways to make the tube narrower or wider.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up") set(o, p, "r", (Math.abs(X - W / 2) * 2) / 14);
      },
    }),
    energy: (S, o) => ({
      hint: "Drag the ball up the track and let go.",
      drag(s, p, X, Y, W, H, ph) {
        const gw = W * 0.62;
        if (ph === "down") s._h = 1;
        else if (ph === "move" && s._h) {
          const x = clamp(((X - 20) / (gw - 40)) * 2 - 1, -1, 1);
          s.x = x;
          s.E = p.m * 9.8 * p.h * x * x;
          s.dir = x < 0 ? 1 : -1;
          s.hold = 0;
        } else s._h = 0;
      },
    }),
    engine: (S, o) => ({
      hint: "Drag the crank round by hand to step through the four strokes.",
      drag(s, p, X, Y, W, H, ph) {
        const cr = Math.min(40, H * 0.1),
          cy = H - 30 - cr;
        if (ph === "down") s._h = 1;
        else if (ph === "move" && s._h) {
          let a = Math.atan2(X - W / 2, cy - Y);
          if (a < 0) a += TAU;
          const base = s.a >= TAU ? TAU : 0;
          let n = base + a;
          if (Math.abs(n - s.a) > PI) n = (n + TAU) % (2 * TAU);
          s.a = n;
        } else s._h = 0;
      },
    }),
  });

  /* ---------- optics ---------- */
  wrap("ray", {
    reflect: (S, o) => ({
      hint: "Drag the incoming ray to change its angle.",
      drag(s, p, X, Y, W, H, ph) {
        const P = [W / 2, H * 0.75];
        if (ph !== "up" && Y < P[1])
          set(o, p, "i", deg(Math.atan2(Math.abs(X - P[0]), P[1] - Y)));
      },
    }),
    refract: (S, o) => ({
      hint: "Drag the incoming ray to change its angle of incidence.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up" && Y < H / 2)
          set(o, p, "i", deg(Math.atan2(Math.abs(X - W / 2), H / 2 - Y)));
      },
    }),
    lens: (S, o) => ({
      hint: "Drag the green object arrow toward or away from the lens or mirror.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up" && X < W / 2)
          set(o, p, "u", (W / 2 - X) / ((W - 30) / 140));
      },
    }),
    scope: (S, o) => ({
      hint: "Drag sideways to change the eyepiece focal length.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up") set(o, p, "fe", 2 + (X / W) * 18);
      },
    }),
    prism: (S, o) => ({
      hint: "Drag up or down to change the angle of the incoming light.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up") set(o, p, "i", 20 + clamp(Y / H, 0, 1) * 60);
      },
    }),
    fibre: (S, o) => ({
      hint: "Drag up or down to tilt the ray entering the fibre.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up") set(o, p, "i", (Math.abs(Y - H / 2) / (H / 2)) * 40);
      },
    }),
    polar: (S, o) => ({
      hint: "Drag around the analyser to rotate it.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        let a = deg(Math.atan2(X - W * 0.62, Y - H / 2));
        a = ((a % 180) + 180) % 180;
        set(o, p, "th", a);
      },
    }),
    em: (S, o) => ({
      hint: "Drag along the spectrum to change the wavelength.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up") set(o, p, "lg", ((X - 20) / (W - 40)) * 15 - 12);
      },
    }),
  });

  /* ---------- waves ---------- */
  let AC = null;
  function tone(f, a) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const o = AC.createOscillator(),
        g = AC.createGain(),
        t = AC.currentTime;
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.25 * a, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(AC.destination);
      o.start(t);
      o.stop(t + 0.65);
    } catch (e) {}
  }
  OB.IX.tone = tone;
  wrap("wave", {
    travel: (S, o) => ({
      hint: "Drag up or down to change the amplitude.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up") set(o, p, "A", Math.abs(Y - H / 2) / (H * 0.3));
      },
    }),
    super: (S, o) => ({
      hint: "Drag sideways to slide wave 2 and change the phase difference.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up") set(o, p, "ph", clamp(X / W, 0, 1) * 360);
      },
    }),
    stand: (S, o) =>
      tapOnly(
        (s, p) => cyc(o, p, "n"),
        "Tap the string to step up through the harmonics.",
      ),
    twosrc: (S, o) => ({
      hint: "Drag up or down to move the two sources apart or together.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up") set(o, p, "d", (Math.abs(Y - H / 2) * 2) / p.lam);
      },
    }),
    slit: (S, o) => ({
      hint: "Drag up or down to widen or narrow the slit.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up") set(o, p, "a", (Math.abs(Y - H / 2) * 2) / p.lam);
      },
    }),
    doppler: (S, o) => ({
      hint: "Drag sideways to set the source speed. Tap to hear the emitted note.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "down") tone(p.fr, 0.8);
        if (ph !== "up") set(o, p, "vs", clamp(X / W, 0, 1) * 1.5);
      },
    }),
    sound: (S, o) => ({
      hint: "Tap to hear the sound. Drag sideways to change the pitch, up or down for loudness.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") {
          tone(p.fr, p.A);
          return;
        }
        if (ph === "move") {
          set(o, p, "fr", 20 * 100 ** clamp(X / W, 0, 1));
          set(o, p, "A", clamp(1 - Y / H, 0.1, 1));
        }
      },
    }),
  });

  /* ---------- fields ---------- */
  const Bf = (p, W, H, X, Y) => {
    const cx = W / 2,
      cy = H / 2,
      Lm = p.src === 1 ? W * 0.22 : W * 0.36;
    if (p.src === 0) {
      const dx = X - cx,
        dy = Y - cy,
        r2 = dx * dx + dy * dy + 50;
      return [-dy / r2, dx / r2];
    }
    let bx = 0,
      by = 0;
    [
      [cx + Lm / 2, 1],
      [cx - Lm / 2, -1],
    ].forEach(([px, m]) => {
      const dx = X - px,
        dy = Y - cy,
        r2 = dx * dx + dy * dy + 80,
        r = Math.sqrt(r2);
      bx += (m * dx) / (r2 * r);
      by += (m * dy) / (r2 * r);
    });
    return [bx, by];
  };
  wrap("field", {
    efield: (S, o) => ({
      hint: "Drag either charge around and watch the field reshape.",
      drag(s, p, X, Y, W, H, ph) {
        const sc = (W * 0.7) / 12;
        if (ph === "up") {
          s._k = null;
          return;
        }
        if (ph === "down") {
          const C = p._c
            ? p._c.map((q) => [q[0] * W, q[1] * H])
            : [
                [W / 2 - (p.d / 2) * sc, H / 2],
                [W / 2 + (p.d / 2) * sc, H / 2],
              ];
          const d = C.map((c) => hyp(c[0] - X, c[1] - Y));
          s._k = d[0] < d[1] ? 0 : 1;
          if (d[s._k] > 40) {
            s._k = null;
            return;
          }
          p._c = C.map((c) => [c[0] / W, c[1] / H]);
        }
        if (s._k == null || !p._c) return;
        const k = s._k,
          oth = [p._c[1 - k][0] * W, p._c[1 - k][1] * H];
        let vx = X - oth[0],
          vy = Y - oth[1],
          dd = hyp(vx, vy) / sc || 2;
        set(o, p, "d", dd);
        const L = p.d * sc,
          n = hyp(vx, vy) || 1;
        p._c[k] = [(oth[0] + (vx / n) * L) / W, (oth[1] + (vy / n) * L) / H];
      },
    }),
    bfield: (S, o) => ({
      hint: "Move your pointer over the field to carry a test compass.",
      ov(x, W, H, s, p, K) {
        const [X, Y] = s._ptr,
          [bx, by] = Bf(p, W, H, X, Y),
          m = hyp(bx, by) || 1,
          ux = (bx / m) * 22,
          uy = (by / m) * 22;
        x.beginPath();
        x.arc(X, Y, 28, 0, TAU);
        x.fillStyle = K.bg;
        x.globalAlpha = 0.9;
        x.fill();
        x.globalAlpha = 1;
        x.strokeStyle = K.ink;
        x.lineWidth = 2;
        x.stroke();
        x.lineWidth = 1;
        line(
          x,
          [
            [X, Y],
            [X + ux, Y + uy],
          ],
          K.cor,
          5,
        );
        line(
          x,
          [
            [X, Y],
            [X - ux, Y - uy],
          ],
          K.ink,
          5,
        );
        dot(x, X, Y, 3, K.yel);
      },
    }),
    motor: (S, o) =>
      tapOnly((s, p) => {
        p.I = -p.I;
      }, "Tap the wire to reverse the current."),
    induce: (S, o, st0) => ({
      hint: "Grab the magnet and push it in and out of the coil yourself. Faster movement, bigger emf.",
      runHeld: true,
      step(s, p, dt) {
        if (!s._h) {
          st0.call(o, s, p, dt);
          return;
        }
        const X = clamp((s._px - s._cx) / (s._sc || 1), -3, 3),
          v = dt ? (X - (s.X || 0)) / dt : 0,
          e = p.N * p.B * Math.exp((-X * X) / 0.8) * ((2 * X) / 0.8) * v * 0.02;
        s.X = X;
        s.e = e;
        s.pk = Math.max((s.pk || 0) * 0.999, Math.abs(e));
        s.h.push(e);
        if (s.h.length > 300) s.h.shift();
      },
      drag(s, p, X, Y, W, H, ph) {
        s._sc = W / 7;
        s._cx = W / 2;
        s._px = X;
        if (ph === "down") {
          if (Y < H * 0.55) s._h = 1;
        } else if (ph === "up") {
          if (s._h) {
            s._h = 0;
            s.t = Math.asin(clamp((s.X || 0) / 2.2, -1, 1)) / p.sp;
          }
        }
      },
    }),
    gen: (S, o) =>
      tapOnly((s, p) => {
        set(o, p, "rpm", p.rpm >= 3000 ? 60 : p.rpm * 2);
      }, "Tap to double the spin speed and watch the output change."),
    transformer: (S, o) => ({
      hint: "Tap the left coil to add primary turns, the right coil to add secondary turns.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "down") return;
        if (X < W / 2) set(o, p, "Np", p.Np >= 1000 ? 50 : p.Np + 50);
        else set(o, p, "Ns", p.Ns >= 2000 ? 10 : p.Ns + 50);
      },
    }),
    cap: (S, o) => ({
      hint: "Drag the blue plate to move it closer or further away.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up" && X > W / 2) set(o, p, "d", (2 * (X - W / 2)) / 16);
      },
    }),
  });

  /* ---------- orbits ---------- */
  wrap("orbit", {
    orbit: (S, o) => ({
      hint: "Tap empty space to place the planet in a circular orbit, or drag back from the planet and let go to fling it like a slingshot.",
      drag(s, p, X, Y, W, H, ph) {
        const sc = Math.min(W, H) / 2 / (p.r * 2.8),
          cx = W / 2,
          cy = H / 2,
          q = [(X - cx) / sc, (cy - Y) / sc];
        if (ph === "down") {
          if (near(X, Y, cx + s.x * sc, cy - s.y * sc, 24)) {
            s._h = 1;
            s._aim = q;
          } else {
            const r = Math.max(0.15, hyp(...q)),
              v = Math.sqrt(s.GM / r);
            s.x = (q[0] / hyp(...q)) * r;
            s.y = (q[1] / hyp(...q)) * r;
            s.vx = (-s.y / r) * v;
            s.vy = (s.x / r) * v;
            s.tr = [];
          }
        } else if (ph === "move" && s._h) s._aim = q;
        else if (ph === "up" && s._h) {
          s._h = 0;
          s.vx = (s.x - s._aim[0]) * 6;
          s.vy = (s.y - s._aim[1]) * 6;
          s.tr = [];
          s._aim = null;
        }
      },
      post(x, W, H, s, p, K) {
        if (!s._aim) return;
        const sc = Math.min(W, H) / 2 / (p.r * 2.8),
          P = (q) => [W / 2 + q[0] * sc, H / 2 - q[1] * sc];
        line(x, [P([s.x, s.y]), P(s._aim)], K.cor, 2, [5, 4]);
        OB.H.arrow(
          x,
          ...P([s.x, s.y]),
          ...P([2 * s.x - s._aim[0], 2 * s.y - s._aim[1]]),
          K.grn,
          3,
        );
      },
    }),
    solar: (S, o) => ({
      hint: "Drag sideways to speed time up or slow it down.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up") set(o, p, "sp", 0.1 + clamp(X / W, 0, 1) * 3.9);
      },
    }),
  });

  /* ---------- vectors and matrices ---------- */
  const pick = (pts, q, r) => {
    let k = -1,
      b = r;
    pts.forEach((t, i) => {
      const d = hyp(t[0] - q[0], t[1] - q[1]);
      if (d < b) {
        b = d;
        k = i;
      }
    });
    return k;
  };
  wrap("vec", {
    add: (S, o) => ({
      hint: "Drag the tip of vector a or vector b.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") {
          s._k = -1;
          return;
        }
        const q = inv(s, X, Y);
        if (!q) return;
        const A = [p.m1 * Math.cos(p.a1 * R2), p.m1 * Math.sin(p.a1 * R2)],
          B = [
            A[0] + p.m2 * Math.cos(p.a2 * R2),
            A[1] + p.m2 * Math.sin(p.a2 * R2),
          ];
        if (ph === "down") s._k = pick([A, B], q, 2);
        if (s._k === 0) {
          set(o, p, "m1", hyp(...q));
          set(o, p, "a1", (deg(Math.atan2(q[1], q[0])) + 360) % 360);
        } else if (s._k === 1) {
          const v = [q[0] - A[0], q[1] - A[1]];
          set(o, p, "m2", hyp(...v));
          set(o, p, "a2", (deg(Math.atan2(v[1], v[0])) + 360) % 360);
        }
      },
    }),
    forces: (S, o) => ({
      hint: "Drag the tip of any force arrow.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") {
          s._k = -1;
          return;
        }
        const cx = W * 0.32,
          cy = H / 2,
          sc = Math.min(W * 0.3, H * 0.4) / 20,
          F = [
            [p.F1, 0],
            [p.F2, p.a2],
            [p.F3, p.a3],
          ].map(([m, a]) => [
            cx + m * Math.cos(a * R2) * sc,
            cy - m * Math.sin(a * R2) * sc,
          ]);
        if (ph === "down") s._k = pick(F, [X, Y], 30);
        const v = [(X - cx) / sc, (cy - Y) / sc];
        if (s._k === 0) set(o, p, "F1", Math.max(0, v[0]));
        else if (s._k > 0) {
          const k = s._k + 1;
          set(o, p, "F" + k, hyp(...v));
          set(o, p, "a" + k, (deg(Math.atan2(v[1], v[0])) + 360) % 360);
        }
      },
    }),
    matrix: (S, o) => ({
      hint: "Drag the tips of the two basis vectors (blue and green) to build the matrix.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") {
          s._k = -1;
          return;
        }
        const q = inv(s, X, Y);
        if (!q) return;
        if (ph === "down")
          s._k = pick(
            [
              [p.a, p.c],
              [p.b, p.d],
            ],
            q,
            1.2,
          );
        if (s._k === 0) {
          set(o, p, "a", q[0]);
          set(o, p, "c", q[1]);
        } else if (s._k === 1) {
          set(o, p, "b", q[0]);
          set(o, p, "d", q[1]);
        }
      },
    }),
    eigen: (S, o) => ({
      hint: "Drag anywhere to set where the first basis vector lands; shift the second with a drag near (b, d).",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") {
          s._k = -1;
          return;
        }
        const q = inv(s, X, Y);
        if (!q) return;
        if (ph === "down")
          s._k = pick(
            [
              [p.a, p.c],
              [p.b, p.d],
            ],
            q,
            9,
          );
        if (s._k === 0) {
          set(o, p, "a", q[0]);
          set(o, p, "c", q[1]);
        } else if (s._k === 1) {
          set(o, p, "b", q[0]);
          set(o, p, "d", q[1]);
        }
      },
    }),
    span: (S, o) => ({
      hint: "Drag u, v, or the green result. Dragging the result solves for s and t.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") {
          s._k = -1;
          return;
        }
        const q = inv(s, X, Y);
        if (!q) return;
        const u = [p.ux, p.uy],
          v = [p.vx, p.vy],
          r = [p.s * u[0] + p.t * v[0], p.s * u[1] + p.t * v[1]];
        if (ph === "down") s._k = pick([r, u, v], q, 1.2);
        if (s._k === 0) {
          const D = u[0] * v[1] - u[1] * v[0];
          if (Math.abs(D) > 1e-9) {
            set(o, p, "s", (q[0] * v[1] - q[1] * v[0]) / D);
            set(o, p, "t", (u[0] * q[1] - u[1] * q[0]) / D);
          }
        } else if (s._k === 1) {
          set(o, p, "ux", q[0]);
          set(o, p, "uy", q[1]);
        } else if (s._k === 2) {
          set(o, p, "vx", q[0]);
          set(o, p, "vy", q[1]);
        }
      },
    }),
    grad: (S, o) => ({
      hint: "Drag the white point around the surface and follow the gradient arrow.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        set(o, p, "px", (X / W - 0.5) * 8);
        set(o, p, "py", (-(Y / H - 0.5) * 8 * H) / W);
      },
    }),
    complex: (S, o) => ({
      hint: "Drag z around the Argand diagram and watch its powers move.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        const q = inv(s, X, Y);
        if (!q) return;
        set(o, p, "r", hyp(...q));
        set(o, p, "th", Math.max(0, deg(Math.atan2(q[1], q[0]))));
      },
    }),
    lp: (S, o) => ({
      hint: "Drag up or down to change how profitable y is compared with x.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        set(o, p, "b", clamp(1 - Y / H, 0, 1) * 10);
        set(o, p, "a", clamp(X / W, 0, 1) * 10);
      },
    }),
    arm: (S, o) => ({
      hint: "Drag the yellow gripper. The joint angles are worked out for you (inverse kinematics).",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        const q = inv(s, X, Y);
        if (!q) return;
        const L1 = p.L1,
          L2 = p.L2,
          d = clamp(hyp(...q), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3),
          c2 = (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2),
          t2 = -Math.acos(clamp(c2, -1, 1)),
          a = Math.atan2(q[1], q[0]),
          t1 = a - Math.atan2(L2 * Math.sin(t2), L1 + L2 * Math.cos(t2));
        set(o, p, "t1", deg(t1));
        set(o, p, "t2", deg(t2));
      },
    }),
  });

  /* ---------- geometry ---------- */
  wrap("geo", {
    angles: (S, o) => ({
      hint: "Drag to turn the transversal.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        const q = inv(s, X, Y);
        if (!q) return;
        let a = deg(Math.atan2(q[1], q[0]));
        if (a < 0) a += 180;
        set(o, p, "th", a);
      },
    }),
    tri: (S, o) => ({
      hint: "Drag vertex C to reshape the triangle.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        const q = inv(s, X, Y);
        if (!q || q[1] <= 0.05) return;
        const A = deg(Math.atan2(q[1], q[0])),
          B = deg(Math.atan2(q[1], p.c - q[0]));
        if (A + B < 176 && A >= 10 && B >= 10) {
          set(o, p, "A", A);
          set(o, p, "B", B);
        }
      },
    }),
    pyth: (S, o) => ({
      hint: "Drag the corners of the triangle to change sides a and b.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") {
          s._k = -1;
          return;
        }
        const q = inv(s, X, Y);
        if (!q) return;
        if (ph === "down")
          s._k = pick(
            [
              [p.a, 0],
              [0, p.b],
            ],
            q,
            3,
          );
        if (s._k === 0) set(o, p, "a", q[0]);
        if (s._k === 1) set(o, p, "b", q[1]);
      },
    }),
    poly: (S, o) =>
      tapOnly((s, p) => cyc(o, p, "n"), "Tap the shape to add a side."),
    circle: (S, o) => ({
      hint: "Drag around the circle to open or close the sector.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        let a = deg(Math.atan2(H / 2 - Y, X - W / 2));
        if (a <= 0) a += 360;
        set(o, p, "th", a);
      },
    }),
    simil: (S, o) => ({
      hint: "Drag sideways to change the scale factor.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up") set(o, p, "k", 0.25 + clamp(X / W, 0, 1) * 2.75);
      },
    }),
    trans: (S, o) => ({
      hint: "Drag on the grid to move, turn, mirror or enlarge the shape.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        const q = inv(s, X, Y);
        if (!q) return;
        if (p.ty === 0) {
          set(o, p, "a", q[0] - 2.5);
          set(o, p, "b", q[1] - 2.5);
        } else if (p.ty === 1)
          set(o, p, "a", (deg(Math.atan2(q[1], q[0])) - 45) / 30);
        else if (p.ty === 2) set(o, p, "a", q[0]);
        else set(o, p, "a", (2 * hyp(...q)) / hyp(2.5, 2.5));
      },
    }),
    cons: (S, o) => ({
      hint: "Drag to open or close the compass.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        const q = inv(s, X, Y);
        if (q) set(o, p, "r", hyp(q[0] + 0.8, q[1]) / 1.6);
      },
    }),
    area: (S, o) => ({
      hint: "Drag on the grid to resize the shape.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        const q = inv(s, X, Y);
        if (!q) return;
        if (p.ty === 4) set(o, p, "a", hyp(...q));
        else {
          set(o, p, "a", q[0] - (p.ty === 2 ? p.b / 2 : 0));
          set(o, p, "b", q[1]);
        }
      },
    }),
    vol: (S, o) => ({
      hint: "Drag to stretch the solid: sideways for width, up or down for height.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        const q = inv(s, X, Y);
        if (!q) return;
        set(o, p, "a", q[0]);
        set(o, p, "b", q[1]);
      },
    }),
    coord: (S, o) => ({
      hint: "Drag points A and B on the grid.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") {
          s._k = -1;
          return;
        }
        const q = inv(s, X, Y);
        if (!q) return;
        if (ph === "down")
          s._k = pick(
            [
              [p.x1, p.y1],
              [p.x2, p.y2],
            ],
            q,
            2,
          );
        if (s._k === 0) {
          set(o, p, "x1", q[0]);
          set(o, p, "y1", q[1]);
        } else if (s._k === 1) {
          set(o, p, "x2", q[0]);
          set(o, p, "y2", q[1]);
        }
      },
    }),
    unit: (S, o) => ({
      hint: "Drag the point around the unit circle.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        const q = inv(s, X, Y);
        if (q) set(o, p, "th", (deg(Math.atan2(q[1], q[0])) + 360) % 360);
      },
    }),
    soh: (S, o) => ({
      hint: "Drag the top corner of the triangle.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        const q = inv(s, X, Y);
        if (!q || q[0] <= 0 || q[1] <= 0) return;
        set(o, p, "th", deg(Math.atan2(q[1], q[0])));
        set(o, p, "h", hyp(...q));
      },
    }),
    expand: (S, o) => ({
      hint: "Tap the right side to grow a, the top to grow b.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "down") return;
        X > W * 0.6 ? cyc(o, p, "a") : cyc(o, p, "b");
      },
    }),
    height: (S, o) => ({
      hint: "Drag your line of sight up or down the building.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        const q = inv(s, X, Y);
        if (q) set(o, p, "th", deg(Math.atan2(q[1] - p.e, p.d)));
      },
    }),
  });

  /* ---------- probability and statistics ---------- */
  wrap("prob", {
    coin: (S, o) =>
      tapOnly((s) => {
        s.acc += 10;
      }, "Tap to make 10 more trials happen at once."),
    dice: (S, o) =>
      tapOnly((s) => {
        s.acc += 50;
      }, "Tap to roll 50 more times at once."),
    galton: (S, o) =>
      tapOnly((s) => {
        for (let i = 0; i < 30; i++) s.balls.push({ r: 0, k: 0, t: -i * 0.02 });
      }, "Tap the board to drop a handful of 30 balls."),
    sample: (S, o) =>
      restart(o, "Tap to clear the means and start sampling again."),
    urn: (S, o) =>
      tapOnly((s) => {
        s.acc += 200;
      }, "Tap to run 200 more draws instantly."),
    perm: (S, o) =>
      tapOnly((s) => {
        s.t = 9;
      }, "Tap to pick a new random arrangement."),
    scatter: (S, o) => ({
      hint: "Tap the graph to add your own data point and watch the line of best fit move.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "down") return;
        const b = s._T;
        if (!b || !b.Xi) return;
        const q = [b.Xi(X), b.Yi(Y)];
        if (Math.abs(q[0]) > 3.5 || Math.abs(q[1]) > 3.5) return;
        s.pts.push(q);
        const n = s.pts.length,
          mx = s.pts.reduce((a, v) => a + v[0], 0) / n,
          my = s.pts.reduce((a, v) => a + v[1], 0) / n;
        let sxy = 0,
          sxx = 0,
          syy = 0;
        s.pts.forEach((v) => {
          sxy += (v[0] - mx) * (v[1] - my);
          sxx += (v[0] - mx) ** 2;
          syy += (v[1] - my) ** 2;
        });
        s.m = sxy / sxx;
        s.c = my - s.m * mx;
        s.r = sxy / Math.sqrt(sxx * syy);
      },
    }),
    hyp: (S, o) =>
      tapOnly((s) => {
        s.t = 9;
      }, "Tap to run a new experiment right now."),
    avg: (S, o) => ({
      hint: "Tap along the number line to add a data value and see the averages change.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "down") return;
        const v = Math.round(((X - 24) / (W - 48)) * 100);
        if (v < 0 || v > 100) return;
        s.d.push(v);
        s.d.sort((a, b) => a - b);
      },
    }),
    charts: (S, o) => restart(o, "Tap to survey a new group of people."),
    sampling: (S, o) =>
      tapOnly((s) => {
        s.t = 9;
      }, "Tap to take a new sample."),
    meas: (S, o) =>
      tapOnly((s, p) => {
        s.v.push(12 + p.se + p.re * OB.H.gauss());
      }, "Tap to take one more reading."),
    qc: (S, o) =>
      tapOnly((s) => {
        s.n = 0;
      }, "Tap to recalibrate the machine and remove the drift."),
  });

  /* ---------- number ---------- */
  wrap("num", {
    place: (S, o) =>
      tapOnly((s, p, X, Y, W) => {
        const i = clamp(Math.floor((X - 12) / ((W - 24) / 5)), 0, 4),
          n = p.n + 10 ** (4 - i);
        p.n = n > 99999 ? p.n % 10 ** (4 - i) : n;
      }, "Tap a column to add one there. Watch what happens when a column passes 9."),
    frac: (S, o) => ({
      hint: "Tap a slice of the circle to shade up to it.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "down") return;
        const r = Math.min(H * 0.3, W * 0.18),
          cx = r + 24,
          cy = H * 0.38;
        if (hyp(X - cx, Y - cy) > r) return;
        let a = Math.atan2(Y - cy, X - cx) + PI / 2;
        if (a < 0) a += TAU;
        const k = Math.floor((a / TAU) * p.b) + 1;
        p.a = p.a === k ? k - 1 : k;
      },
    }),
    ratio: (S, o) =>
      tapOnly((s, p, X, Y, W) => {
        X < W / 2 ? cyc(o, p, "a") : cyc(o, p, "b");
      }, "Tap the left side to add a part to A, the right side to add a part to B."),
    balance: (S, o) =>
      tapOnly((s, p, X, Y, W) => {
        X < W / 2 ? cyc(o, p, "b") : cyc(o, p, "c");
      }, "Tap a pan to add a unit cube to it."),
    ineq: (S, o) => ({
      hint: "Drag along the number line to move the boundary.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        const t = ((X - 24) / (W - 48)) * 24 - 12;
        set(o, p, "c", (p.a || 1) * t + p.b);
      },
    }),
    venn: (S, o) =>
      tapOnly((s, p, X, Y, W, H) => {
        const r = Math.min(W * 0.22, H * 0.33),
          cy = H * 0.52,
          c1 = W / 2 - r * 0.55,
          c2 = W / 2 + r * 0.55,
          i1 = hyp(X - c1, Y - cy) < r,
          i2 = hyp(X - c2, Y - cy) < r;
        cyc(o, p, i1 && i2 ? "AB" : i1 ? "A" : i2 ? "B" : "N");
      }, "Tap any region of the diagram to add one member to it."),
    std: (S, o) => ({
      hint: "Drag along the scale to pick a size.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        const l = clamp(((X - 24) / (W - 48)) * 24 - 11, -10, 12.99),
          e = Math.floor(l);
        set(o, p, "e", e);
        set(o, p, "m", 10 ** (l - e));
      },
    }),
    sigfig: (S, o) => ({
      hint: "Drag sideways to change the measured value.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up") set(o, p, "x", -3 + clamp(X / W, 0, 1) * 7);
      },
    }),
    sieve: (S, o) => restart(o, "Tap the grid to run the sieve again."),
    modgrid: (S, o) =>
      tapOnly(
        (s, p) => cyc(o, p, "n"),
        "Tap the table to try the next modulus.",
      ),
    idx: (S, o) =>
      tapOnly((s, p, X, Y, W) => {
        X < W / 2 ? cyc(o, p, "m") : cyc(o, p, "n");
      }, "Tap the left side to raise m, the right side to raise n."),
  });

  /* ---------- logic ---------- */
  wrap("logic", {
    gate: (S, o) =>
      tapOnly((s, p, X, Y, W, H) => {
        const gw = Math.min(120, W * 0.22),
          cy = H * 0.45,
          g = Object.keys({ AND: 1, OR: 1, NOT: 1, NAND: 1, NOR: 1, XOR: 1 })[
            p.g
          ];
        if (X < 60) {
          if (g === "NOT" || Y < cy) p.A = 1 - p.A;
          else p.B = 1 - p.B;
        } else if (Math.abs(X - W * 0.3) < gw) cyc(o, p, "g");
      }, "Tap the input switches to flip them, or tap the gate to change its type."),
    bits: (S, o) =>
      tapOnly((s, p, X, Y, W, H) => {
        const B = [2, 8, 10, 16][p.b],
          str = Math.round(p.v).toString(B),
          n = Math.max(str.length, B === 2 ? 8 : 3),
          cw = Math.min(70, (W - 40) / n),
          i = Math.floor((X - (W / 2 - (n / 2) * cw)) / cw);
        if (i < 0 || i >= n) return;
        const d = parseInt(str.padStart(n, "0")[i], B),
          nd = (d + 1) % B;
        let v = Math.round(p.v) + (nd - d) * B ** (n - 1 - i);
        if (v > 255 || v < 0) v = Math.round(p.v) - d * B ** (n - 1 - i);
        p.v = v;
      }, "Tap a digit to count it up."),
    graph: (S, o) => ({
      hint: "Tap one vertex, then another, to add or remove the edge between them.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "down") return;
        const r = Math.min(W, H) * 0.36,
          P = [...Array(p.n)].map((_, i) => [
            W / 2 + r * Math.cos((i / p.n) * TAU - PI / 2),
            H / 2 + r * Math.sin((i / p.n) * TAU - PI / 2),
          ]),
          k = pick(P, [X, Y], 22);
        if (k < 0) {
          s._sel = null;
          return;
        }
        if (s._sel == null) {
          s._sel = k;
          return;
        }
        if (s._sel !== k) {
          const a = Math.min(k, s._sel),
            b = Math.max(k, s._sel),
            i = s.e.findIndex((e) => e[0] === a && e[1] === b);
          i >= 0 ? s.e.splice(i, 1) : s.e.push([a, b]);
        }
        s._sel = null;
      },
      post(x, W, H, s, p, K) {
        if (s._sel == null) return;
        const r = Math.min(W, H) * 0.36,
          a = (s._sel / p.n) * TAU - PI / 2;
        x.beginPath();
        x.arc(W / 2 + r * Math.cos(a), H / 2 + r * Math.sin(a), 21, 0, TAU);
        x.strokeStyle = K.yel;
        x.lineWidth = 4;
        x.stroke();
        x.lineWidth = 1;
      },
    }),
    sort: (S, o) => restart(o, "Tap the bars to shuffle them and race again."),
    plc: (S, o) => ({
      hint: "Press and hold Start, then let go. Tap Stop to halt the motor, or tap the guard to open it.",
      drag(s, p, X, Y, W, H, ph) {
        const L = 30,
          y1 = H * 0.35,
          sX = L + W * 0.14,
          stX = L + W * 0.38,
          gX = L + W * 0.56;
        if (ph === "down") {
          if (near(X, Y, sX, y1, 34)) p.st = 1;
          else if (near(X, Y, stX, y1, 34)) p.sp = 1;
          else if (near(X, Y, gX, y1, 34)) p.gd = 1 - p.gd;
        } else if (ph === "up") {
          p.st = 0;
          p.sp = 0;
        }
      },
    }),
  });

  /* ---------- atoms and chemistry ---------- */
  wrap("atom", {
    bohr: (S, o) =>
      tapOnly((s, p, X, Y, W, H) => {
        const nr = Math.sqrt(p.Z + p.N) * 4.5 + 10;
        if (hyp(X - W / 2, Y - H / 2) < nr) {
          cyc(o, p, "Z");
        } else cyc(o, p, "E");
      }, "Tap the nucleus to add a proton, or tap outside it to add an electron."),
    levels: (S, o) =>
      tapOnly((s, p, X, Y, W, H) => {
        const E = (n) => -13.6 / (n * n),
          y = (n) => H * 0.78 - ((E(n) + 13.6) / 13.6) * (H * 0.7);
        let n = 1,
          b = 1e9;
        for (let k = 1; k <= 6; k++) {
          const d = Math.abs(y(k) - Y);
          if (d < b) {
            b = d;
            n = k;
          }
        }
        const lo = Math.min(p.lo, p.hi - 1);
        if (n > lo && n >= 2) p.hi = n;
        else if (n < p.hi && n <= 5) p.lo = n;
        s.t = 0;
      }, "Tap an energy level to make it the starting (upper) or landing (lower) level."),
    trend: (S, o) => ({
      hint: "Tap or drag across the bars to pick an element.",
      drag(s, p, X, Y, W, H, ph) {
        const b = s._T;
        if (ph !== "up" && b && b.Xi) set(o, p, "Z", b.Xi(X));
      },
    }),
    orbital: (S, o) =>
      tapOnly(
        (s, p) => cyc(o, p, "Z"),
        "Tap to add one more electron and watch where it goes.",
      ),
    photo: (S, o) => ({
      hint: "Drag sideways to change the colour (wavelength) of the light.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "up") set(o, p, "lam", 150 + clamp(X / W, 0, 1) * 550);
      },
    }),
    ruth: (S, o) =>
      tapOnly((s, p, X, Y, W, H) => {
        const y = (Y - H / 2) / (W / 2.1);
        for (let i = 0; i < 6; i++)
          s.a.push({
            x: -1,
            y: y + (Math.random() - 0.5) * 0.04,
            vx: 1,
            vy: 0,
            tr: [],
          });
      }, "Tap at any height to fire a burst of alpha particles from there."),
    vsepr: (S, o) => ({
      hint: "Drag sideways to spin the molecule.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "down") s._lx = X;
        else if (ph === "move") {
          s.t += (X - s._lx) * 0.02;
          s._lx = X;
        }
      },
    }),
    molar: (S, o) =>
      tapOnly((s, p, X, Y, W) => {
        const k = ["C", "H", "N", "O"][clamp(Math.floor((X / W) * 4), 0, 3)];
        cyc(o, p, k);
      }, "Tap across the picture to add carbon, hydrogen, nitrogen or oxygen (left to right)."),
    bal: (S, o) =>
      tapOnly((s, p, X, Y, W) => {
        const k = ["a", "b", "c", "d"][clamp(Math.floor((X / W) * 4), 0, 3)];
        cyc(o, p, k);
      }, "Tap across the equation to raise each coefficient, left to right."),
    limit: (S, o) =>
      tapOnly((s, p, X, Y, W) => {
        X < W / 2 ? cyc(o, p, "h") : cyc(o, p, "o");
      }, "Tap the left side to add hydrogen, the right side to add oxygen."),
  });

  /* ---------- circuits ---------- */
  wrap("circ", {
    sp: (S, o) =>
      tapOnly((s, p, X, Y, W, H) => {
        const keys = ["R1", "R2", "R3"].filter((k) => p[k] > 0),
          n = keys.length,
          L = 40,
          R = W - 40,
          T = 40,
          cy = H / 2;
        const P = keys.map((k, i) =>
            p.lay === 0
              ? [L + ((i + 1) * (R - L)) / (n + 1), T]
              : [L + ((i + 1) * (R - L)) / (n + 1) + 20, cy],
          ),
          k = pick(P, [X, Y], 40);
        if (k < 0) return;
        const V = [5, 10, 15, 20, 30, 40, 50],
          key = keys[k],
          i = V.findIndex((v) => v > p[key]);
        p[key] = i < 0 ? V[0] : V[i];
      }, "Tap a resistor to change its value."),
    cell: (S, o) =>
      tapOnly((s, p, X, Y, W) => {
        X < W / 2 ? cyc(o, p, "a") : cyc(o, p, "b");
      }, "Tap a beaker to swap in a different metal."),
    elec: (S, o) =>
      tapOnly((s, p, X, Y, W, H) => {
        Y < H * 0.3
          ? cyc(o, p, "el")
          : set(o, p, "I", p.I >= 5 ? 0.1 : p.I + 0.5);
      }, "Tap the solution to raise the current; tap the top to change the electrolyte."),
  });

  /* ---------- genetics ---------- */
  wrap("gene", {
    pair: (S, o) =>
      tapOnly((s, p, X, Y, W, H) => {
        const cw = Math.min(28, (W - 40) / s.s.length),
          i = Math.floor((X - 20) / cw);
        if (i < 0 || i >= s.s.length) return;
        const nx = { A: "T", T: "G", G: "C", C: "A" };
        s.s = s.s.slice(0, i) + nx[s.s[i]] + s.s.slice(i + 1);
      }, "Tap a base on the top strand to change it and watch its partner change."),
    trans: (S, o) =>
      restart(o, "Tap to build a new random mRNA and translate it."),
    mut: (S, o) =>
      tapOnly((s, p, X, Y, W) => {
        const cw = Math.min(28, (W - 40) / 22);
        set(o, p, "pos", Math.floor((X - 20) / cw) + 1);
      }, "Tap a base to put the mutation there."),
    crispr: (S, o) => ({
      hint: "Drag Cas9 along the DNA until the guide RNA matches.",
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        const cw = Math.min(28, (W - 40) / 28);
        set(o, p, "pos", (X - 20) / cw - 5);
      },
    }),
    align: (S, o) => restart(o, "Tap to compare two new sequences."),
  });
})();

/* Open Bench Labs: the heart. A realistic textbook-view heart with a timed cardiac cycle.
   Timing, pressures and volumes follow standard physiology (Wiggers diagram) for an adult at rest:
   LV 120/5 mmHg, aorta 120/80, LA 4-12, EDV 120 mL, ESV 50 mL, systole ~0.3 s at 75 bpm. */
(function () {
  const OB = window.OB,
    { TAU, PI, clamp, sig, f, txt, dot, line, rr, wrap, fit, arrow } = OB.H;
  const sm = (a, b, x) => {
    const t = clamp((x - a) / (b - a || 1e-9), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const DEOX = "#3f63d8",
    OXY = "#e0262f",
    MIX = "#9b3fc4",
    MUS = "#e58d8d",
    MUSD = "#b54a4f";

  /* ---------- physiology ---------- */
  function timing(T) {
    const k = Math.sqrt(T / 0.8);
    return { k, T, a1: 0.1 * k, ivc: 0.15 * k, ej: 0.4 * k, ivr: 0.46 * k };
  }
  function phaseOf(t, m) {
    return t < m.a1
      ? "atrial"
      : t < m.ivc
        ? "ivc"
        : t < m.ej
          ? "eject"
          : t < m.ivr
            ? "ivr"
            : "fill";
  }
  const PHASE = {
    atrial: "Atrial systole: the atria contract and top up the ventricles",
    ivc: "Isovolumetric contraction: ventricles squeeze, all valves shut",
    eject: "Ventricular ejection: blood is pumped into the arteries",
    ivr: "Isovolumetric relaxation: ventricles relax, all valves shut",
    fill: "Ventricular filling (diastole): blood flows in from the atria",
  };
  function hemo(t, T, o) {
    const m = timing(T),
      edv = o.edv,
      esv = o.esv,
      ph = phaseOf(t, m),
      S0 = o.sys || 120,
      D0 = Math.min(o.dia || 80, S0 - 15),
      pk = o.as ? S0 + 55 : S0,
      aoPk = o.as ? S0 - 8 : S0 - 2,
      u = clamp((t - m.ivc) / (m.ej - m.ivc), 0, 1);
    let V;
    if (t < m.a1) V = edv - 12 + 12 * sm(0, m.a1, t);
    else if (t < m.ivc) V = edv - (o.mr ? 10 * sm(m.a1, m.ivc, t) : 0);
    else if (t < m.ej)
      V =
        edv -
        (o.mr ? 10 : 0) -
        (edv - (o.mr ? 10 : 0) - esv) * (1 - (1 - u) ** 2);
    else if (t < m.ivr) V = esv;
    else
      V = esv + (edv - 12 - esv) * (1 - Math.exp(-(t - m.ivr) / (0.07 * m.k)));
    let P;
    const Pes = D0 + (pk - D0) * Math.sin(0.75 * PI);
    if (t < m.a1) P = 4 + 6 * sm(0, m.a1, t);
    else if (t < m.ivc) P = 10 + (D0 - 10) * sm(m.a1, m.ivc, t);
    else if (t < m.ej) P = D0 + (pk - D0) * Math.sin(0.75 * PI * u);
    else if (t < m.ivr) P = Pes - (Pes - 4) * sm(m.ej, m.ivr, t);
    else P = 3 + 3 * sm(m.ivr, T, t);
    const aoEs = D0 + (aoPk - D0) * Math.sin(0.75 * PI),
      tau = (T + m.ivc - m.ej) / Math.log(aoEs / D0);
    let A;
    if (t >= m.ivc && t < m.ej) A = D0 + (aoPk - D0) * Math.sin(0.75 * PI * u);
    else {
      const dt = t >= m.ej ? t - m.ej : T + t - m.ej;
      A =
        aoEs * Math.exp(-dt / tau) -
        (t >= m.ej
          ? 7 * Math.exp(-(((t - m.ej - 0.02 * m.k) / (0.015 * m.k)) ** 2)) -
            2 * Math.exp(-(((t - m.ej - 0.06 * m.k) / (0.02 * m.k)) ** 2))
          : 0);
    }
    let L;
    const vpk = o.mr ? 35 : 12;
    if (t < m.a1) L = 4 + 6 * Math.sin((PI * t) / m.a1);
    else if (t < m.ivc)
      L = 6 + 2 * Math.sin((PI * (t - m.a1)) / (m.ivc - m.a1));
    else if (t < m.ivr) L = 5 + (vpk - 5) * sm(m.ivc, m.ivr, t);
    else L = 4 + (vpk - 4) * Math.exp(-(t - m.ivr) / (0.08 * m.k));
    let la;
    if (t < m.a1) la = 40 - 15 * sm(0, m.a1, t);
    else if (t < m.ivr) la = 25 + 35 * sm(m.ivc, m.ivr, t);
    else la = 40 + 20 * Math.exp(-(t - m.ivr) / (0.1 * m.k));
    return {
      m,
      ph,
      V,
      P,
      A,
      L,
      la,
      av: ph === "atrial" || ph === "fill",
      sl: ph === "eject",
    };
  }
  function ecg1(t, T, k, extra) {
    const d = (c) => {
        let x = t - c;
        x = (((x % T) + T * 1.5) % T) - T / 2;
        return x;
      },
      g = (c, a, w) => a * Math.exp(-(d(c) ** 2) / (2 * w * w));
    return (
      g(-0.02 * k, 0.15, 0.025) +
      g(0.08 * k, -0.1, 0.008) +
      g(0.1 * k, 1.1, 0.01) +
      g(0.115 * k, -0.25, 0.01) +
      g(0.3 * k, 0.3, 0.04)
    );
  }

  /* ---------- anatomy (unit square, textbook front view: the heart's right side is on the viewer's left) ---------- */
  const CH = {
    RA: { c: [0.25, 0.4], h: [0.13, 0.11], w: 0.022, blood: DEOX, ref: "la" },
    RV: { c: [0.3, 0.7], h: [0.17, 0.17], w: 0.028, blood: DEOX, ref: "v" },
    LA: { c: [0.75, 0.39], h: [0.13, 0.1], w: 0.024, blood: OXY, ref: "la" },
    LV: { c: [0.67, 0.69], h: [0.15, 0.165], w: 0.06, blood: OXY, ref: "v" },
  };
  const VESSELS = [
    [
      "IVC",
      [
        [0.08, 1.02],
        [0.08, 0.46],
        [0.16, 0.45],
      ],
      0.07,
      DEOX,
    ],
    [
      "SVC",
      [
        [0.22, -0.02],
        [0.22, 0.31],
      ],
      0.09,
      DEOX,
    ],
    [
      "PAr",
      [
        [0.44, 0.17],
        [0.86, 0.17],
        [1.02, 0.22],
      ],
      0.06,
      DEOX,
    ],
    [
      "DAo",
      [
        [0.95, 0.13],
        [0.95, 1.02],
      ],
      0.07,
      OXY,
    ],
    [
      "PA",
      [
        [0.44, 0.56],
        [0.44, 0.15],
        [-0.02, 0.15],
      ],
      0.075,
      DEOX,
    ],
    [
      "Ao",
      [
        [0.56, 0.55],
        [0.56, 0.12],
        [0.62, 0.05],
        [0.78, 0.04],
        [0.95, 0.12],
      ],
      0.08,
      OXY,
    ],
    [
      "Br",
      [
        [0.66, 0.045],
        [0.66, -0.03],
      ],
      0.03,
      OXY,
    ],
    [
      "Br2",
      [
        [0.74, 0.04],
        [0.74, -0.03],
      ],
      0.03,
      OXY,
    ],
    [
      "PVu",
      [
        [1.02, 0.33],
        [0.86, 0.35],
      ],
      0.045,
      OXY,
    ],
    [
      "PVl",
      [
        [1.02, 0.45],
        [0.86, 0.43],
      ],
      0.045,
      OXY,
    ],
  ];
  const VALVES = {
    tricuspid: { c: [0.25, 0.52], w: 0.17, kind: "av" },
    mitral: { c: [0.72, 0.505], w: 0.17, kind: "av" },
    pulmonary: { c: [0.44, 0.535], w: 0.065, kind: "sl" },
    aortic: { c: [0.56, 0.53], w: 0.07, kind: "sl" },
  };
  const INFO = [
    [
      "Tricuspid valve",
      0.16,
      0.5,
      0.34,
      0.545,
      "Right atrioventricular valve with three cusps. Shuts when the right ventricle contracts so blood cannot flow back into the right atrium. Its closing is part of the first heart sound, “lub”.",
    ],
    [
      "Mitral (bicuspid) valve",
      0.63,
      0.485,
      0.81,
      0.53,
      "Left atrioventricular valve with two cusps. Prevents backflow into the left atrium when the left ventricle contracts. Held shut by tendons (chordae tendineae).",
    ],
    [
      "Pulmonary valve",
      0.405,
      0.515,
      0.475,
      0.56,
      "Semilunar valve at the base of the pulmonary artery. Opens when right ventricular pressure exceeds about 10 mmHg; its closing contributes to the second heart sound, “dub”.",
    ],
    [
      "Aortic valve",
      0.52,
      0.51,
      0.6,
      0.555,
      "Semilunar valve at the base of the aorta. Opens when left ventricular pressure exceeds about 80 mmHg and closes at the end of ejection, causing the “dub”.",
    ],
    [
      "Superior vena cava",
      0.17,
      0,
      0.27,
      0.28,
      "Large vein returning deoxygenated blood from the head and arms to the right atrium.",
    ],
    [
      "Inferior vena cava",
      0.04,
      0.5,
      0.12,
      1,
      "Large vein returning deoxygenated blood from the lower body to the right atrium.",
    ],
    [
      "Pulmonary artery",
      0.4,
      0.12,
      0.48,
      0.5,
      "Carries deoxygenated blood from the right ventricle to the lungs. It is the only artery that carries deoxygenated blood. Pressure about 25/10 mmHg.",
    ],
    [
      "Aorta",
      0.52,
      0.02,
      0.98,
      0.5,
      "The largest artery. Carries oxygenated blood from the left ventricle to the whole body at about 120/80 mmHg.",
    ],
    [
      "Pulmonary veins",
      0.86,
      0.3,
      1,
      0.48,
      "Bring oxygenated blood back from the lungs to the left atrium. They are the only veins that carry oxygenated blood.",
    ],
    [
      "Septum",
      0.465,
      0.3,
      0.515,
      0.9,
      "The muscular wall dividing the left and right sides, so oxygenated and deoxygenated blood do not mix.",
    ],
    [
      "Right atrium",
      0.12,
      0.29,
      0.38,
      0.51,
      "Receives deoxygenated blood from the body through the venae cavae. Contains the sinoatrial (SA) node, the heart’s natural pacemaker.",
    ],
    [
      "Left atrium",
      0.62,
      0.29,
      0.88,
      0.49,
      "Receives oxygenated blood from the lungs through the pulmonary veins. Thin-walled, as it only pumps blood a short way into the left ventricle.",
    ],
    [
      "Right ventricle",
      0.13,
      0.53,
      0.465,
      0.88,
      "Pumps deoxygenated blood to the lungs. Its wall is thinner than the left ventricle’s because the lungs are close and need low pressure (about 25 mmHg).",
    ],
    [
      "Left ventricle",
      0.515,
      0.52,
      0.85,
      0.9,
      "Pumps oxygenated blood round the whole body. It has the thickest wall of all the chambers, producing about 120 mmHg.",
    ],
  ];

  /* ---------- anatomical rendering ---------- */
  let BL = { deox: DEOX, oxy: OXY, mix: MIX, true: false };
  function setBlood(tr) {
    BL = tr
      ? { deox: "#6a1830", oxy: "#d3202c", mix: "#9c2238", true: true }
      : { deox: DEOX, oxy: OXY, mix: MIX, true: false };
  }
  const hx2 = (h) => {
    h = h.replace("#", "");
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    ];
  };
  const tone = (h, k) => {
    const c = hx2(h).map((v) =>
      Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)),
    );
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  };
  function smooth(x, pts, closed) {
    const n = pts.length;
    if (n < 2) return;
    x.moveTo(...pts[0]);
    const m = closed ? n : n - 1;
    for (let i = 0; i < m; i++) {
      const g = (k) => (closed ? pts[(k + n) % n] : pts[clamp(k, 0, n - 1)]),
        p0 = g(i - 1),
        p1 = g(i),
        p2 = g(i + 1),
        p3 = g(i + 2);
      x.bezierCurveTo(
        p1[0] + (p2[0] - p0[0]) / 6,
        p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6,
        p2[1] - (p3[1] - p1[1]) / 6,
        p2[0],
        p2[1],
      );
    }
    if (closed) x.closePath();
  }
  const SHAPE = {
    RA: [
      [-0.55, -1],
      [0.2, -1.02],
      [0.8, -0.82],
      [1, -0.15],
      [0.95, 0.65],
      [0.45, 1],
      [-0.4, 1],
      [-0.92, 0.7],
      [-1.05, 0],
      [-0.95, -0.62],
    ],
    LA: [
      [-0.85, -0.75],
      [-0.15, -1.02],
      [0.6, -1],
      [1, -0.62],
      [1.06, 0.1],
      [0.85, 0.75],
      [0.3, 1],
      [-0.45, 1],
      [-0.92, 0.62],
      [-1, -0.05],
    ],
    RV: [
      [-0.78, -1.02],
      [-0.2, -1],
      [0.5, -1],
      [1, -0.9],
      [0.98, -0.2],
      [0.9, 0.45],
      [0.62, 0.86],
      [0.15, 0.98],
      [-0.45, 0.74],
      [-0.86, 0.28],
      [-1, -0.4],
    ],
    LV: [
      [-0.86, -1],
      [-0.35, -1],
      [0.45, -0.98],
      [0.9, -0.62],
      [1, -0.05],
      [0.84, 0.5],
      [0.45, 0.88],
      [-0.05, 1.08],
      [-0.5, 0.82],
      [-0.88, 0.3],
    ],
  };
  const SIL = [
    [0.17, 0.27, 0],
    [0.115, 0.33, 0],
    [0.098, 0.42, 0],
    [0.108, 0.5, 0],
    [0.118, 0.545, 1],
    [0.112, 0.62, 1],
    [0.135, 0.73, 1],
    [0.2, 0.83, 1],
    [0.31, 0.905, 1],
    [0.45, 0.955, 1],
    [0.575, 0.985, 1],
    [0.66, 0.975, 1],
    [0.755, 0.93, 1],
    [0.84, 0.84, 1],
    [0.888, 0.72, 1],
    [0.9, 0.6, 1],
    [0.888, 0.535, 1],
    [0.905, 0.47, 0],
    [0.912, 0.38, 0],
    [0.885, 0.3, 0],
    [0.8, 0.262, 0],
    [0.69, 0.275, 0],
    [0.6, 0.3, 0],
    [0.5, 0.315, 0],
    [0.4, 0.3, 0],
    [0.3, 0.268, 0],
    [0.22, 0.252, 0],
  ];
  function silhouette(P, as, vs, grow) {
    const kv = 1 - (1 - vs) * 0.32,
      ka = 1 - (1 - as) * 0.5,
      g = grow || 0;
    return SIL.map(([u, v, ven]) => {
      const k = ven ? kv : ka,
        c = ven ? [0.5, 0.62] : [0.5, 0.4];
      let X = c[0] + (u - c[0]) * k,
        Y = c[1] + (v - c[1]) * k;
      const dx = X - 0.5,
        dy = Y - 0.6,
        L = Math.hypot(dx, dy) || 1;
      return P([X + (dx / L) * g, Y + (dy / L) * g]);
    });
  }
  function leafShape(x, A, C, T, w, fill) {
    const dx = T[0] - A[0],
      dy = T[1] - A[1],
      L = Math.hypot(dx, dy) || 1,
      nx = ((-dy / L) * w) / 2,
      ny = ((dx / L) * w) / 2;
    x.beginPath();
    x.moveTo(A[0] + nx * 0.8, A[1] + ny * 0.8);
    x.quadraticCurveTo(C[0] + nx, C[1] + ny, T[0], T[1]);
    x.quadraticCurveTo(C[0] - nx, C[1] - ny, A[0] - nx * 0.8, A[1] - ny * 0.8);
    x.closePath();
    const g = x.createLinearGradient(A[0], A[1], T[0], T[1]);
    g.addColorStop(0, "#f3e2c4");
    g.addColorStop(1, fill || "#fbf3e4");
    x.fillStyle = g;
    x.globalAlpha = 0.95;
    x.fill();
    x.globalAlpha = 1;
    x.strokeStyle = "rgba(130,85,45,.75)";
    x.lineWidth = 1;
    x.stroke();
  }
  function contour(n, sc, ex, P, D) {
    const c = CH[n];
    return SHAPE[n].map(([u, v]) =>
      P([c.c[0] + u * (c.h[0] * sc + ex), c.c[1] + v * (c.h[1] * sc + ex)]),
    );
  }
  function tube(x, pts, w, wall, blood, cap, walled) {
    x.save();
    x.lineCap = cap || "round";
    x.lineJoin = "round";
    const st = (c, lw, a) => {
      x.globalAlpha = a == null ? 1 : a;
      x.strokeStyle = c;
      x.lineWidth = lw;
      x.beginPath();
      smooth(x, pts, false);
      x.stroke();
    };
    if (walled !== false) {
      st("rgba(60,10,20,.55)", w + wall * 2 + 2);
      st(wall < 3 ? tone(blood, -0.25) : "#e9c9bb", w + wall * 2);
      st("rgba(255,255,255,.35)", Math.max(1, wall * 0.6), 1);
    }
    st(tone(blood, -0.35), w);
    st(blood, w * 0.72);
    st(tone(blood, 0.22), w * 0.36);
    st("#ffffff", Math.max(1, w * 0.1), 0.28);
    x.restore();
  }
  function muscleFill(x, path, X0, Y0, X1, Y1, dk) {
    const g = x.createLinearGradient(X0, Y0, X1, Y1);
    g.addColorStop(0, dk ? "#b23a45" : "#cf5a62");
    g.addColorStop(0.55, dk ? "#8f2532" : "#b13a46");
    g.addColorStop(1, dk ? "#5e1420" : "#7d1f2c");
    x.fillStyle = g;
    x.fill(path);
  }
  function fibres(x, path, cx, cy, r0, r1, ang) {
    x.save();
    x.clip(path);
    x.lineWidth = 1;
    for (let i = 0; i < 14; i++) {
      const r = r0 + ((r1 - r0) * i) / 13;
      x.strokeStyle = i % 2 ? "rgba(255,225,225,.13)" : "rgba(70,0,10,.12)";
      x.beginPath();
      x.ellipse(cx, cy, r * 1.05, r * 0.92, ang + i * 0.07, 0, TAU);
      x.stroke();
    }
    x.restore();
  }
  function fatBand(x, pts, r, seed) {
    let s = seed || 7;
    const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i],
        b = pts[i + 1],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(L / (r * 0.9)));
      for (let k = 0; k < n; k++) {
        const t = k / n,
          X = a[0] + (b[0] - a[0]) * t + (rnd() - 0.5) * r * 0.9,
          Y = a[1] + (b[1] - a[1]) * t + (rnd() - 0.5) * r * 0.9,
          R = r * (0.7 + rnd() * 0.5),
          g = x.createRadialGradient(
            X - R * 0.3,
            Y - R * 0.35,
            R * 0.1,
            X,
            Y,
            R,
          );
        g.addColorStop(0, "#fff1b8");
        g.addColorStop(0.6, "#f0cd6a");
        g.addColorStop(1, "#c99a3c");
        x.fillStyle = g;
        x.beginPath();
        x.arc(X, Y, R, 0, TAU);
        x.fill();
      }
    }
  }
  function leaflet(x, pts, w) {
    x.save();
    x.lineCap = "round";
    x.lineJoin = "round";
    x.strokeStyle = "rgba(120,80,40,.75)";
    x.lineWidth = w + 2.2;
    x.beginPath();
    smooth(x, pts, false);
    x.stroke();
    x.strokeStyle = "#f6ead2";
    x.lineWidth = w;
    x.beginPath();
    smooth(x, pts, false);
    x.stroke();
    x.strokeStyle = "rgba(255,255,255,.7)";
    x.lineWidth = Math.max(1, w * 0.3);
    x.beginPath();
    smooth(x, pts, false);
    x.stroke();
    x.restore();
  }
  function drawHeart(x, ox, oy, D, st, opt) {
    if (opt.outside) return drawOuter(x, ox, oy, D, st, opt);
    const P = (q) => [ox + q[0] * D, oy + q[1] * D],
      S = (v) => v * D,
      sc = { RA: st.as, LA: st.as, RV: st.vs, LV: st.vs };
    x.save();
    x.lineCap = "round";
    x.lineJoin = "round";
    const vw = (n, w) => S(w) * (n === "SVC" || n === "IVC" ? 0.95 : 1),
      V = Object.fromEntries(VESSELS.map((v) => [v[0], v]));
    const back = ["DAo", "IVC", "SVC", "PVu", "PVl", "PAr"];
    back.forEach((n) => {
      const [, pts, w, c] = V[n];
      tube(
        x,
        pts.map(P),
        S(w),
        n === "DAo" || n === "PAr" ? S(0.012) : S(0.006),
        c === OXY ? BL.oxy : BL.deox,
      );
    });
    const wall = (n) =>
      CH[n].w * (n[1] === "V" ? 1 / Math.max(0.55, st.vs * st.vs) : 1);
    fatBand(
      x,
      [P([0.085, 0.5]), P([0.1, 0.545]), P([0.09, 0.59])],
      S(0.026),
      3,
    );
    fatBand(x, [P([0.9, 0.49]), P([0.915, 0.54])], S(0.024), 5);
    const HP = new Path2D();
    smooth(HP, silhouette(P, st.as, st.vs), true);
    x.save();
    x.shadowColor = "rgba(70,10,20,.35)";
    x.shadowBlur = S(0.04);
    x.shadowOffsetY = S(0.015);
    muscleFill(x, HP, ...P([0.1, 0.25]), ...P([0.9, 1]));
    x.restore();
    fibres(x, HP, ...P([0.6, 0.68]), S(0.12), S(0.42), -0.5);
    fibres(x, HP, ...P([0.3, 0.66]), S(0.12), S(0.3), 0.4);
    [
      [
        [0.22, 0.2],
        [0.22, 0.34],
      ],
      [
        [0.1, 0.455],
        [0.2, 0.45],
      ],
      [
        [0.95, 0.345],
        [0.84, 0.355],
      ],
      [
        [0.95, 0.435],
        [0.84, 0.43],
      ],
    ].forEach((q, i) =>
      tube(
        x,
        q.map(P),
        S(i < 2 ? 0.07 : 0.045) * 0.8,
        0,
        i < 2 ? BL.deox : BL.oxy,
        "butt",
        false,
      ),
    );
    const gl = x.createRadialGradient(
      ...P([0.3, 0.35]),
      S(0.02),
      ...P([0.4, 0.5]),
      S(0.6),
    );
    gl.addColorStop(0, "rgba(255,255,255,.28)");
    gl.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gl;
    x.fill(HP);
    x.strokeStyle = "#4f0f1a";
    x.lineWidth = 1.6;
    x.stroke(HP);
    dot(x, ...P([0.1, 0.545]), S(0.016), "#c3202c");
    dot(x, ...P([0.1, 0.545]), S(0.007), "#ffb3b3");
    dot(x, ...P([0.905, 0.515]), S(0.015), "#c3202c");
    dot(x, ...P([0.905, 0.515]), S(0.006), "#ffb3b3");
    const ori = (v, col) => {
      const c = P(v.c),
        hw = S(v.w) / 2;
      x.fillStyle = col;
      x.beginPath();
      x.ellipse(c[0], c[1], hw * 0.9, S(0.034), 0, 0, TAU);
      x.fill();
    };
    ori(VALVES.tricuspid, BL.deox);
    ori(VALVES.mitral, BL.oxy);
    ["RA", "LA", "RV", "LV"].forEach((n) => {
      const pts = contour(n, sc[n], 0, P, D),
        cp = new Path2D();
      smooth(cp, pts, true);
      const ctr = P(CH[n].c),
        R = S(Math.max(...CH[n].h)),
        col = n[0] === "R" ? BL.deox : BL.oxy,
        g = x.createRadialGradient(
          ctr[0] - R * 0.3,
          ctr[1] - R * 0.35,
          R * 0.05,
          ctr[0],
          ctr[1],
          R * 1.2,
        );
      g.addColorStop(0, tone(col, 0.28));
      g.addColorStop(0.6, col);
      g.addColorStop(1, tone(col, -0.35));
      x.fillStyle = g;
      x.fill(cp);
      x.save();
      x.clip(cp);
      x.setLineDash([
        S(n[1] === "V" ? 0.01 : 0.006),
        S(n[1] === "V" ? 0.016 : 0.012),
      ]);
      x.lineWidth = S(n[1] === "V" ? 0.032 : 0.02);
      x.strokeStyle = "rgba(120,20,35,.85)";
      x.stroke(cp);
      x.setLineDash([]);
      x.lineWidth = S(0.006);
      x.strokeStyle = "rgba(255,215,215,.55)";
      x.stroke(cp);
      x.restore();
    });
    if (st.vsd) {
      const c = P([0.49, 0.71]);
      x.fillStyle = BL.mix;
      x.beginPath();
      x.ellipse(c[0], c[1], S(0.03), S(0.022), 0, 0, TAU);
      x.fill();
      x.strokeStyle = "#4f0f1a";
      x.lineWidth = 1.5;
      x.stroke();
    }
    /* papillary muscles + chordae + AV valves */
    [
      ["tricuspid", "RV"],
      ["mitral", "LV"],
    ].forEach(([vn, cn]) => {
      const v = VALVES[vn],
        c = P(v.c),
        hw = S(v.w) / 2,
        ch = CH[cn],
        s2 = sc[cn],
        open = st.av || (vn === "mitral" && st.mr && st.leak),
        tips = [
          [ch.c[0] - ch.h[0] * s2 * 0.42, ch.c[1] + ch.h[1] * s2 * 0.12],
          [ch.c[0] + ch.h[0] * s2 * 0.4, ch.c[1] + ch.h[1] * s2 * 0.15],
        ].map(P),
        bases = [
          [ch.c[0] - ch.h[0] * s2 * 0.55, ch.c[1] + ch.h[1] * s2 * 0.92],
          [ch.c[0] + ch.h[0] * s2 * 0.5, ch.c[1] + ch.h[1] * s2 * 0.95],
        ].map(P);
      tips.forEach((t, i) => {
        const b = bases[i],
          w = S(0.024);
        x.beginPath();
        x.moveTo(b[0] - w, b[1]);
        x.quadraticCurveTo(t[0] - w * 0.6, (t[1] + b[1]) / 2, t[0], t[1]);
        x.quadraticCurveTo(t[0] + w * 0.6, (t[1] + b[1]) / 2, b[0] + w, b[1]);
        x.closePath();
        const g = x.createLinearGradient(b[0] - w, 0, b[0] + w, 0);
        g.addColorStop(0, "#8a2230");
        g.addColorStop(0.45, "#bd4652");
        g.addColorStop(1, "#741c2a");
        x.fillStyle = g;
        x.fill();
        x.strokeStyle = "rgba(70,5,15,.5)";
        x.lineWidth = 1;
        x.stroke();
      });
      const L = hw * 0.95,
        lt = open
          ? [c[0] - hw * 0.78, c[1] + L]
          : st.mr && vn === "mitral"
            ? [c[0] - hw * 0.16, c[1] - S(0.012)]
            : [c[0] - S(0.004), c[1] + S(0.008)],
        rt = open
          ? [c[0] + hw * 0.78, c[1] + L]
          : st.mr && vn === "mitral"
            ? [c[0] + hw * 0.16, c[1] - S(0.012)]
            : [c[0] + S(0.004), c[1] + S(0.008)];
      x.strokeStyle = "rgba(255,245,225,.85)";
      x.lineWidth = Math.max(0.8, S(0.0035));
      [
        [lt, tips[0]],
        [rt, tips[1]],
      ].forEach(([a, b]) => {
        for (let k = -1; k <= 1; k++) {
          x.beginPath();
          x.moveTo(a[0] + k * S(0.01), a[1]);
          x.lineTo(b[0], b[1]);
          x.stroke();
        }
      });
      const lw = Math.max(3, S(0.019)),
        A = [c[0] - hw, c[1]],
        B = [c[0] + hw, c[1]];
      leafShape(
        x,
        A,
        open
          ? [c[0] - hw * 0.95, c[1] + L * 0.5]
          : [c[0] - hw * 0.5, c[1] - S(0.026)],
        lt,
        lw,
      );
      leafShape(
        x,
        B,
        open
          ? [c[0] + hw * 0.95, c[1] + L * 0.5]
          : [c[0] + hw * 0.5, c[1] - S(0.026)],
        rt,
        lw,
      );
      [A, B].forEach((q) => {
        x.fillStyle = "#f1dcc0";
        x.beginPath();
        x.ellipse(q[0], q[1], S(0.016), S(0.01), 0, 0, TAU);
        x.fill();
        x.strokeStyle = "rgba(120,80,40,.6)";
        x.lineWidth = 1;
        x.stroke();
      });
    });
    /* front great vessels */
    tube(
      x,
      V.PA[1].map(P),
      S(V.PA[2]),
      S(0.01),
      st.vsd ? BL.mix : BL.deox,
      "butt",
    );
    ["Br", "Br2"].forEach((n) =>
      tube(x, V[n][1].map(P), S(V[n][2]), S(0.008), BL.oxy),
    );
    const br3 = [P([0.86, 0.075]), P([0.88, -0.03])];
    tube(x, br3, S(0.028), S(0.008), BL.oxy);
    tube(x, V.Ao[1].map(P), S(V.Ao[2]), S(0.014), BL.oxy, "butt");
    [
      ["pulmonary", BL.deox],
      ["aortic", BL.oxy],
    ].forEach(([vn]) => {
      const v = VALVES[vn],
        c = P(v.c),
        hw = (S(v.w) / 2) * 1.05,
        open = st.sl,
        narrow = vn === "aortic" && st.stenosis,
        lw = Math.max(2.5, S(narrow ? 0.02 : 0.013));
      const cusp = (sgn) => {
        const A = [c[0] + sgn * hw * 0.98, c[1] + S(0.012)];
        if (open && !narrow)
          return [
            A,
            [c[0] + sgn * hw * 0.9, c[1] - S(0.03)],
            [c[0] + sgn * hw * 0.72, c[1] - S(0.06)],
          ];
        if (open && narrow)
          return [
            A,
            [c[0] + sgn * hw * 0.65, c[1] - S(0.015)],
            [c[0] + sgn * hw * 0.4, c[1] - S(0.04)],
          ];
        return [
          A,
          [c[0] + sgn * hw * 0.5, c[1] + S(0.03)],
          [c[0] + sgn * S(0.002), c[1] - S(0.006)],
        ];
      };
      [-1, 1].forEach((sg) => {
        const q = cusp(sg);
        leafShape(
          x,
          q[0],
          q[1],
          q[2],
          Math.max(3, S(narrow ? 0.026 : 0.016)),
          narrow ? "#efe0b0" : null,
        );
      });
      if (!open) {
        x.fillStyle = "rgba(60,0,10,.25)";
        x.beginPath();
        x.ellipse(c[0], c[1] + S(0.006), hw * 0.45, S(0.008), 0, 0, TAU);
        x.fill();
      }
      if (narrow)
        [-1, 1].forEach((sg) => {
          for (let k = 0; k < 3; k++) {
            const q = [
              c[0] + sg * hw * (0.85 - k * 0.17),
              c[1] - S(0.004) - k * S(0.012),
            ];
            x.fillStyle = "#f4e7b0";
            x.beginPath();
            x.arc(q[0], q[1], S(0.009), 0, TAU);
            x.fill();
            x.strokeStyle = "#b89a4a";
            x.lineWidth = 1;
            x.stroke();
          }
        });
    });
    if (st.particles)
      st.particles.forEach((q) => {
        const pt = q.pos;
        if (!pt) return;
        const [X, Y] = P(pt),
          r = Math.max(1.8, S(0.0085)),
          c = q.mix ? BL.mix : q.ox ? BL.oxy : BL.deox;
        x.fillStyle = tone(c, -0.25);
        x.beginPath();
        x.ellipse(X, Y, r * 1.15, r, 0, 0, TAU);
        x.fill();
        x.fillStyle = tone(c, 0.25);
        x.beginPath();
        x.ellipse(X - r * 0.15, Y - r * 0.15, r * 0.75, r * 0.62, 0, 0, TAU);
        x.fill();
        x.fillStyle = tone(c, -0.1);
        x.beginPath();
        x.arc(X, Y, r * 0.35, 0, TAU);
        x.fill();
      });
    if (st.vsd && st.jet) {
      arrow(x, ...P([0.56, 0.72]), ...P([0.42, 0.72]), "#ffe066", 2.5);
    }
    if (st.mr && st.jet) {
      arrow(x, ...P([0.72, 0.6]), ...P([0.72, 0.44]), "#ffe066", 2.5);
    }
    if (opt.labels) {
      x.font = `600 ${Math.max(9, Math.min(13, S(0.032)))}px Inter,sans-serif`;
      [
        ["Right atrium", 0.25, 0.31],
        ["Right ventricle", 0.3, 0.82],
        ["Left atrium", 0.75, 0.31],
        ["Left ventricle", 0.68, 0.84],
        ["Aorta", 0.64, 0.02],
        ["Pulmonary artery", 0.2, 0.11],
        ["Pulmonary veins", 0.9, 0.53],
        ["Vena cava", 0.08, 0.24],
      ].forEach(([l, a, b]) => {
        const [X, Y] = P([a, b]);
        x.lineWidth = 3.5;
        x.strokeStyle = "rgba(255,255,255,.9)";
        x.textAlign = "center";
        x.strokeText(l, X, Y);
        x.fillStyle = "#1a1d24";
        x.fillText(l, X, Y);
      });
      x.textAlign = "left";
    }
    if (opt.hl) {
      const r = opt.hl;
      const [a, b] = P([r[1], r[2]]),
        [e, g] = P([r[3], r[4]]);
      x.setLineDash([5, 4]);
      x.strokeStyle = "#ffcc33";
      x.lineWidth = 3;
      rr(x, a - 3, b - 3, e - a + 6, g - b + 6, 8);
      x.stroke();
      x.setLineDash([]);
    }
    x.restore();
  }
  /* external (anterior) view with coronary circulation */
  function drawOuter(x, ox, oy, D, st, opt) {
    const P = (q) => [ox + q[0] * D, oy + q[1] * D],
      S = (v) => v * D,
      as = st.as || 1,
      vs = st.vs || 1,
      V = Object.fromEntries(VESSELS.map((v) => [v[0], v])),
      art = BL.true ? "#e3bcae" : "#d8343c",
      vein = BL.true ? "#9b7d93" : "#4f6fd6",
      kv = 1 - (1 - vs) * 0.32,
      M = (q) => {
        const ven = q[1] > 0.5,
          k = ven ? kv : 1 - (1 - as) * 0.5,
          c = ven ? [0.5, 0.62] : [0.5, 0.4];
        return [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k];
      },
      PM = (q) => P(M(q));
    x.save();
    x.lineCap = "round";
    x.lineJoin = "round";
    tube(x, V.DAo[1].map(P), S(V.DAo[2]), 0, art, "round", false);
    tube(x, V.PAr[1].map(P), S(V.PAr[2]), 0, vein, "round", false);
    tube(
      x,
      [
        [0.08, 1.02],
        [0.08, 0.5],
        [0.14, 0.47],
      ].map(P),
      S(0.07),
      0,
      vein,
      "round",
      false,
    );
    tube(
      x,
      [
        [0.22, -0.02],
        [0.22, 0.3],
      ].map(P),
      S(0.085),
      0,
      vein,
      "butt",
      false,
    );
    tube(
      x,
      [
        [1.02, 0.33],
        [0.86, 0.35],
      ].map(P),
      S(0.045),
      0,
      art,
      "round",
      false,
    );
    tube(
      x,
      [
        [1.02, 0.45],
        [0.86, 0.43],
      ].map(P),
      S(0.045),
      0,
      art,
      "round",
      false,
    );
    const HP = new Path2D();
    smooth(HP, silhouette(P, as, vs, 0.008), true);
    x.save();
    x.shadowColor = "rgba(60,8,18,.45)";
    x.shadowBlur = S(0.06);
    x.shadowOffsetY = S(0.025);
    muscleFill(x, HP, ...P([0.2, 0.3]), ...P([0.85, 1]), true);
    x.restore();
    x.save();
    x.clip(HP);
    fibres(x, HP, ...PM([0.58, 0.74]), S(0.05), S(0.5), -0.7);
    const av = [
        [0.06, 0.5],
        [0.2, 0.545],
        [0.36, 0.52],
        [0.47, 0.48],
      ].map(PM),
      iv = [
        [0.5, 0.47],
        [0.49, 0.6],
        [0.52, 0.78],
        [0.6, 0.99],
      ].map(PM),
      lc = [
        [0.6, 0.46],
        [0.76, 0.475],
        [0.95, 0.53],
      ].map(PM);
    [av, iv, lc].forEach((g) => {
      x.strokeStyle = "rgba(60,5,15,.35)";
      x.lineWidth = S(0.03);
      x.beginPath();
      smooth(x, g, false);
      x.stroke();
    });
    fatBand(x, av, S(0.028), 2);
    fatBand(x, iv, S(0.02), 4);
    fatBand(x, lc, S(0.024), 6);
    const sh = x.createLinearGradient(...P([0.1, 0]), ...P([0.95, 0]));
    sh.addColorStop(0, "rgba(0,0,0,.18)");
    sh.addColorStop(0.35, "rgba(0,0,0,0)");
    sh.addColorStop(0.8, "rgba(0,0,0,.05)");
    sh.addColorStop(1, "rgba(0,0,0,.3)");
    x.fillStyle = sh;
    x.fill(HP);
    x.restore();
    const gl = x.createRadialGradient(
      ...P([0.3, 0.45]),
      S(0.01),
      ...P([0.38, 0.55]),
      S(0.5),
    );
    gl.addColorStop(0, "rgba(255,255,255,.4)");
    gl.addColorStop(0.4, "rgba(255,255,255,.1)");
    gl.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gl;
    x.fill(HP);
    x.strokeStyle = "#4a0d18";
    x.lineWidth = 1.6;
    x.stroke(HP);
    tube(
      x,
      [
        [0.44, 0.47],
        [0.44, 0.15],
        [-0.02, 0.15],
      ].map(P),
      S(V.PA[2]) * 1.12,
      0,
      vein,
      "butt",
      false,
    );
    ["Br", "Br2"].forEach((n) =>
      tube(x, V[n][1].map(P), S(V[n][2]), 0, art, "round", false),
    );
    tube(
      x,
      [
        [0.86, 0.075],
        [0.88, -0.03],
      ].map(P),
      S(0.028),
      0,
      art,
      "round",
      false,
    );
    tube(
      x,
      [
        [0.56, 0.47],
        [0.56, 0.12],
        [0.62, 0.05],
        [0.78, 0.04],
        [0.95, 0.12],
      ].map(P),
      S(V.Ao[2]) * 1.12,
      0,
      art,
      "butt",
      false,
    );
    const ear = (cx, cy, rx, ry, ang) => {
      const c = PM([cx, cy]);
      x.save();
      x.translate(...c);
      x.rotate(ang);
      x.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = (TAU * i) / 60,
          cr = 1 + 0.07 * Math.sin(a * 11) + 0.04 * Math.sin(a * 23),
          X = Math.cos(a) * S(rx) * cr,
          Y = Math.sin(a) * S(ry) * cr * (a > PI ? 1 : 0.7);
        i ? x.lineTo(X, Y) : x.moveTo(X, Y);
      }
      x.closePath();
      x.shadowColor = "rgba(60,5,15,.45)";
      x.shadowBlur = S(0.02);
      x.shadowOffsetY = S(0.008);
      const g = x.createLinearGradient(0, -S(ry), 0, S(ry));
      g.addColorStop(0, "#c75a64");
      g.addColorStop(0.6, "#a2343f");
      g.addColorStop(1, "#7c1e2b");
      x.fillStyle = g;
      x.fill();
      x.shadowColor = "transparent";
      x.strokeStyle = "rgba(70,5,15,.6)";
      x.lineWidth = 1;
      x.stroke();
      const hg = x.createRadialGradient(
        -S(rx) * 0.3,
        -S(ry) * 0.4,
        1,
        0,
        0,
        S(rx),
      );
      hg.addColorStop(0, "rgba(255,230,230,.35)");
      hg.addColorStop(1, "rgba(255,230,230,0)");
      x.fillStyle = hg;
      x.fill();
      x.restore();
    };
    ear(0.31, 0.355, 0.1, 0.055, -0.4);
    ear(0.71, 0.385, 0.075, 0.045, 0.5);
    const ca = BL.true ? "#c41a24" : "#cf1424",
      cor = (pts) =>
        tube(x, pts.map(PM), S(pts.w || 0.017), 0, ca, "round", false),
      cv = (pts) =>
        tube(
          x,
          pts.map(PM),
          S(0.013),
          0,
          BL.true ? "#5e2a44" : "#3456c8",
          "round",
          false,
        );
    cv([
      [0.47, 0.5],
      [0.47, 0.62],
      [0.5, 0.8],
      [0.57, 0.96],
    ]);
    cv([
      [0.62, 0.47],
      [0.8, 0.49],
      [0.93, 0.56],
    ]);
    const rca = [
      [0.545, 0.45],
      [0.4, 0.49],
      [0.22, 0.535],
      [0.11, 0.61],
      [0.13, 0.78],
      [0.24, 0.88],
      [0.36, 0.93],
    ];
    cor(rca);
    const m1 = [
      [0.13, 0.66],
      [0.24, 0.72],
      [0.32, 0.82],
    ];
    m1.w = 0.009;
    cor(m1);
    const lad = [
      [0.57, 0.45],
      [0.52, 0.5],
      [0.505, 0.6],
      [0.52, 0.78],
      [0.6, 0.98],
    ];
    cor(lad);
    const dg = [
      [0.51, 0.64],
      [0.63, 0.71],
      [0.7, 0.83],
    ];
    dg.w = 0.01;
    cor(dg);
    const cx2 = [
      [0.585, 0.45],
      [0.75, 0.465],
      [0.89, 0.52],
      [0.88, 0.7],
    ];
    cx2.w = 0.015;
    cor(cx2);
    const om = [
      [0.84, 0.5],
      [0.8, 0.62],
      [0.78, 0.76],
    ];
    om.w = 0.009;
    cor(om);
    if (opt.isch) {
      x.save();
      x.clip(HP);
      const c = PM([0.6, 0.8]),
        dead = opt.isch === 2,
        g = x.createRadialGradient(c[0], c[1], S(0.02), c[0], c[1], S(0.25));
      g.addColorStop(0, dead ? "rgba(50,38,48,.88)" : "rgba(125,80,180,.72)");
      g.addColorStop(0.7, dead ? "rgba(50,38,48,.4)" : "rgba(125,80,180,.3)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g;
      x.beginPath();
      x.arc(c[0], c[1], S(0.25), 0, TAU);
      x.fill();
      x.restore();
    }
    if (opt.plaque) {
      const c = PM(opt.plaque);
      x.fillStyle = "#f4dc7c";
      x.beginPath();
      x.ellipse(c[0], c[1], S(0.013), S(0.02), 0.1, 0, TAU);
      x.fill();
      x.strokeStyle = "#1a1d24";
      x.lineWidth = 1.8;
      x.beginPath();
      x.arc(c[0], c[1], S(0.045), 0, TAU);
      x.stroke();
    }
    if (opt.labels) {
      x.font = `600 ${Math.max(9, Math.min(13, S(0.03)))}px Inter,sans-serif`;
      [
        ["Aorta", 0.64, 0.02],
        ["Pulmonary artery", 0.2, 0.11],
        ["Vena cava", 0.08, 0.24],
        ["Right coronary artery", 0.17, 0.97],
        ["Left anterior descending artery", 0.7, 1.0],
        ["Circumflex artery", 0.93, 0.62],
        ["Right auricle", 0.3, 0.31],
        ["Coronary vein", 0.36, 0.62],
        ["Fat in the groove", 0.82, 0.42],
      ].forEach(([l, a, b]) => {
        const [X, Y] = P([a, b]);
        x.lineWidth = 3.5;
        x.strokeStyle = "rgba(255,255,255,.9)";
        x.textAlign = "center";
        x.strokeText(l, X, Y);
        x.fillStyle = "#1a1d24";
        x.fillText(l, X, Y);
      });
      x.textAlign = "left";
    }
    if (opt.hl) {
      const r = opt.hl;
      const [a, b] = P([r[1], r[2]]),
        [e, g] = P([r[3], r[4]]);
      x.setLineDash([5, 4]);
      x.strokeStyle = "#ffcc33";
      x.lineWidth = 3;
      rr(x, a - 3, b - 3, e - a + 6, g - b + 6, 8);
      x.stroke();
      x.setLineDash([]);
    }
    x.restore();
  }

  /* ---------- blood flow particles ---------- */
  const PATHS = [
    {
      ox: 0,
      pts: [
        [0.22, 0],
        [0.22, 0.3],
        [0.25, 0.4],
        [0.25, 0.52],
        [0.29, 0.7],
        [0.44, 0.56],
        [0.44, 0.15],
        [0.02, 0.15],
      ],
      ia: 2,
      iv: 3,
      ic: 4,
      is: 5,
    },
    {
      ox: 0,
      pts: [
        [0.08, 1],
        [0.08, 0.46],
        [0.16, 0.45],
        [0.25, 0.4],
        [0.25, 0.52],
        [0.29, 0.7],
        [0.44, 0.56],
        [0.44, 0.17],
        [0.98, 0.21],
      ],
      ia: 3,
      iv: 4,
      ic: 5,
      is: 6,
    },
    {
      ox: 1,
      pts: [
        [1, 0.33],
        [0.87, 0.35],
        [0.75, 0.39],
        [0.72, 0.51],
        [0.67, 0.7],
        [0.56, 0.55],
        [0.56, 0.12],
        [0.75, 0.045],
        [0.95, 0.12],
        [0.95, 1],
      ],
      ia: 2,
      iv: 3,
      ic: 4,
      is: 5,
    },
    {
      ox: 1,
      pts: [
        [1, 0.45],
        [0.87, 0.43],
        [0.75, 0.39],
        [0.72, 0.51],
        [0.67, 0.7],
        [0.56, 0.55],
        [0.56, 0.12],
        [0.62, 0.05],
        [0.66, -0.02],
      ],
      ia: 2,
      iv: 3,
      ic: 4,
      is: 5,
    },
  ];
  PATHS.forEach((P) => {
    P.cum = [0];
    for (let i = 1; i < P.pts.length; i++)
      P.cum.push(
        P.cum[i - 1] +
          Math.hypot(
            P.pts[i][0] - P.pts[i - 1][0],
            P.pts[i][1] - P.pts[i - 1][1],
          ),
      );
    P.L = P.cum[P.cum.length - 1];
    P.sA = P.cum[P.ia];
    P.sV = P.cum[P.iv];
    P.sC = P.cum[P.ic];
    P.sS = P.cum[P.is];
  });
  const at = (P, s) => {
    let i = 1;
    while (i < P.cum.length - 1 && P.cum[i] < s) i++;
    const t = clamp((s - P.cum[i - 1]) / (P.cum[i] - P.cum[i - 1] || 1), 0, 1);
    return [
      P.pts[i - 1][0] + (P.pts[i][0] - P.pts[i - 1][0]) * t,
      P.pts[i - 1][1] + (P.pts[i][1] - P.pts[i - 1][1]) * t,
    ];
  };
  function newP(pi, s) {
    return {
      pi,
      s,
      jx: Math.random() * 2 - 1,
      jy: Math.random() * 2 - 1,
      ox: PATHS[pi].ox,
      mix: false,
    };
  }
  function initFlow() {
    const a = [];
    PATHS.forEach((P, pi) => {
      for (let i = 0; i < 46; i++) a.push(newP(pi, Math.random() * P.L));
    });
    return a;
  }
  function stepFlow(ps, h, dt, o) {
    const fill = h.ph === "atrial" ? 1.5 : 0.7;
    ps.forEach((q) => {
      let P = PATHS[q.pi];
      if (q.s < P.sA) {
        q.s += 0.35 * dt;
        if (!h.av && q.s > P.sA) q.s = P.sA;
      } else if (q.s < P.sC) {
        if (h.av) {
          q.s = Math.min(q.s + fill * dt, h.sl ? 1e9 : P.sC);
        }
      } else if (q.s < P.sS) {
        if (h.sl) q.s += (q.ox && o.as ? 1.1 : 2.3) * dt;
        else if (q.s > P.sC) q.s = Math.max(P.sC, q.s - 0.02 * dt);
      } else q.s += (h.sl ? 1.9 : 0.35) * dt;
      if (
        o.mr &&
        q.ox &&
        !h.av &&
        (h.ph === "eject" || h.ph === "ivc") &&
        q.s >= P.sV &&
        q.s < P.sS &&
        Math.random() < 1.1 * dt
      ) {
        q.s = P.sA + (Math.random() - 0.5) * 0.05;
      }
      if (
        o.vsd &&
        q.ox &&
        h.ph === "eject" &&
        q.s >= P.sV &&
        q.s < P.sS &&
        Math.random() < 0.7 * dt
      ) {
        q.pi = 0;
        q.ox = 0;
        q.mix = true;
        q.s = PATHS[0].sC;
      }
      if (q.s >= PATHS[q.pi].L) {
        const k = q.mix ? (Math.random() < 0.5 ? 2 : 3) : q.pi;
        Object.assign(
          q,
          newP(q.mix ? (PATHS[k].ox ? k : q.pi) : q.pi, Math.random() * 0.08),
        );
      }
      P = PATHS[q.pi];
      const pt = at(P, Math.min(q.s, P.L)),
        ch = q.ox ? ["LA", "LV"] : ["RA", "RV"],
        wA = Math.max(0, 1 - Math.abs(q.s - P.sA) / 0.1),
        wV = Math.max(0, 1 - Math.abs(q.s - P.sC) / 0.13),
        cA = CH[ch[0]],
        cV = CH[ch[1]];
      q.pos = [
        pt[0] + q.jx * (cA.h[0] * h.as * 0.8 * wA + cV.h[0] * h.vs * 0.8 * wV),
        pt[1] + q.jy * (cA.h[1] * h.as * 0.8 * wA + cV.h[1] * h.vs * 0.8 * wV),
      ];
    });
  }

  /* ---------- sound ---------- */
  let AC = null;
  const ac = () => {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === "suspended") AC.resume();
    } catch (e) {}
    return AC;
  };
  function thump(f0, dur, g) {
    const a = AC;
    if (!a) return;
    const o = a.createOscillator(),
      G = a.createGain(),
      t = a.currentTime;
    o.frequency.setValueAtTime(f0 * 1.6, t);
    o.frequency.exponentialRampToValueAtTime(f0, t + dur * 0.5);
    G.gain.setValueAtTime(0, t);
    G.gain.linearRampToValueAtTime(g, t + 0.012);
    G.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(G).connect(a.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function murmur(dur, g, fq) {
    const a = AC;
    if (!a) return;
    const n = Math.floor(a.sampleRate * dur),
      b = a.createBuffer(1, n, a.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < n; i++)
      d[i] = (Math.random() * 2 - 1) * Math.sin((PI * i) / n);
    const s = a.createBufferSource(),
      fl = a.createBiquadFilter(),
      G = a.createGain();
    fl.type = "bandpass";
    fl.frequency.value = fq;
    fl.Q.value = 1.2;
    G.gain.value = g;
    s.buffer = b;
    s.connect(fl).connect(G).connect(a.destination);
    s.start();
  }
  function sounds(s, h, o) {
    if (!s.snd || !AC) return;
    if (s.lph !== h.ph) {
      if (h.ph === "ivc") {
        thump(48, 0.16, 0.9);
        if (o.mr || o.vsd)
          murmur((h.m.ej - h.m.a1) / s.spd, 0.25, o.vsd ? 380 : 260);
      }
      if (h.ph === "ivr") thump(72, 0.1, 0.7);
      if (h.ph === "eject" && o.as)
        murmur((h.m.ej - h.m.ivc) / s.spd, 0.3, 420);
    }
    s.lph = h.ph;
  }
  function speaker(x, X, Y, on) {
    x.save();
    x.beginPath();
    x.arc(X, Y, 17, 0, TAU);
    x.fillStyle = on ? "#2b3cff" : "rgba(255,255,255,.92)";
    x.fill();
    x.strokeStyle = "#2b3cff";
    x.lineWidth = 2;
    x.stroke();
    x.fillStyle = on ? "#fff" : "#2b3cff";
    x.beginPath();
    x.moveTo(X - 8, Y - 4);
    x.lineTo(X - 4, Y - 4);
    x.lineTo(X + 2, Y - 9);
    x.lineTo(X + 2, Y + 9);
    x.lineTo(X - 4, Y + 4);
    x.lineTo(X - 8, Y + 4);
    x.closePath();
    x.fill();
    if (on) {
      x.strokeStyle = "#fff";
      x.beginPath();
      x.arc(X + 3, Y, 6, -0.8, 0.8);
      x.stroke();
    } else {
      x.strokeStyle = "#2b3cff";
      x.beginPath();
      x.moveTo(X + 5, Y - 5);
      x.lineTo(X + 12, Y + 5);
      x.moveTo(X + 12, Y - 5);
      x.lineTo(X + 5, Y + 5);
      x.stroke();
    }
    x.restore();
  }
  function card(x, X, Y, w, title, body, K) {
    x.save();
    x.font = "13px Inter,sans-serif";
    const words = body.split(" "),
      lines = [];
    let l = "";
    words.forEach((wd) => {
      const t = l ? l + " " + wd : wd;
      if (x.measureText(t).width > w - 24 && l) {
        lines.push(l);
        l = wd;
      } else l = t;
    });
    if (l) lines.push(l);
    const h = 44 + lines.length * 17;
    rr(x, X, Y, w, h, 12);
    x.fillStyle = "rgba(255,255,255,.97)";
    x.fill();
    x.strokeStyle = "#ffcc33";
    x.lineWidth = 3;
    x.stroke();
    txt(x, title, X + 12, Y + 24, "#1a1d24", 15, "left", 700);
    lines.forEach((t, i) => txt(x, t, X + 12, Y + 44 + i * 17, "#3a3f4a", 13));
    x.restore();
  }

  /* shared live-heart core */
  function condOf(p) {
    const c = p.cond | 0;
    return {
      as: c === 1,
      mr: c === 2,
      vsd: c === 3,
      sys: p.sys || 120,
      dia: Math.min(p.dia || 80, (p.sys || 120) - 15),
    };
  }
  const EDV = (p, o) => (p.edv || 120) + (o.mr ? 20 : 0),
    ESV = (p, o) => Math.min((p.esv || 50) - (o.mr ? 5 : 0), EDV(p, o) - 15);
  const VAL = [
    [
      "sys",
      "Systolic blood pressure (peak)",
      80,
      200,
      1,
      120,
      "mmHg",
      [60, 260],
    ],
    [
      "dia",
      "Diastolic blood pressure (lowest)",
      40,
      120,
      1,
      80,
      "mmHg",
      [25, 150],
    ],
    [
      "edv",
      "End-diastolic volume (ventricle full)",
      60,
      250,
      1,
      120,
      "mL",
      [40, 350],
    ],
    [
      "esv",
      "End-systolic volume (left after a beat)",
      10,
      150,
      1,
      50,
      "mL",
      [5, 250],
    ],
  ];
  function liveInit() {
    return { t: 0, ps: initFlow(), snd: false, spd: 1, info: null, it: 0 };
  }
  function liveStep(s, p, dt, HR, o, edv, esv) {
    const spd = p.spd === 1 ? 0.25 : 1;
    s.spd = spd;
    const T = 60 / HR;
    s.t = (s.t + dt * spd) % T;
    const h = hemo(s.t, T, { ...o, edv, esv });
    h.vs = Math.cbrt(h.V / edv);
    h.as = Math.cbrt(h.la / 60);
    s.h = h;
    stepFlow(s.ps, h, dt * spd, o);
    sounds(s, h, o);
    if (s.info) s.it -= dt;
  }
  function liveDraw(x, s, ox, oy, D, o, p, hl) {
    const h = s.h || hemo(0, 0.8, { ...o, edv: 120, esv: 50 });
    h.vs = h.vs || 1;
    h.as = h.as || 1;
    drawHeart(
      x,
      ox,
      oy,
      D,
      {
        as: h.as,
        vs: h.vs,
        av: h.av,
        sl: h.sl,
        particles: s.ps,
        stenosis: o.as,
        mr: o.mr,
        vsd: o.vsd,
        leak: !h.av,
        jet:
          (o.mr && (h.ph === "eject" || h.ph === "ivc")) ||
          (o.vsd && h.ph === "eject"),
      },
      { labels: p.lab === 0, hl, outside: p.view === 1 },
    );
  }
  function hitPart(X, Y, ox, oy, D) {
    const u = [(X - ox) / D, (Y - oy) / D];
    return INFO.find(
      (r) => u[0] >= r[1] && u[0] <= r[3] && u[1] >= r[2] && u[1] <= r[4],
    );
  }
  const CTL = [
    ["hr", "Heart rate", 30, 220, 1, 72, "bpm", [20, 250]],
    [
      "cond",
      "Heart condition",
      "sel",
      [
        "Healthy heart",
        "Aortic valve stenosis",
        "Mitral valve regurgitation",
        "Hole in the heart (ventricular septal defect)",
      ],
      0,
    ],
    ["spd", "Speed", "sel", ["Real time", "Slow motion (¼ speed)"], 1],
    ["lab", "Labels", "sel", ["Show", "Hide"], 0],
    [
      "view",
      "View",
      "sel",
      ["Cut open (inside)", "Outside, with coronary arteries"],
      0,
    ],
    [
      "col",
      "Blood colour",
      "sel",
      ["Textbook (blue = deoxygenated)", "True colour (dark red / bright red)"],
      0,
    ],
  ];
  function bg(x, W, H, K, p) {
    setBlood(p && p.col === 1);
    if (K.bg !== "#ffffff") {
      x.fillStyle = K.bg;
      x.fillRect(0, 0, W, H);
      return;
    }
    const g = x.createRadialGradient(
      W * 0.4,
      H * 0.4,
      10,
      W * 0.5,
      H * 0.5,
      Math.max(W, H) * 0.8,
    );
    g.addColorStop(0, "#fffaf6");
    g.addColorStop(0.7, "#f6e9e4");
    g.addColorStop(1, "#e9d6d0");
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  }
  function interactLive(s, p, X, Y, ox, oy, D, W) {
    if (Math.hypot(X - (W - 26), Y - 26) < 22) {
      s.snd = !s.snd;
      if (s.snd) ac();
      return true;
    }
    const r = hitPart(X, Y, ox, oy, D);
    if (r) {
      s.info = r;
      s.it = 8;
    } else s.info = null;
    return true;
  }

  /* ---------- helpers for modes ---------- */
  function outV(p) {
    const rest = p.rhr || 72,
      mx = 220 - p.age,
      hr = rest + (p.ex / 100) * Math.max(0, mx - rest),
      svR = p.rsv || 70,
      svM = svR * (p.fit ? 1.47 : 1.43),
      sv = svR + (svM - svR) * Math.min(1, p.ex / 50);
    return { hr, sv, mx };
  }
  function cadM(p) {
    const d = p.st ? Math.min(p.d, 10) : p.d,
      blocked = d >= 99.5,
      Rs = 0.0015 / Math.max(1e-6, 1 - d / 100) ** 4,
      mx = blocked ? 0 : 1 / (0.25 + Rs),
      dem = [1, 2, 3.5][p.ex],
      sup = Math.min(dem, mx);
    return { d, mx, dem, sup, blocked };
  }
  const cadR = (u, d) => 1 - (d / 100) * Math.exp(-(((u - 0.5) / 0.12) ** 2));
  function labG(W, H) {
    const nar = W < 560,
      D = nar ? Math.min(W * 0.98, H * 0.62) : Math.min(W * 0.6, H * 0.94);
    return { D, ox: nar ? (W - D) / 2 : 8, oy: nar ? 4 : (H - D) / 2, nar };
  }
  /* ---------- modes ---------- */
  const HEART = {
    pump: (S) => ({
      c: [...CTL, ...VAL],
      keep: true,
      hint: "Tap any chamber, valve or blood vessel to learn about it. Tap the speaker for real “lub-dub” heart sounds.",
      init: liveInit,
      step(s, p, dt) {
        const o = condOf(p);
        liveStep(s, p, dt, p.hr, o, EDV(p, o), ESV(p, o));
      },
      draw(x, W, H, s, p, K) {
        bg(x, W, H, K, p);
        const D = Math.min(W * 0.98, H * 0.94),
          ox = (W - D) / 2,
          oy = (H - D) / 2 + 4,
          o = condOf(p);
        liveDraw(x, s, ox, oy, D, o, p, s.info && s.it > 0 ? s.info : null);
        speaker(x, W - 26, 26, s.snd);
        if (s.h) {
          x.save();
          rr(x, 10, 10, Math.min(W - 60, 340), 26, 13);
          x.fillStyle = "rgba(255,255,255,.9)";
          x.fill();
          x.font = "600 12px Inter,sans-serif";
          txt(
            x,
            fit(x, PHASE[s.h.ph], Math.min(W - 80, 320)),
            20,
            27,
            "#1a1d24",
            12,
            "left",
            600,
          );
          x.restore();
        }
        if (s.info && s.it > 0)
          card(x, 10, 44, Math.min(W - 20, 320), s.info[0], s.info[5], K);
      },
      drag(s, p, X, Y, W, H, ph) {
        if (ph !== "down") return;
        const D = Math.min(W * 0.98, H * 0.94);
        interactLive(s, p, X, Y, (W - D) / 2, (H - D) / 2 + 4, D, W);
      },
      read(s, p) {
        const o = condOf(p),
          h = s.h;
        if (!h) return [["Phase", "—"]];
        const sv = EDV(p, o) - ESV(p, o),
          fwd = o.mr ? sv * 0.55 : o.vsd ? sv * 0.7 : sv;
        return [
          [
            "Blood pressure",
            `${p.sys || 120}/${Math.min(p.dia || 80, (p.sys || 120) - 15)} mmHg`,
          ],
          [
            "Valves",
            `AV ${h.av ? "open" : "shut"} · semilunar ${h.sl ? "open" : "shut"}`,
          ],
          ["LV pressure", f(h.P, 0) + " mmHg"],
          ["Aortic pressure", f(h.A, 0) + " mmHg"],
          ["LV volume", f(h.V, 0) + " mL"],
          ["Stroke volume (to the body)", f(fwd, 0) + " mL"],
          ["Cardiac output", f((p.hr * fwd) / 1000, 1) + " L/min"],
        ];
      },
    }),
    cycle: (S) => ({
      c: [...CTL.slice(0, 3), ...VAL],
      keep: true,
      hint: "Drag across the graphs to step through one heartbeat. Watch which valves open as the pressures cross.",
      init: liveInit,
      step(s, p, dt) {
        const o = condOf(p);
        if (s._h) {
          const T = 60 / p.hr;
          s.t = clamp(s._ft || 0, 0, 0.9999) * T;
          const h = hemo(s.t, T, { ...o, edv: EDV(p, o), esv: ESV(p, o) });
          h.vs = Math.cbrt(h.V / EDV(p, o));
          h.as = Math.cbrt(h.la / 60);
          s.h = h;
          stepFlow(s.ps, h, dt * 0.05, o);
          return;
        }
        liveStep(s, p, dt, p.hr, o, EDV(p, o), ESV(p, o));
      },
      draw(x, W, H, s, p, K) {
        bg(x, W, H, K, p);
        const o = condOf(p),
          D = Math.min(W * 0.42, H * 0.92),
          ox = 8,
          oy = (H - D) / 2;
        liveDraw(x, s, ox, oy, D, o, { lab: 1 }, null);
        speaker(x, W - 26, 26, s.snd);
        const gx = ox + D + 18,
          gw = W - gx - 14;
        if (gw < 120) return;
        const T = 60 / p.hr,
          m = timing(T),
          edv = EDV(p, o),
          esv = ESV(p, o),
          X = (t) => gx + (t / T) * gw,
          rows = [
            [0.06, 0.5, "Pressure (mmHg)", 0, o.as ? 190 : 140],
            [0.58, 0.76, "LV volume (mL)", 30, 150],
            [0.82, 0.98, "ECG", -0.4, 1.3],
          ];
        x.save();
        rows.forEach(([a, b, l, lo, hi], ri) => {
          const y0 = H * a,
            y1 = H * b,
            Y = (v) => y1 - ((v - lo) / (hi - lo)) * (y1 - y0);
          rr(x, gx - 4, y0 - 4, gw + 8, y1 - y0 + 8, 8);
          x.fillStyle = "rgba(255,255,255,.85)";
          x.fill();
          txt(x, l, gx, y0 + 10, "#555b66", 11, "left", 600);
          const series =
            ri === 0
              ? [
                  ["A", "#e0262f", "Aorta"],
                  ["P", "#7a1fa2", "Left ventricle"],
                  ["L", "#2b3cff", "Left atrium"],
                ]
              : ri === 1
                ? [["V", "#138a52", "LV volume"]]
                : [["E", "#1a1d24", "ECG"]];
          series.forEach(([k, c, n], si) => {
            x.strokeStyle = c;
            x.lineWidth = 2.2;
            x.beginPath();
            for (let i = 0; i <= 160; i++) {
              const t = (i / 160) * T * 0.9999,
                hv = hemo(t, T, { ...o, edv, esv }),
                v = k === "E" ? ecg1(t, T, m.k) : hv[k];
              i ? x.lineTo(X(t), Y(v)) : x.moveTo(X(t), Y(v));
            }
            x.stroke();
            if (ri === 0)
              txt(x, n, gx + gw - 4, y0 + 12 + si * 13, c, 11, "right", 600);
          });
        });
        [
          [m.ivc, "AV valves shut (lub)"],
          [m.ej, "semilunar shut (dub)"],
          [m.a1 + 0.0001, ""],
          [m.ivr, "AV valves open"],
        ].forEach(([t, l], i) => {
          if (!l) return;
          x.setLineDash([3, 3]);
          x.strokeStyle = "#9aa1ad";
          x.lineWidth = 1;
          x.beginPath();
          x.moveTo(X(t), H * 0.06);
          x.lineTo(X(t), H * 0.98);
          x.stroke();
          x.setLineDash([]);
          if (gw > 300)
            txt(x, l, X(t) + 3, H * 0.06 + 24 + i * 12, "#555b66", 10);
        });
        const tc = s.t || 0;
        x.strokeStyle = "#ffb400";
        x.lineWidth = 3;
        x.beginPath();
        x.moveTo(X(tc), H * 0.04);
        x.lineTo(X(tc), H * 0.99);
        x.stroke();
        x.restore();
      },
      drag(s, p, X, Y, W, H, ph) {
        const D = Math.min(W * 0.42, H * 0.92),
          gx = 8 + D + 18,
          gw = W - gx - 14;
        if (ph === "down") {
          if (X < gx) {
            interactLive(s, p, X, Y, 8, (H - D) / 2, D, W);
            return;
          }
          s._h = 1;
        }
        if (ph === "up") {
          s._h = 0;
          return;
        }
        if (s._h) s._ft = clamp((X - gx) / gw, 0, 1);
      },
      read(s, p) {
        const h = s.h;
        if (!h) return [];
        return [
          [
            "Phase",
            h.ph === "atrial"
              ? "atrial systole"
              : h.ph === "ivc"
                ? "isovolumetric contraction"
                : h.ph === "eject"
                  ? "ejection"
                  : h.ph === "ivr"
                    ? "isovolumetric relaxation"
                    : "filling",
          ],
          ["LV pressure", f(h.P, 0) + " mmHg"],
          ["Aortic pressure", f(h.A, 0) + " mmHg"],
          ["LA pressure", f(h.L, 0) + " mmHg"],
          ["LV volume", f(h.V, 0) + " mL"],
          ["Rule", "a valve opens when the pressure behind it is higher"],
        ];
      },
    }),
    output: (S) => ({
      c: [
        ["ex", "Exercise intensity", 0, 100, 5, 0, "%"],
        ["age", "Age", 10, 80, 1, 16, "years", [5, 105]],
        ["fit", "Fitness", "sel", ["Average", "Trained athlete"], 0],
        ["rhr", "Resting heart rate", 35, 110, 1, 72, "bpm", [28, 130]],
        ["rsv", "Resting stroke volume", 40, 130, 1, 70, "mL", [25, 160]],
        ["spd", "Speed", "sel", ["Real time", "Slow motion (¼ speed)"], 0],
      ],
      keep: true,
      hint: "Raise the exercise intensity and watch the heart beat faster and harder. Tap the speaker to hear it.",
      init: liveInit,
      step(s, p, dt) {
        if (s.lf === undefined) s.lf = p.fit;
        if (s.lf !== p.fit) {
          s.lf = p.fit;
          p.rhr = p.fit ? 55 : 72;
          p.rsv = p.fit ? 95 : 70;
        }
        const v = outV(p);
        liveStep(s, p, dt, v.hr, {}, v.sv + 50, 50);
      },
      draw(x, W, H, s, p, K) {
        bg(x, W, H, K, p);
        const v = outV(p),
          D = Math.min(W * 0.55, H * 0.94),
          ox = 8,
          oy = (H - D) / 2;
        liveDraw(x, s, ox, oy, D, {}, { lab: 1 }, null);
        speaker(x, W - 26, 26, s.snd);
        const gx = ox + D + 16,
          gw = W - gx - 12;
        if (gw < 90) return;
        const bars = [
            ["Heart rate", v.hr, 200, "bpm", "#e0262f"],
            ["Stroke volume", v.sv, 160, "mL", "#2b3cff"],
            ["Cardiac output", (v.hr * v.sv) / 1000, 30, "L/min", "#138a52"],
          ],
          bw = gw / 3 - 10;
        bars.forEach(([l, val, mx, u, c], i) => {
          const X = gx + i * (bw + 10),
            top = 50,
            bot = H - 40,
            h = (bot - top) * Math.min(1, val / mx);
          rr(x, X, top, bw, bot - top, 10);
          x.fillStyle = "rgba(255,255,255,.8)";
          x.fill();
          const g = x.createLinearGradient(0, bot - h, 0, bot);
          g.addColorStop(0, c);
          g.addColorStop(1, c + "99");
          x.fillStyle = g;
          rr(x, X, bot - h, bw, h, 10);
          x.fill();
          txt(
            x,
            sig(val, 3),
            X + bw / 2,
            bot - h - 8,
            "#1a1d24",
            15,
            "center",
            700,
          );
          txt(x, u, X + bw / 2, bot + 16, "#555b66", 11, "center");
          x.font = "600 11px Inter,sans-serif";
          txt(
            x,
            fit(x, l, bw + 8),
            X + bw / 2,
            top - 10,
            "#1a1d24",
            11,
            "center",
            600,
          );
        });
      },
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "down" && Math.hypot(X - (W - 26), Y - 26) < 22) {
          s.snd = !s.snd;
          if (s.snd) ac();
        }
      },
      read(s, p) {
        const { hr, sv, mx } = outV(p),
          pc = (hr / mx) * 100;
        return [
          ["Heart rate", f(hr, 0) + " bpm"],
          ["Stroke volume", f(sv, 0) + " mL"],
          ["Cardiac output = HR × SV", f((hr * sv) / 1000, 1) + " L/min"],
          ["Maximum heart rate (220 − age)", mx + " bpm"],
          [
            "Intensity zone",
            pc < 60
              ? "light"
              : pc < 70
                ? "moderate (fat burning)"
                : pc < 80
                  ? "aerobic"
                  : pc < 90
                    ? "anaerobic"
                    : "maximum",
          ],
        ];
      },
    }),
    ecg: (S) => {
      const RH = [
        "Normal sinus rhythm (75 bpm)",
        "Sinus bradycardia (45 bpm)",
        "Sinus tachycardia (130 bpm)",
        "First-degree heart block",
        "Atrial fibrillation",
      ];
      const cfg = (r) =>
        [
          { hr: 75, pr: 0.16 },
          { hr: 45, pr: 0.16 },
          { hr: 130, pr: 0.14 },
          { hr: 70, pr: 0.3 },
          { hr: 0, pr: 0.16 },
        ][r];
      const val = (s, t, r, p) => {
        let v = 0;
        const c = p ? cfg2(p) : cfg(r);
        s.beats.forEach((b) => {
          const k = Math.sqrt((b.rr || 0.8) / 0.8),
            g = (cc, a, w) => a * Math.exp(-((t - cc) ** 2) / (2 * w * w));
          if (r !== 4) v += g(b.t + 0.05, 0.15, 0.025);
          const q = b.t + c.pr;
          v +=
            g(q, -0.1, 0.008) +
            g(q + 0.02, 1.1, 0.01) +
            g(q + 0.035, -0.25, 0.01) +
            g(q + 0.24 * k + 0.05, 0.3, 0.045);
        });
        if (r === 4)
          v +=
            0.05 * Math.sin(t * TAU * 6.3) +
            0.035 * Math.sin(t * TAU * 8.7 + 1) +
            0.02 * Math.sin(t * TAU * 11.1 + 2);
        return v;
      };
      const cfg2 = (p) => ({
          hr: p.r === 4 ? 0 : p.hr || 75,
          pr: p.pr || 0.16,
        }),
        rname = (p) =>
          p.r === 4
            ? RH[4]
            : p.pr > 0.2
              ? "First-degree heart block"
              : p.hr < 60
                ? "Sinus bradycardia"
                : p.hr > 100
                  ? "Sinus tachycardia"
                  : "Normal sinus rhythm";
      return {
        c: [
          ["r", "Heart rhythm", "sel", RH, 0],
          ["hr", "Heart rate", 25, 220, 1, 75, "bpm", [20, 250]],
          ["pr", "PR interval", 0.08, 0.4, 0.01, 0.16, "s", [0.06, 0.6]],
          ["spd", "Speed", "sel", ["Real time", "Slow motion (¼ speed)"], 0],
        ],
        keep: true,
        hint: "Pause, then tap two points on the ECG paper to measure the time between them with calipers. Big squares are 0.2 s.",
        init: (p) => ({
          t: 0,
          beats: [{ t: 0, rr: 0.8 }],
          next: 0,
          cal: [],
          snd: false,
        }),
        step(s, p, dt) {
          if (s.lr === undefined) s.lr = p.r;
          if (s.lr !== p.r) {
            const c0 = cfg(p.r);
            if (c0.hr) p.hr = c0.hr;
            p.pr = c0.pr;
            s.lr = p.r;
          }
          const sp = p.spd === 1 ? 0.25 : 1;
          s.t += dt * sp;
          const c = cfg2(p);
          while (s.next <= s.t + 0.2) {
            const rr = p.r === 4 ? 0.4 + Math.random() * 0.55 : 60 / c.hr;
            s.beats.push({ t: s.next, rr });
            s.next += rr;
          }
          s.beats = s.beats.filter((b) => b.t > s.t - 6);
          const lb = s.beats.filter((b) => b.t <= s.t).pop();
          s.tb = lb ? s.t - lb.t : 0;
          s.rr = lb ? lb.rr : 0.8;
        },
        draw(x, W, H, s, p, K) {
          bg(x, W, H, K, p);
          const c = cfg2(p),
            hh = H * 0.56,
            D = Math.min(W * 0.42, hh - 10),
            ox = 8,
            oy = 6,
            tb = s.tb || 0,
            pr = c.pr;
          const atr =
              p.r === 4 ? 0.5 + 0.5 * Math.sin(s.t * 40) : tb < 0.1 ? 1 : 0,
            av = tb > 0.06 && tb < pr,
            his = tb >= pr && tb < pr + 0.05,
            ven = tb >= pr + 0.02 && tb < pr + 0.28,
            as =
              1 - 0.06 * (p.r === 4 ? 0 : Math.sin(PI * clamp(tb / 0.1, 0, 1))),
            vs = 1 - 0.12 * Math.sin(PI * clamp((tb - pr - 0.04) / 0.3, 0, 1));
          drawHeart(
            x,
            ox,
            oy,
            D,
            { as, vs, av: !ven, sl: ven && tb > pr + 0.06, particles: null },
            { labels: false },
          );
          const P = (q) => [ox + q[0] * D, oy + q[1] * D],
            glow = (pt, r, on, c2) => {
              if (!on) return;
              const g = x.createRadialGradient(...P(pt), 1, ...P(pt), r * D);
              g.addColorStop(0, c2);
              g.addColorStop(1, "rgba(255,220,60,0)");
              x.fillStyle = g;
              x.beginPath();
              x.arc(...P(pt), r * D, 0, TAU);
              x.fill();
            };
          if (atr) {
            glow([0.25, 0.4], 0.16, 1, "rgba(255,230,80,.85)");
            glow([0.75, 0.39], 0.15, 1, "rgba(255,230,80,.85)");
          }
          glow([0.38, 0.5], 0.05, av, "rgba(255,200,40,1)");
          if (ven) {
            glow([0.3, 0.7], 0.2, 1, "rgba(255,230,80,.8)");
            glow([0.68, 0.7], 0.21, 1, "rgba(255,230,80,.8)");
          }
          x.save();
          x.strokeStyle = "#ffcc33";
          x.lineWidth = 3;
          line(
            x,
            [
              P([0.3, 0.31]),
              P([0.38, 0.5]),
              P([0.47, 0.56]),
              P([0.47, 0.82]),
              P([0.5, 0.9]),
            ],
            "#f2b705",
            3,
          );
          line(
            x,
            [P([0.47, 0.8]), P([0.25, 0.85]), P([0.16, 0.62])],
            "#f2b705",
            2,
          );
          line(
            x,
            [P([0.51, 0.82]), P([0.72, 0.88]), P([0.83, 0.6])],
            "#f2b705",
            2,
          );
          dot(
            x,
            ...P([0.3, 0.31]),
            5,
            p.r === 4 ? "#bbb" : tb < 0.03 ? "#ff3b30" : "#f2b705",
          );
          dot(x, ...P([0.38, 0.5]), 5, av ? "#ff3b30" : "#f2b705");
          x.restore();
          const lx = ox + D + 14,
            steps = [
              ["SA node fires (pacemaker)", p.r === 4 ? false : tb < 0.03],
              [
                "Impulse spreads across the atria → atria contract",
                atr && p.r !== 4,
              ],
              ["AV node delays the impulse (~0.1 s)", av],
              ["Bundle of His carries it down the septum", his],
              ["Purkinje fibres spread it → ventricles contract", ven],
            ];
          if (W - lx > 140)
            steps.forEach(([t2, on], i) => {
              x.font = `${on ? 700 : 500} 12px Inter,sans-serif`;
              const y = oy + 20 + i * Math.min(28, (hh - 30) / 5);
              dot(x, lx + 6, y - 4, 5, on ? "#ff3b30" : "#d8c3c3");
              txt(
                x,
                fit(x, t2, W - lx - 24),
                lx + 18,
                y,
                on ? "#1a1d24" : "#7a7f8a",
                12,
                "left",
                on ? 700 : 500,
              );
            });
          if (p.r === 4 && W - lx > 140)
            txt(
              x,
              "Chaotic atrial activity: no P waves, irregular beats",
              lx,
              oy + 20 + 5 * Math.min(28, (hh - 30) / 5),
              "#e0262f",
              12,
              "left",
              700,
            );
          const ey = hh + 6,
            eh = H - ey - 6,
            ew = W - 16,
            win = 4;
          x.fillStyle = "#fff5f5";
          x.fillRect(8, ey, ew, eh);
          for (let i = 0; i <= win / 0.04; i++) {
            const X = 8 + ((i * 0.04) / win) * ew;
            x.strokeStyle = i % 5 ? "#f9d2d2" : "#ee9a9a";
            x.lineWidth = i % 5 ? 0.6 : 1.1;
            x.beginPath();
            x.moveTo(X, ey);
            x.lineTo(X, ey + eh);
            x.stroke();
          }
          const pxs = (0.04 / win) * ew;
          for (let y = ey; y <= ey + eh; y += pxs) {
            x.strokeStyle =
              Math.round((y - ey) / pxs) % 5 ? "#f9d2d2" : "#ee9a9a";
            x.lineWidth = 0.6;
            x.beginPath();
            x.moveTo(8, y);
            x.lineTo(8 + ew, y);
            x.stroke();
          }
          const t0 = s.t - win,
            Y = (v) => ey + eh * 0.66 - v * eh * 0.5;
          x.strokeStyle = "#1a1d24";
          x.lineWidth = 2;
          x.beginPath();
          for (let i = 0; i <= ew; i += 1.5) {
            const t = t0 + (i / ew) * win,
              v = val(s, t, p.r, p);
            i ? x.lineTo(8 + i, Y(v)) : x.moveTo(8, Y(v));
          }
          x.stroke();
          s.cal.forEach((ct, i) => {
            const X = 8 + ((ct - t0) / win) * ew;
            if (X < 8 || X > 8 + ew) return;
            line(
              x,
              [
                [X, ey],
                [X, ey + eh],
              ],
              "#2b3cff",
              2,
              [5, 3],
            );
          });
          if (s.cal.length === 2) {
            const a = 8 + ((s.cal[0] - t0) / win) * ew,
              b = 8 + ((s.cal[1] - t0) / win) * ew;
            if (a >= 8 && b <= 8 + ew) {
              OB.H.arrow(x, a, ey + 14, b, ey + 14, "#2b3cff", 2);
              x.save();
              rr(x, (a + b) / 2 - 46, ey + 18, 92, 22, 8);
              x.fillStyle = "#2b3cff";
              x.fill();
              txt(
                x,
                f(Math.abs(s.cal[1] - s.cal[0]), 2) + " s",
                (a + b) / 2,
                ey + 34,
                "#fff",
                13,
                "center",
                700,
              );
              x.restore();
            }
          }
          speaker(x, W - 26, 26, s.snd);
        },
        drag(s, p, X, Y, W, H, ph) {
          if (ph !== "down") return;
          if (Math.hypot(X - (W - 26), Y - 26) < 22) {
            s.snd = !s.snd;
            if (s.snd) ac();
            return;
          }
          const hh = H * 0.56;
          if (Y > hh) {
            const t = s.t - 4 + ((X - 8) / (W - 16)) * 4;
            if (s.cal.length >= 2) s.cal = [];
            s.cal.push(t);
            s.cal.sort((a, b) => a - b);
          }
        },
        read(s, p) {
          const c = cfg2(p),
            hr = p.r === 4 ? 60 / (s.rr || 0.7) : c.hr;
          return [
            [
              "Heart rate",
              p.r === 4
                ? "irregular, about " + f(hr, 0) + " bpm"
                : c.hr + " bpm",
            ],
            [
              "PR interval",
              p.r === 4
                ? "none (no P waves)"
                : f(c.pr, 2) +
                  " s" +
                  (c.pr > 0.2
                    ? " (long: over 0.20 s)"
                    : " (normal 0.12-0.20 s)"),
            ],
            ["QRS duration", "0.08 s (normal under 0.12 s)"],
            [
              "Calipers",
              s.cal.length === 2
                ? f(Math.abs(s.cal[1] - s.cal[0]), 2) +
                  " s → " +
                  f(60 / Math.abs(s.cal[1] - s.cal[0]), 0) +
                  " bpm if R to R"
                : "tap two points on the trace",
            ],
            ["Rhythm", rname(p)],
          ];
        },
      };
    },
    cad: (S) => ({
      c: [
        ["d", "Narrowing of the artery", 0, 100, 1, 60, "% of diameter"],
        ["ex", "Activity", "sel", ["Resting", "Walking briskly", "Running"], 0],
        ["st", "Treatment", "sel", ["None", "Stent fitted (angioplasty)"], 0],
      ],
      keep: true,
      hint: "Drag the fatty plaque up or down to narrow or widen the coronary artery, then change the activity level.",
      init: () => ({
        c: Array.from({ length: 70 }, () => ({
          x: Math.random(),
          y: Math.random() * 2 - 1,
        })),
        t: 0,
      }),
      step(s, p, dt) {
        const m = cadM(p);
        s.t += dt;
        s.c.forEach((q) => {
          const r = cadR(q.x, m.d);
          q.x += (dt * 0.18 * m.sup) / Math.max(0.08, r * r);
          if (q.x > 1) {
            q.x = 0;
            q.y = Math.random() * 2 - 1;
          }
        });
      },
      draw(x, W, H, s, p, K) {
        bg(x, W, H, K, p);
        const m = cadM(p),
          hx = W * 0.27,
          hy = H * 0.52,
          R = Math.min(W * 0.24, H * 0.4);
        const isch = m.blocked ? 2 : m.sup < m.dem - 1e-6 ? 1 : 0,
          HD = R * 2.15,
          hox = hx - HD / 2,
          hoy = hy - HD / 2;
        s.beat = s.beat || 0;
        const bt = Math.sin(PI * ((s.t * 1.2) % 1)) ** 8;
        drawOuter(
          x,
          hox,
          hoy,
          HD,
          { as: 1, vs: 1 - 0.05 * bt },
          { isch, plaque: [0.505, 0.6] },
        );
        const pq = [hox + 0.505 * HD, hoy + 0.6 * HD];
        txt(
          x,
          "coronary arteries on the heart’s surface",
          hx,
          hy + R + 22,
          "#555b66",
          12,
          "center",
          600,
        );
        if (isch)
          txt(
            x,
            isch === 2 ? "dead muscle (infarct)" : "muscle short of oxygen",
            hx,
            hy + R + 38,
            isch === 2 ? "#3a3040" : "#6a3fa0",
            12,
            "center",
            700,
          );
        const ax = W * 0.54,
          aw = W * 0.43,
          ay = H * 0.5,
          ar = Math.min(H * 0.18, aw * 0.18);
        line(x, [pq, [ax, ay - ar * 1.5]], "#9aa1ad", 1, [4, 4]);
        line(x, [pq, [ax, ay + ar * 1.5]], "#9aa1ad", 1, [4, 4]);
        x.save();
        rr(x, ax, ay - ar * 1.6, aw, ar * 3.2, 16);
        x.fillStyle = "rgba(255,255,255,.9)";
        x.fill();
        x.clip();
        const N = 80,
          top = [],
          bot = [];
        for (let i = 0; i <= N; i++) {
          const u = i / N,
            r = cadR(u, m.d) * ar;
          top.push([ax + u * aw, ay - r]);
          bot.push([ax + u * aw, ay + r]);
        }
        x.fillStyle = "#f6c9c9";
        x.fillRect(ax, ay - ar * 1.35, aw, ar * 0.35);
        x.fillRect(ax, ay + ar, aw, ar * 0.35);
        x.fillStyle = "#ffe9a8";
        x.beginPath();
        x.moveTo(ax, ay - ar);
        top.forEach((q) => x.lineTo(...q));
        x.lineTo(ax + aw, ay - ar);
        x.closePath();
        x.fill();
        x.beginPath();
        x.moveTo(ax, ay + ar);
        bot.forEach((q) => x.lineTo(...q));
        x.lineTo(ax + aw, ay + ar);
        x.closePath();
        x.fill();
        x.fillStyle = "#fde0e0";
        x.beginPath();
        top.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q)));
        bot
          .slice()
          .reverse()
          .forEach((q) => x.lineTo(...q));
        x.fill();
        if (p.st) {
          x.strokeStyle = "#8a94a6";
          x.lineWidth = 1.5;
          for (let i = 0; i < 14; i++) {
            const u = 0.32 + i * 0.026;
            x.beginPath();
            x.moveTo(ax + u * aw, ay - ar * 0.92);
            x.lineTo(ax + (u + 0.013) * aw, ay + ar * 0.92);
            x.lineTo(ax + (u + 0.026) * aw, ay - ar * 0.92);
            x.stroke();
          }
        }
        if (!m.blocked)
          s.c.forEach((q) => {
            const r = cadR(q.x, m.d) * ar;
            x.fillStyle = "#d41f2a";
            x.beginPath();
            x.ellipse(ax + q.x * aw, ay + q.y * r * 0.8, 5, 3.2, 0, 0, TAU);
            x.fill();
          });
        else {
          x.fillStyle = "#7a1018";
          x.fillRect(ax + aw * 0.42, ay - ar * 0.2, aw * 0.16, ar * 0.4);
        }
        x.restore();
        txt(
          x,
          "inside the artery (magnified)",
          ax + aw / 2,
          ay - ar * 1.6 - 8,
          "#555b66",
          12,
          "center",
          600,
        );
        txt(
          x,
          "fatty plaque",
          ax + aw * 0.5,
          ay + ar * 1.6 + 16,
          "#a07a10",
          12,
          "center",
          600,
        );
      },
      drag(s, p, X, Y, W, H, ph) {
        if (ph === "up") return;
        const ay = H * 0.5,
          ar = Math.min(H * 0.18, W * 0.43 * 0.18);
        if (X > W * 0.5) {
          p.d = Math.round(
            clamp((1 - Math.min(Math.abs(Y - ay), ar) / ar) * 100, 0, 100),
          );
        }
      },
      read(s, p) {
        const m = cadM(p);
        return [
          ["Artery open", f(100 - m.d, 0) + "% of its width"],
          [
            "Maximum blood flow",
            f((m.mx / (1 / 0.2515)) * 100, 0) + "% of a healthy artery",
          ],
          [
            "Oxygen demand met?",
            m.blocked
              ? "no: blood flow stopped"
              : m.sup >= m.dem - 1e-6
                ? "yes"
                : "no, only " + f((m.sup / m.dem) * 100, 0) + "%",
          ],
          [
            "Outcome",
            m.blocked
              ? "heart attack (myocardial infarction)"
              : m.sup < m.dem - 1e-6
                ? p.ex
                  ? "angina: chest pain on exertion"
                  : "ischaemia even at rest"
                : "heart muscle well supplied",
          ],
          ["Why narrowing matters", "flow ∝ radius⁴ (Poiseuille)"],
        ];
      },
    }),
    label: (S) => {
      const L = [
        ["Right atrium", 0.25, 0.4],
        ["Right ventricle", 0.3, 0.72],
        ["Left atrium", 0.75, 0.39],
        ["Left ventricle", 0.68, 0.74],
        ["Aorta", 0.7, 0.045],
        ["Pulmonary artery", 0.44, 0.28],
        ["Pulmonary vein", 0.94, 0.33],
        ["Vena cava", 0.22, 0.14],
        ["Septum", 0.49, 0.62],
        ["Tricuspid valve", 0.25, 0.52],
        ["Mitral valve", 0.72, 0.505],
      ];
      return {
        c: [["show", "Mode", "sel", ["Label it yourself", "Show answers"], 0]],
        hint: "Drag each label onto the numbered pin it belongs to, or tap a label and then a pin.",
        init: (p) => ({
          lab: L.map((l, i) => ({ i, at: p.show ? i : -1 })).sort(
            () => Math.random() - 0.5,
          ),
          sel: -1,
          miss: 0,
          d: null,
          msg: "",
          t: 0,
          ps: initFlow(),
        }),
        step(s, p, dt) {
          const T = 1;
          s.t = (s.t + dt * 0.5) % T;
          const h = hemo(s.t, T, { edv: 120, esv: 50 });
          h.vs = Math.cbrt(h.V / 120);
          h.as = Math.cbrt(h.la / 60);
          s.h = h;
          stepFlow(s.ps, h, dt * 0.5, {});
        },
        draw(x, W, H, s, p, K) {
          bg(x, W, H, K, p);
          const g = labG(W, H),
            h = s.h || { as: 1, vs: 1, av: true, sl: false };
          drawHeart(
            x,
            g.ox,
            g.oy,
            g.D,
            { as: h.as, vs: h.vs, av: h.av, sl: h.sl, particles: s.ps },
            { labels: false },
          );
          const P = (q) => [g.ox + q[0] * g.D, g.oy + q[1] * g.D];
          s.pins = L.map((l, i) => P([l[1], l[2]]));
          s.pins.forEach((q, i) => {
            const done = s.lab.find((z) => z.at === i);
            x.beginPath();
            x.arc(q[0], q[1], 11, 0, TAU);
            x.fillStyle = done ? "#138a52" : "#1a1d24";
            x.fill();
            x.strokeStyle = "#fff";
            x.lineWidth = 2;
            x.stroke();
            txt(x, i + 1, q[0], q[1] + 4, "#fff", 11, "center", 700);
            if (done) {
              x.font = "700 11px Inter,sans-serif";
              const w = x.measureText(L[i][0]).width + 12;
              x.save();
              rr(x, q[0] + 13, q[1] - 10, w, 20, 10);
              x.fillStyle = "rgba(19,138,82,.95)";
              x.fill();
              txt(x, L[i][0], q[0] + 19, q[1] + 4, "#fff", 11, "left", 700);
              x.restore();
            }
          });
          const cx = g.nar ? 10 : g.ox + g.D + 14,
            cy = g.nar ? g.oy + g.D + 8 : 14,
            cw = g.nar ? W - 20 : W - cx - 10;
          s.chips = [];
          let X = cx,
            Y = cy;
          x.font = "600 13px Inter,sans-serif";
          s.lab.forEach((z, k) => {
            if (z.at >= 0) return;
            const w = Math.min(cw, x.measureText(L[z.i][0]).width + 22),
              h2 = 30;
            if (X + w > cx + cw) {
              X = cx;
              Y += h2 + 8;
            }
            const dr = s.d && s.d.k === k && s.d.mv;
            if (!dr) {
              rr(x, X, Y, w, h2, 15);
              x.fillStyle = s.sel === k ? "#2b3cff" : "#fff";
              x.fill();
              x.strokeStyle = "#2b3cff";
              x.lineWidth = 1.5;
              x.stroke();
              txt(
                x,
                L[z.i][0],
                X + 11,
                Y + 20,
                s.sel === k ? "#fff" : "#1a1d24",
                13,
                "left",
                600,
              );
            }
            s.chips.push({ k, x: X, y: Y, w, h: h2 });
            X += w + 8;
          });
          if (s.d && s.d.mv) {
            const z = s.lab[s.d.k],
              w = x.measureText(L[z.i][0]).width + 22;
            rr(x, s.d.X - w / 2, s.d.Y - 15, w, 30, 15);
            x.fillStyle = "#2b3cff";
            x.fill();
            txt(
              x,
              L[z.i][0],
              s.d.X - w / 2 + 11,
              s.d.Y + 5,
              "#fff",
              13,
              "left",
              600,
            );
          }
          if (s.msg)
            txt(
              x,
              s.msg,
              g.nar ? 10 : cx,
              H - 10,
              s.msg.startsWith("Correct") || s.msg.startsWith("All")
                ? "#138a52"
                : "#e0262f",
              13,
              "left",
              600,
            );
        },
        drag(s, p, X, Y, W, H, ph) {
          const hitC = () =>
              (s.chips || []).find(
                (c) => X >= c.x && X <= c.x + c.w && Y >= c.y && Y <= c.y + c.h,
              ),
            hitP = () =>
              (s.pins || []).findIndex(
                (q) => Math.hypot(q[0] - X, q[1] - Y) < 22,
              );
          const place = (k, pi) => {
            const z = s.lab[k];
            if (z.i === pi) {
              z.at = pi;
              s.sel = -1;
              s.msg = s.lab.every((q) => q.at >= 0)
                ? s.miss
                  ? `All labelled with ${s.miss} mistake${s.miss > 1 ? "s" : ""}.`
                  : "All labelled, no mistakes!"
                : `Correct: ${L[pi][0]}.`;
            } else {
              s.miss++;
              s.msg = `Not quite: pin ${pi + 1} isn’t the ${L[z.i][0].toLowerCase()}.`;
            }
          };
          if (ph === "down") {
            const c = hitC();
            if (c) {
              s.sel = c.k;
              s.d = { k: c.k, X, Y, mv: false };
              return;
            }
            const pi = hitP();
            if (pi >= 0 && s.sel >= 0) place(s.sel, pi);
          } else if (ph === "move" && s.d) {
            s.d.X = X;
            s.d.Y = Y;
            s.d.mv = true;
          } else if (ph === "up" && s.d) {
            const d = s.d;
            s.d = null;
            if (d.mv) {
              const pi = hitP();
              if (pi >= 0) place(d.k, pi);
            }
          }
        },
        read(s) {
          const n = s.lab.filter((z) => z.at >= 0).length;
          return [
            ["Labelled", n + " / " + s.lab.length],
            ["Mistakes", String(s.miss)],
            ["Accuracy", n ? Math.round((100 * n) / (n + s.miss)) + "%" : "—"],
            [
              "Remember",
              "the heart’s right side is on the left of the diagram",
            ],
          ];
        },
      };
    },
  };
  OB.E.heart = OB.mode(HEART);
})();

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
