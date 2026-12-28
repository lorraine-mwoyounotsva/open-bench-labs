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
