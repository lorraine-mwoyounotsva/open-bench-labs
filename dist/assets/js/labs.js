/* OpenBench featured simulations */
(function () {
  const TAU = Math.PI * 2,
    R2 = Math.PI / 180,
    f = (v, d = 2) => Number(v).toFixed(d);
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
    x.fillText(s, X, Y);
    window.OB && window.OB.H.recT(x, s, X, Y, sz, al);
  }
  const nice = (n) => {
    const e = 10 ** Math.floor(Math.log10(n)),
      r = n / e;
    return (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * e;
  };
  function projK(p) {
    const a = p.ang * R2,
      vx = p.v * Math.cos(a),
      vy = p.v * Math.sin(a),
      T = (vy + Math.sqrt(vy * vy + 2 * p.g * p.h)) / p.g;
    return { vx, vy, T, R: vx * T, Hm: p.h + (vy * vy) / (2 * p.g) };
  }
  function pH(p, vb) {
    const Va = 25,
      na = (p.Ca * Va) / 1000,
      nb = (p.Cb * vb) / 1000,
      Vt = (Va + vb) / 1000;
    if (p.acid === 0) {
      const d = na - nb;
      if (Math.abs(d) < 1e-12) return 7;
      return d > 0
        ? Math.min(7, -Math.log10(d / Vt))
        : Math.max(7, 14 + Math.log10(-d / Vt));
    }
    const Ka = 1.8e-5,
      p0 = -Math.log10(Math.sqrt(Ka * p.Ca));
    if (nb <= 0) return p0;
    if (nb < na)
      return Math.max(p0, -Math.log10(Ka) + Math.log10(nb / (na - nb)));
    const oh = Math.max(Math.sqrt(((1e-14 / Ka) * na) / Vt), (nb - na) / Vt);
    return 14 + Math.log10(oh);
  }
  function gear(x, cx, cy, r, m, t, a, col, hole) {
    const p = TAU / t;
    x.beginPath();
    for (let i = 0; i < t; i++) {
      const b = a + i * p;
      [
        [r - m, b],
        [r + m, b + 0.15 * p],
        [r + m, b + 0.45 * p],
        [r - m, b + 0.6 * p],
      ].forEach(([rr, q], k) => {
        const X = cx + rr * Math.cos(q),
          Y = cy + rr * Math.sin(q);
        i === 0 && k === 0 ? x.moveTo(X, Y) : x.lineTo(X, Y);
      });
    }
    x.closePath();
    {
      const g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      g.addColorStop(0, window.OB.H.tone(col, 0.55));
      g.addColorStop(0.45, col);
      g.addColorStop(1, window.OB.H.tone(col, -0.5));
      x.save();
      x.shadowColor = "rgba(0,0,0,.35)";
      x.shadowBlur = 10;
      x.shadowOffsetY = 4;
      x.fillStyle = g;
      x.fill();
      x.restore();
      x.strokeStyle = window.OB.H.tone(col, -0.55);
      x.lineWidth = 1;
      x.stroke();
      x.beginPath();
      x.arc(cx, cy, r * 0.62, 0, TAU);
      x.strokeStyle = "rgba(0,0,0,.18)";
      x.lineWidth = 2;
      x.stroke();
      x.lineWidth = 1;
    }
    x.fillStyle = col;
    (() => {})();
    {
      const hr = Math.max(6, r * 0.18),
        hg = x.createRadialGradient(
          cx - hr * 0.3,
          cy - hr * 0.3,
          1,
          cx,
          cy,
          hr,
        );
      hg.addColorStop(0, "#f1f3f6");
      hg.addColorStop(0.6, "#9aa3ad");
      hg.addColorStop(1, "#4a515b");
      x.beginPath();
      x.arc(cx, cy, hr, 0, TAU);
      x.fillStyle = hg;
      x.fill();
      x.beginPath();
      x.arc(cx, cy, hr * 0.35, 0, TAU);
      x.fillStyle = hole;
      x.fill();
    }
    x.strokeStyle = "rgba(30,33,38,.55)";
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(cx, cy);
    x.lineTo(
      cx + (r - m * 2) * Math.cos(a + 0.3 * p),
      cy + (r - m * 2) * Math.sin(a + 0.3 * p),
    );
    x.stroke();
  }

  const RH = window.OB.H,
    LK = (K) => Object.assign({}, K, { scene: "lab" }),
    hsl2hex = (h, S, L) => {
      S /= 100;
      L /= 100;
      const k = (n) => (n + h / 30) % 12,
        a = S * Math.min(L, 1 - L),
        c = (n) =>
          Math.round(
            255 * (L - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))),
          )
            .toString(16)
            .padStart(2, "0");
      return "#" + c(0) + c(8) + c(4);
    };
  function sky(x, W, H, gy) {
    const g = x.createLinearGradient(0, 0, 0, gy);
    g.addColorStop(0, "#8ec9f5");
    g.addColorStop(1, "#e8f5ff");
    x.fillStyle = g;
    x.fillRect(0, 0, W, gy);
    const sg = x.createRadialGradient(W - 60, 40, 4, W - 60, 40, 90);
    sg.addColorStop(0, "rgba(255,250,220,.95)");
    sg.addColorStop(0.25, "rgba(255,240,180,.5)");
    sg.addColorStop(1, "rgba(255,240,180,0)");
    x.fillStyle = sg;
    x.fillRect(W - 160, 0, 160, 140);
    [
      [0.22, 0.18, 1],
      [0.55, 0.12, 0.8],
      [0.8, 0.28, 0.6],
    ].forEach(([u, v, k]) => {
      const X = W * u,
        Y = gy * v;
      x.fillStyle = "rgba(255,255,255,.85)";
      [
        [0, 0, 22],
        [18, -8, 18],
        [36, 0, 20],
        [16, 6, 20],
      ].forEach(([a, b, r]) => {
        x.beginPath();
        x.arc(X + a * k, Y + b * k, r * k, 0, TAU);
        x.fill();
      });
    });
    const gg = x.createLinearGradient(0, gy, 0, H);
    gg.addColorStop(0, "#6fbf4a");
    gg.addColorStop(0.25, "#4e9a35");
    gg.addColorStop(0.3, "#8a6a45");
    gg.addColorStop(1, "#6b4e30");
    x.fillStyle = gg;
    x.fillRect(0, gy, W, H - gy);
    x.strokeStyle = "rgba(40,110,30,.6)";
    x.lineWidth = 1;
    for (let X = 2; X < W; X += 5) {
      const h = 3 + ((X * 37) % 7);
      x.beginPath();
      x.moveTo(X, gy + 1);
      x.lineTo(X + 1.5, gy - h * 0.6);
      x.stroke();
    }
  }
  const SIMS = [
    {
      id: "pendulum",
      t: "Simple pendulum",
      sub: "Physics",
      lv: ["K-12", "Higher ed"],
      d: "Change length, gravity and damping, then time the swing.",
      q: "Predict: if you make the string four times longer, what happens to the period?",
      c: [
        ["L", "Length", 0.2, 2, 0.05, 1, "m"],
        ["g", "Gravity", 1.6, 25, 0.1, 9.8, "m/s²"],
        ["a0", "Release angle", 5, 80, 1, 30, "°"],
        ["b", "Damping", 0, 0.5, 0.01, 0.05, ""],
      ],
      init: (p) => ({
        th: p.a0 * R2,
        w: 0,
        t: 0,
        last: null,
        T: null,
        prev: 0,
      }),
      step(s, p, dt) {
        const n = 8,
          h = dt / n;
        for (let i = 0; i < n; i++) {
          const a = -(p.g / p.L) * Math.sin(s.th) - p.b * s.w;
          s.w += a * h;
          s.th += s.w * h;
          s.t += h;
          if (s.prev < 0 && s.w >= 0) {
            if (s.last != null) s.T = s.t - s.last;
            s.last = s.t;
          }
          s.prev = s.w;
        }
      },
      draw(x, W, H, s, p, K) {
        RH.grid(x, W, H, LK(K));
        const px = W / 2,
          py = 26,
          sc = (H - 70) / 2,
          len = p.L * sc,
          bx = px + len * Math.sin(s.th),
          by = py + len * Math.cos(s.th),
          a0 = p.a0 * R2;
        RH.floor(x, H - 14, 0, W, K, 14);
        RH.metalRect(x, px - 90, py - 14, 180, 12, false, "#7d8691");
        RH.block(x, px - 11, py - 6, 22, 10, "#3a3f48");
        x.strokeStyle = K.line;
        x.setLineDash([4, 5]);
        x.beginPath();
        x.arc(px, py, len, Math.PI / 2 - a0, Math.PI / 2 + a0);
        x.stroke();
        x.beginPath();
        x.moveTo(px, py);
        x.lineTo(px, py + len + 20);
        x.stroke();
        x.setLineDash([]);
        x.strokeStyle = "#4a4f58";
        x.lineWidth = 1.6;
        x.beginPath();
        x.moveTo(px, py);
        x.lineTo(bx, by);
        x.stroke();
        x.lineWidth = 1;
        RH.shadow(x, bx, H - 13, 24, 5, 0.25);
        RH.sphere(x, bx, by, 15, "#c49a3c");
        txt(x, `L = ${f(p.L)} m`, px + 10, py + 24, K.mut);
      },
      read: (s, p) => [
        ["Predicted T", f(TAU * Math.sqrt(p.L / p.g)) + " s"],
        ["Measured T", s.T ? f(s.T) + " s" : "timing…"],
        ["Angle", f(s.th / R2, 1) + "°"],
        ["Time", f(s.t, 1) + " s"],
      ],
    },
    {
      id: "projectile",
      t: "Projectile motion",
      sub: "Physics",
      lv: ["K-12", "Higher ed"],
      d: "Launch at any speed and angle. Find the angle for maximum range.",
      q: "Which launch angle gives the longest range from flat ground — and does that change from a cliff?",
      c: [
        ["v", "Launch speed", 5, 40, 1, 20, "m/s"],
        ["ang", "Angle", 5, 85, 1, 45, "°"],
        ["h", "Launch height", 0, 20, 1, 0, "m"],
        ["g", "Gravity", 1.6, 25, 0.1, 9.8, "m/s²"],
      ],
      init: () => ({ t: 0, hold: 0 }),
      step(s, p, dt) {
        const k = projK(p);
        s.t += dt * Math.max(1, k.T / 3);
        if (s.t >= k.T) {
          s.t = k.T;
          s.hold += dt;
          if (s.hold > 1.2) {
            s.t = 0;
            s.hold = 0;
          }
        }
      },
      draw(x, W, H, s, p, K) {
        const k = projK(p),
          ox = 40,
          gy = H - 34,
          sc = Math.min(
            (W - ox - 30) / Math.max(k.R, 1),
            (gy - 30) / Math.max(k.Hm, 1),
          ),
          P = (t) => [
            ox + k.vx * t * sc,
            gy - (p.h + k.vy * t - (p.g * t * t) / 2) * sc,
          ];
        sky(x, W, H, gy);
        if (p.h > 0)
          RH.block(x, ox - 26, gy - p.h * sc, 30, p.h * sc + 2, "#8d929a");
        x.save();
        x.translate(ox - 4, gy - p.h * sc - 8);
        x.rotate(-p.ang * R2);
        RH.metalRect(x, -4, -6, 34, 12, false, "#4a515b");
        x.restore();
        RH.dot(x, ox - 6, gy - p.h * sc - 5, 7, "#5b3a1e");
        const st = nice(Math.max(k.R, 1) / 5);
        for (let d = 0; d <= k.R + 0.01; d += st) {
          const X = ox + d * sc;
          x.fillStyle = K.mut;
          x.fillRect(X, gy + 2, 1, 6);
          txt(x, f(d, 0), X, gy + 22, "#f4efe6", 12, "center");
        }
        x.strokeStyle = K.line;
        x.setLineDash([4, 5]);
        x.beginPath();
        for (let i = 0; i <= 60; i++) {
          const [X, Y] = P((k.T * i) / 60);
          i ? x.lineTo(X, Y) : x.moveTo(X, Y);
        }
        x.stroke();
        x.setLineDash([]);
        x.strokeStyle = K.acc;
        x.lineWidth = 3;
        x.beginPath();
        for (let i = 0; i <= 40; i++) {
          const [X, Y] = P((s.t * i) / 40);
          i ? x.lineTo(X, Y) : x.moveTo(X, Y);
        }
        x.stroke();
        x.lineWidth = 1;
        const [bx, by] = P(s.t);
        RH.shadow(
          x,
          bx,
          gy + 2,
          14 * Math.max(0.3, 1 - (gy - by) / gy),
          3,
          0.3,
        );
        RH.sphere(x, bx, by, 9, "#3a3f48");
        const [mx, my] = P(k.vy / p.g > 0 ? Math.min(k.vy / p.g, k.T) : 0);
        txt(x, `max ${f(k.Hm, 1)} m`, mx, my - 14, K.mut, 12, "center");
        x.fillStyle = K.yel;
        x.fillRect(ox + k.R * sc - 2, gy - 10, 4, 10);
      },
      read(s, p) {
        const k = projK(p);
        return [
          ["Range", f(k.R, 1) + " m"],
          ["Max height", f(k.Hm, 1) + " m"],
          ["Flight time", f(k.T) + " s"],
          ["Speed now", f(Math.hypot(k.vx, k.vy - p.g * s.t), 1) + " m/s"],
        ];
      },
    },
    {
      id: "ohm",
      t: "Ohm's law circuit",
      sub: "Engineering",
      lv: ["K-12", "Technical"],
      d: "Set battery voltage and resistance; watch current and bulb power respond.",
      q: "If you double the resistance, what happens to the current — and to the bulb?",
      c: [
        ["V", "Voltage", 0, 24, 0.5, 9, "V"],
        ["R", "Resistance", 1, 100, 1, 20, "Ω"],
      ],
      init: () => ({ ph: 0 }),
      step(s, p, dt) {
        s.ph += dt * (p.V / p.R) * 120;
      },
      draw(x, W, H, s, p, K) {
        RH.grid(x, W, H, LK(K));
        const m = Math.min(60, W * 0.12),
          L = m,
          T = m * 0.8,
          Rr = W - m,
          B = H - m * 0.8,
          w = Rr - L,
          h = B - T,
          per = 2 * (w + h),
          I = p.V / p.R,
          P = p.V * I;
        [
          ["#7a3f12", 6],
          ["#c8743a", 4],
          ["#f2b98a", 1.2],
        ].forEach(([c, lw]) => {
          x.strokeStyle = c;
          x.lineWidth = lw;
          x.strokeRect(L, T, w, h);
        });
        x.lineWidth = 1;
        const pt = (d) => {
          d = ((d % per) + per) % per;
          return d < w
            ? [L + d, T]
            : d < w + h
              ? [Rr, T + d - w]
              : d < 2 * w + h
                ? [Rr - (d - w - h), B]
                : [L, B - (d - 2 * w - h)];
        };
        x.fillStyle = K.acc;
        for (let d = 0; d < per; d += 26) {
          const [X, Y] = pt(d - s.ph);
          x.beginPath();
          x.arc(X, Y, 3.2, 0, TAU);
          x.fill();
        }
        const cy = (T + B) / 2,
          cx = (L + Rr) / 2;
        {
          const cw = 30,
            ch = 70,
            X0 = L - cw / 2,
            Y0 = cy - ch / 2;
          x.save();
          x.shadowColor = "rgba(0,0,0,.3)";
          x.shadowBlur = 8;
          x.shadowOffsetX = 3;
          const g = x.createLinearGradient(X0, 0, X0 + cw, 0);
          g.addColorStop(0, "#1d1f23");
          g.addColorStop(0.35, "#5a5f69");
          g.addColorStop(1, "#15171a");
          x.fillStyle = g;
          RH.rr(x, X0, Y0, cw, ch, 6);
          x.fill();
          x.restore();
          const gb = x.createLinearGradient(X0, 0, X0 + cw, 0);
          gb.addColorStop(0, "#8a6a10");
          gb.addColorStop(0.35, "#ffd65a");
          gb.addColorStop(1, "#7a5a08");
          x.fillStyle = gb;
          x.fillRect(X0, Y0, cw, ch * 0.28);
          RH.metalRect(x, X0 + cw * 0.3, Y0 - 6, cw * 0.4, 7, true, "#c9ced6");
          txt(x, "+", L, Y0 + ch * 0.2, "#3a2a00", 14, "center", 700);
          txt(x, "−", L, Y0 + ch - 8, "#ddd", 14, "center", 700);
          txt(
            x,
            `${f(p.V, 1)} V`,
            L + cw / 2 + 8,
            cy + 5,
            K.ink,
            14,
            "left",
            600,
          );
        }
        {
          const bw2 = 78,
            bh = 22;
          x.save();
          x.shadowColor = "rgba(0,0,0,.25)";
          x.shadowBlur = 6;
          x.shadowOffsetY = 3;
          const g = x.createLinearGradient(0, T - bh / 2, 0, T + bh / 2);
          g.addColorStop(0, "#f6e6c4");
          g.addColorStop(0.5, "#e3c48e");
          g.addColorStop(1, "#b8955c");
          x.fillStyle = g;
          RH.rr(x, cx - bw2 / 2, T - bh / 2, bw2, bh, bh / 2);
          x.fill();
          x.restore();
          const R0 = p.R,
            dg = String(Math.round(R0)).padStart(2, "0"),
            BC = [
              "#000",
              "#8b4513",
              "#e0262f",
              "#ff8c00",
              "#ffd700",
              "#138a52",
              "#2b3cff",
              "#8e44ff",
              "#808080",
              "#fff",
            ],
            mult = Math.max(0, String(Math.round(R0)).length - 2);
          [BC[+dg[0]], BC[+dg[1]], BC[mult], "#d4af37"].forEach((c, i) => {
            x.fillStyle = c;
            x.fillRect(
              cx - bw2 / 2 + 14 + i * (i === 3 ? 15 : 12),
              T - bh / 2 + 1,
              6,
              bh - 2,
            );
          });
        }
        txt(x, `${p.R} Ω`, cx, T + 32, K.ink, 14, "center", 600);
        const br = Math.min(1, Math.sqrt(P / 40)),
          g = x.createRadialGradient(Rr, cy, 4, Rr, cy, 70 * br + 18);
        g.addColorStop(0, `rgba(255,204,51,${0.9 * br})`);
        g.addColorStop(1, "rgba(255,204,51,0)");
        x.fillStyle = g;
        x.beginPath();
        x.arc(Rr, cy, 90, 0, TAU);
        x.fill();
        RH.metalRect(x, Rr - 9, cy + 12, 18, 16, true, "#b8bec7");
        x.beginPath();
        x.arc(Rr, cy, 17, 0, TAU);
        const bg2 = x.createRadialGradient(Rr - 5, cy - 6, 2, Rr, cy, 17);
        bg2.addColorStop(0, br > 0.05 ? "#fffbe0" : "rgba(255,255,255,.9)");
        bg2.addColorStop(
          1,
          br > 0.05
            ? `rgba(255,${(200 - 60 * br) | 0},60,${0.5 + 0.5 * br})`
            : "rgba(210,225,235,.55)",
        );
        x.fillStyle = bg2;
        x.fill();
        x.strokeStyle = "rgba(120,140,160,.8)";
        x.lineWidth = 1.5;
        x.stroke();
        x.strokeStyle = br > 0.05 ? "#fff5c0" : "#6b6f76";
        x.lineWidth = 1.2;
        x.beginPath();
        x.moveTo(Rr - 5, cy + 10);
        x.lineTo(Rr - 4, cy - 2);
        for (let i = 0; i < 5; i++)
          x.lineTo(Rr - 4 + i * 2, cy - 2 + (i % 2 ? -3 : 0));
        x.lineTo(Rr + 5, cy + 10);
        x.stroke();
        x.lineWidth = 1;
        txt(
          x,
          `${f(I, 3)} A`,
          cx,
          cy + 6,
          K.acc,
          Math.min(40, W / 10),
          "center",
          700,
        );
        txt(x, "current", cx, cy + 28, K.mut, 13, "center");
      },
      read: (s, p) => {
        const I = p.V / p.R;
        return [
          ["Current", f(I, 3) + " A"],
          ["Power", f(p.V * I, 2) + " W"],
          ["V ÷ R", f(p.V / p.R, 3)],
          [
            "Bulb",
            Math.round(Math.min(1, Math.sqrt((p.V * I) / 40)) * 100) + "%",
          ],
        ];
      },
    },
    {
      id: "titration",
      t: "Acid-base titration",
      sub: "Chemistry",
      lv: ["K-12", "Higher ed"],
      d: "Add sodium hydroxide to 25 mL of acid and trace the pH curve to the equivalence point.",
      q: "How does the curve change between a strong and a weak acid? Where does the indicator turn pink?",
      c: [
        ["acid", "Acid", "sel", ["Strong (HCl)", "Weak (acetic acid)"], 0],
        ["Ca", "Acid concentration", 0.05, 0.2, 0.01, 0.1, "mol/L"],
        ["Cb", "NaOH concentration", 0.05, 0.2, 0.01, 0.1, "mol/L"],
        ["Vb", "NaOH added", 0, 50, 0.1, 12, "mL"],
      ],
      init: () => ({ t: 0 }),
      step(s, p, dt) {
        s.t += dt;
      },
      draw(x, W, H, s, p, K) {
        RH.grid(x, W, H, LK(K));
        const bw = Math.min(150, W * 0.26),
          x0 = bw + 44,
          x1 = W - 18,
          y0 = 18,
          y1 = H - 38,
          X = (v) => x0 + (v / 50) * (x1 - x0),
          Y = (q) => y1 - (q / 14) * (y1 - y0),
          ph = pH(p, p.Vb),
          veq = (p.Ca * 25) / p.Cb;
        const bx = bw / 2 + 10,
          bt = H * 0.42;
        RH.metalRect(x, bx - bw * 0.38, H - 24, bw * 0.76, 8, false, "#5b616b");
        RH.metalRect(x, bx - bw * 0.32, 6, 5, H - 24, true, "#9aa3ad");
        RH.metalRect(
          x,
          bx - bw * 0.32,
          bt * 0.35,
          bw * 0.32 - 6,
          6,
          false,
          "#7d8691",
        );
        RH.liquid(
          x,
          bx - 4,
          12 + (bt - 4) * (p.Vb / 50),
          8,
          (bt - 4) * (1 - p.Vb / 50),
          "glycerine",
          2,
        );
        RH.glass(x, bx - 4, 8, 8, bt, { t: 2, rim: false });
        x.fillStyle = "rgba(30,40,60,.7)";
        for (let v = 0; v <= 50; v += 5) {
          const y = 12 + ((bt - 4) * v) / 50;
          x.fillRect(bx + 4, y, v % 10 ? 3 : 6, 1);
        }
        RH.metalRect(x, bx - 9, bt + 6, 18, 6, false, "#2f3640");
        x.fillStyle = "rgba(200,225,240,.8)";
        x.fillRect(bx - 1.5, bt + 8, 3, 10);
        if (p.Vb < 50 && p.Vb > 0) {
          const dy = (s.t * 1.6) % 1,
            Y = bt + 20 + dy * H * 0.2;
          x.beginPath();
          x.moveTo(bx, Y - 5);
          x.quadraticCurveTo(bx + 3.5, Y + 1, bx, Y + 3);
          x.quadraticCurveTo(bx - 3.5, Y + 1, bx, Y - 5);
          x.fillStyle = "rgba(200,225,245,.85)";
          x.fill();
          x.strokeStyle = "rgba(120,150,180,.8)";
          x.stroke();
        }
        const fy = H * 0.66,
          fb = H - 30;
        x.fillStyle = "#fbfbfb";
        x.fillRect(bx - bw * 0.48, fb, bw * 0.96, 6);
        x.fillStyle = "rgba(0,0,0,.12)";
        x.fillRect(bx - bw * 0.48, fb + 6, bw * 0.96, 2);
        const lv = fy + (fb - fy) * 0.42,
          k = (lv - fy) / (fb - fy);
        x.beginPath();
        x.moveTo(bx - 12 - (bw * 0.42 - 12) * k, lv);
        x.lineTo(bx + 12 + (bw * 0.42 - 12) * k, lv);
        x.lineTo(bx + bw * 0.42 - 2, fb - 2);
        x.lineTo(bx - bw * 0.42 + 2, fb - 2);
        x.closePath();
        x.fillStyle =
          ph > 8.2
            ? `rgba(235,40,150,${Math.min(0.85, 0.18 + (ph - 8.2) / 3)})`
            : "rgba(225,238,248,.6)";
        x.fill();
        x.beginPath();
        x.moveTo(bx - 12, fy - 14);
        x.lineTo(bx - 12, fy);
        x.lineTo(bx - bw * 0.42, fb);
        x.lineTo(bx + bw * 0.42, fb);
        x.lineTo(bx + 12, fy);
        x.lineTo(bx + 12, fy - 14);
        x.strokeStyle = "rgba(110,140,165,.85)";
        x.lineWidth = 3;
        x.stroke();
        x.strokeStyle = "rgba(255,255,255,.9)";
        x.lineWidth = 1.2;
        x.stroke();
        x.beginPath();
        x.moveTo(bx - 6, fy + 4);
        x.lineTo(bx - bw * 0.3, fb - 8);
        x.strokeStyle = "rgba(255,255,255,.55)";
        x.lineWidth = 2.5;
        x.stroke();
        x.lineWidth = 1;
        x.strokeStyle = K.line;
        x.beginPath();
        x.moveTo(x0, y0);
        x.lineTo(x0, y1);
        x.lineTo(x1, y1);
        x.stroke();
        [0, 7, 14].forEach((q) =>
          txt(x, q, x0 - 8, Y(q) + 4, K.mut, 12, "right"),
        );
        for (let v = 0; v <= 50; v += 10)
          txt(x, v, X(v), y1 + 18, K.mut, 12, "center");
        txt(x, "NaOH added (mL)", x1, y1 + 32, K.mut, 12, "right");
        txt(x, "pH", x0 + 6, y0 + 10, K.mut, 12);
        if (veq <= 50) {
          x.setLineDash([4, 5]);
          x.strokeStyle = K.yel;
          x.beginPath();
          x.moveTo(X(veq), y0);
          x.lineTo(X(veq), y1);
          x.stroke();
          x.setLineDash([]);
          txt(x, "equivalence", X(veq) + 6, y0 + 24, K.mut, 12);
        }
        x.strokeStyle = K.acc;
        x.lineWidth = 2.5;
        x.beginPath();
        for (let i = 0; i <= 250; i++) {
          const v = i / 5;
          const Yp = Y(pH(p, v));
          i ? x.lineTo(X(v), Yp) : x.moveTo(X(v), Yp);
        }
        x.stroke();
        x.lineWidth = 1;
        x.beginPath();
        x.arc(X(p.Vb), Y(ph), 7, 0, TAU);
        x.fillStyle = K.cor;
        x.fill();
      },
      read: (s, p) => {
        const ph = pH(p, p.Vb);
        return [
          ["pH", f(ph)],
          ["Equivalence", f((p.Ca * 25) / p.Cb, 1) + " mL"],
          ["Indicator", ph > 8.2 ? "pink" : "colourless"],
          ["Total volume", f(25 + p.Vb, 1) + " mL"],
        ];
      },
    },
    {
      id: "gas",
      t: "Gas laws in a box",
      sub: "Chemistry",
      lv: ["K-12"],
      d: "Heat, compress or add particles and see the pressure follow PV = nRT.",
      q: "Keeping temperature fixed, what happens to pressure when you halve the volume?",
      c: [
        ["T", "Temperature", 100, 800, 10, 300, "K"],
        ["N", "Particles", 10, 200, 5, 60, ""],
        ["V", "Volume", 5, 20, 0.5, 12, "L"],
      ],
      init(p) {
        const bw = p.V / 20,
          ps = [];
        for (let i = 0; i < p.N; i++) {
          const a = Math.random() * TAU,
            k = 0.6 + Math.random() * 0.8;
          ps.push({
            x: Math.random() * bw,
            y: Math.random(),
            vx: Math.cos(a) * k,
            vy: Math.sin(a) * k,
          });
        }
        return { ps, hits: 0 };
      },
      step(s, p, dt) {
        const bw = p.V / 20,
          sp = 0.35 * Math.sqrt(p.T / 300);
        s.ps.forEach((q) => {
          q.x += q.vx * sp * dt;
          q.y += q.vy * sp * dt * 1.6;
          if (q.x < 0) {
            q.x = -q.x;
            q.vx *= -1;
          }
          if (q.x > bw) {
            q.x = 2 * bw - q.x;
            q.vx *= -1;
          }
          if (q.y < 0) {
            q.y = -q.y;
            q.vy *= -1;
          }
          if (q.y > 1) {
            q.y = 2 - q.y;
            q.vy *= -1;
          }
        });
      },
      draw(x, W, H, s, p, K) {
        RH.grid(x, W, H, LK(K));
        const L = 20,
          T = 20,
          bw = ((W - 60) * p.V) / 20,
          bh = H - 56;
        x.fillStyle = "rgba(220,230,240,.35)";
        x.fillRect(L, T, bw, bh);
        RH.metalRect(x, L - 8, T - 8, W - L - 4, 8, false, "#8c949e");
        RH.metalRect(x, L - 8, T + bh, W - L - 4, 8, false, "#8c949e");
        RH.metalRect(x, L - 8, T - 8, 8, bh + 16, true, "#8c949e");
        RH.metalRect(x, L + bw, T, 14, bh, true, "#b8bec7");
        x.fillStyle = "#22252b";
        x.fillRect(L + bw + 3, T, 2, bh);
        x.fillRect(L + bw + 9, T, 2, bh);
        RH.metalRect(
          x,
          L + bw + 14,
          T + bh / 2 - 5,
          W - L - bw - 18,
          10,
          false,
          "#c9ced6",
        );
        x.lineWidth = 1;
        const hue = 220 - ((p.T - 100) / 700) * 210,
          mc = hsl2hex(hue, 80, 55);
        s.ps.forEach((q) =>
          RH.sphere(x, L + q.x * (W - 60), T + q.y * bh, 4.5, mc),
        );
        const P = ((p.N / 100) * 8.314 * p.T) / p.V;
        txt(x, `P = ${f(P, 0)} kPa`, L, H - 14, K.ink, 15, "left", 600);
        txt(x, `${f(p.V, 1)} L`, L + bw - 4, H - 14, K.mut, 13, "right");
      },
      read: (s, p) => [
        ["Pressure", f(((p.N / 100) * 8.314 * p.T) / p.V, 1) + " kPa"],
        ["Moles", f(p.N / 100) + " mol"],
        ["RMS speed (N₂)", f(Math.sqrt((3 * 8.314 * p.T) / 0.028), 0) + " m/s"],
        ["PV ÷ T", f((p.N / 100) * 8.314, 2)],
      ],
    },
    {
      id: "punnett",
      t: "Mendelian genetics",
      sub: "Biology",
      lv: ["K-12", "Higher ed"],
      d: "Cross two pea plants and compare expected Punnett ratios with a random sample of offspring.",
      q: "Two purple plants produce white offspring. What must their genotypes be?",
      c: [
        ["g1", "Parent 1", "sel", ["AA", "Aa", "aa"], 1],
        ["g2", "Parent 2", "sel", ["AA", "Aa", "aa"], 1],
        ["n", "Offspring sampled", 10, 1000, 10, 100, ""],
      ],
      init(p) {
        const G = ["AA", "Aa", "aa"],
          a = G[p.g1],
          b = G[p.g2];
        let dom = 0;
        for (let i = 0; i < p.n; i++)
          if (
            a[(Math.random() * 2) | 0] === "A" ||
            b[(Math.random() * 2) | 0] === "A"
          )
            dom++;
        return { a, b, dom };
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const gs = Math.min((H - 50) / 3, (W * 0.5) / 3),
          ox = 20,
          oy = 24,
          cells = [];
        for (let i = 0; i < 2; i++)
          for (let j = 0; j < 2; j++)
            cells.push([i, j, [s.a[i], s.b[j]].sort().join("")]);
        [...s.b].forEach((c, j) =>
          txt(
            x,
            c,
            ox + gs * (j + 1.5),
            oy + gs * 0.6,
            K.acc,
            22,
            "center",
            700,
          ),
        );
        [...s.a].forEach((c, i) =>
          txt(
            x,
            c,
            ox + gs * 0.5,
            oy + gs * (i + 1.6),
            K.cor,
            22,
            "center",
            700,
          ),
        );
        cells.forEach(([i, j, g]) => {
          const X = ox + gs * (j + 1),
            Y = oy + gs * (i + 1);
          x.strokeStyle = K.line;
          x.strokeRect(X, Y, gs, gs);
          const d = g.includes("A");
          x.beginPath();
          x.arc(X + gs / 2, Y + gs * 0.42, gs * 0.2, 0, TAU);
          x.fillStyle = d ? "#8a4dff" : "#ffffff";
          x.fill();
          x.strokeStyle = K.ink;
          x.stroke();
          txt(x, g, X + gs / 2, Y + gs * 0.86, K.ink, 14, "center", 600);
        });
        const exp = cells.filter((c) => c[2].includes("A")).length / 4,
          obs = s.dom / p.n,
          cx = ox + gs * 3 + 30,
          cw = W - cx - 20;
        if (cw > 80) {
          [
            ["Expected purple", exp, K.acc],
            ["Observed purple", obs, K.cor],
          ].forEach(([l, v, c], k) => {
            const Y = oy + 20 + k * 62;
            txt(x, l, cx, Y, K.mut, 13);
            x.fillStyle = K.grid;
            x.fillRect(cx, Y + 8, cw, 20);
            x.fillStyle = c;
            x.fillRect(cx, Y + 8, cw * v, 20);
            txt(
              x,
              Math.round(v * 100) + "%",
              cx + cw,
              Y,
              K.ink,
              13,
              "right",
              600,
            );
          });
        }
      },
      read: (s, p) => {
        const cells = [];
        for (const a of s.a)
          for (const b of s.b) cells.push([a, b].sort().join(""));
        const c = (g) => cells.filter((x) => x === g).length;
        return [
          ["Expected purple", c("AA") * 25 + c("Aa") * 25 + "%"],
          ["Observed purple", f((s.dom / p.n) * 100, 1) + "%"],
          ["AA : Aa : aa", `${c("AA")} : ${c("Aa")} : ${c("aa")}`],
          ["Sample", p.n + " plants"],
        ];
      },
    },
    {
      id: "ecology",
      t: "Predator and prey",
      sub: "Biology",
      lv: ["Higher ed"],
      d: "Model hares and lynx with Lotka-Volterra equations and watch the cycles emerge.",
      q: "If prey breed faster, do predators end up more numerous, or do prey?",
      c: [
        ["a", "Prey birth rate", 0.4, 1.5, 0.05, 1, ""],
        ["b", "Predation rate", 0.01, 0.05, 0.002, 0.02, ""],
        ["g", "Predator death rate", 0.2, 1.2, 0.05, 0.6, ""],
      ],
      init: () => ({ x: 40, y: 20, t: 0, h: [] }),
      step(s, p, dt) {
        const d = 0.01,
          n = 20,
          h = (dt * 2) / n,
          F = (x, y) => [p.a * x - p.b * x * y, d * x * y - p.g * y];
        for (let i = 0; i < n; i++) {
          const [a1, b1] = F(s.x, s.y),
            [a2, b2] = F(s.x + (a1 * h) / 2, s.y + (b1 * h) / 2);
          s.x = Math.max(0.01, s.x + a2 * h);
          s.y = Math.max(0.01, s.y + b2 * h);
        }
        s.t += dt * 2;
        s.h.push([s.x, s.y]);
        if (s.h.length > 480) s.h.shift();
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const L = 40,
          T = 30,
          Rr = W - 16,
          B = H - 30,
          mx = Math.max(10, ...s.h.map((q) => Math.max(q[0], q[1]))) * 1.1,
          X = (i) => L + (i / 480) * (Rr - L),
          Y = (v) => B - (v / mx) * (B - T);
        x.strokeStyle = K.line;
        x.beginPath();
        x.moveTo(L, T);
        x.lineTo(L, B);
        x.lineTo(Rr, B);
        x.stroke();
        txt(x, f(mx, 0), L - 6, T + 4, K.mut, 12, "right");
        txt(x, "0", L - 6, B + 4, K.mut, 12, "right");
        txt(x, "time →", Rr, B + 20, K.mut, 12, "right");
        [
          [0, K.acc, "Prey (hares)"],
          [1, K.cor, "Predators (lynx)"],
        ].forEach(([k, c, l], j) => {
          x.strokeStyle = c;
          x.lineWidth = 2.5;
          x.beginPath();
          s.h.forEach((q, i) =>
            i ? x.lineTo(X(i), Y(q[k])) : x.moveTo(X(i), Y(q[k])),
          );
          x.stroke();
          x.fillStyle = c;
          x.fillRect(L + 10 + j * 140, 10, 12, 12);
          txt(x, l, L + 28 + j * 140, 20, K.ink, 13);
        });
        x.lineWidth = 1;
      },
      read: (s, p) => [
        ["Prey", f(s.x, 0)],
        ["Predators", f(s.y, 0)],
        ["Years", f(s.t, 1)],
        ["Balance point", `${f(p.g / 0.01, 0)} / ${f(p.a / p.b, 0)}`],
      ],
    },
    {
      id: "waves",
      t: "Transforming sine waves",
      sub: "Math",
      lv: ["K-12", "Higher ed"],
      d: "Stretch, shift and slide y = A·sin(Bx + C) + D and see each parameter act on the graph.",
      q: "Which parameter changes the period, and by what rule?",
      c: [
        ["fn", "Function", "sel", ["sin", "cos"], 0],
        ["A", "Amplitude A", 0.5, 3, 0.1, 1.5, ""],
        ["B", "Frequency B", 0.25, 4, 0.05, 1, ""],
        ["C", "Phase C", -3.14, 3.14, 0.01, 0, ""],
        ["D", "Midline D", -2, 2, 0.1, 0, ""],
      ],
      init: () => ({ t: 0 }),
      step(s, p, dt) {
        s.t += dt;
      },
      draw(x, W, H, s, p, K) {
        grid(x, W, H, K);
        const X = (v) => W / 2 + (v / (2 * Math.PI)) * (W / 2 - 20),
          Y = (v) => H / 2 - (v / 5) * (H / 2 - 16),
          F = (v) => p.A * (p.fn ? Math.cos : Math.sin)(p.B * v + p.C) + p.D;
        x.strokeStyle = K.line;
        x.beginPath();
        x.moveTo(0, Y(0));
        x.lineTo(W, Y(0));
        x.moveTo(X(0), 0);
        x.lineTo(X(0), H);
        x.stroke();
        ["−2π", "−π", "", "π", "2π"].forEach(
          (l, i) =>
            l &&
            txt(x, l, X((i - 2) * Math.PI), Y(0) + 18, K.mut, 12, "center"),
        );
        [-4, -2, 2, 4].forEach((v) =>
          txt(x, v, X(0) - 6, Y(v) + 4, K.mut, 12, "right"),
        );
        x.setLineDash([4, 5]);
        x.strokeStyle = K.line;
        x.beginPath();
        for (let i = 0; i <= 200; i++) {
          const v = -2 * Math.PI + (i / 50) * Math.PI;
          i ? x.lineTo(X(v), Y(Math.sin(v))) : x.moveTo(X(v), Y(Math.sin(v)));
        }
        x.stroke();
        x.strokeStyle = K.yel;
        x.beginPath();
        x.moveTo(0, Y(p.D));
        x.lineTo(W, Y(p.D));
        x.stroke();
        x.setLineDash([]);
        x.strokeStyle = K.acc;
        x.lineWidth = 3;
        x.beginPath();
        for (let i = 0; i <= 400; i++) {
          const v = -2 * Math.PI + (i / 100) * Math.PI;
          i ? x.lineTo(X(v), Y(F(v))) : x.moveTo(X(v), Y(F(v)));
        }
        x.stroke();
        x.lineWidth = 1;
        const tv = ((s.t * 1.2) % (4 * Math.PI)) - 2 * Math.PI;
        x.beginPath();
        x.arc(X(tv), Y(F(tv)), 7, 0, TAU);
        x.fillStyle = K.cor;
        x.fill();
        txt(
          x,
          `y = ${f(p.A, 1)}·${p.fn ? "cos" : "sin"}(${f(p.B)}x ${p.C < 0 ? "−" : "+"} ${f(Math.abs(p.C))}) ${p.D < 0 ? "−" : "+"} ${f(Math.abs(p.D), 1)}`,
          14,
          22,
          K.ink,
          14,
          "left",
          600,
        );
      },
      read: (s, p) => [
        ["Amplitude", f(p.A, 1)],
        ["Period", f(TAU / p.B)],
        ["Phase shift", f(-p.C / p.B)],
        ["Range", `${f(p.D - p.A, 1)} to ${f(p.D + p.A, 1)}`],
      ],
    },
    {
      id: "gears",
      t: "Gear trains",
      sub: "Engineering",
      lv: ["Technical", "K-12"],
      d: "Mesh two gears and trade speed for torque. See why bikes and gearboxes work.",
      q: "To lift a heavy load with a small motor, should the driven gear be bigger or smaller?",
      c: [
        ["t1", "Driver teeth", 8, 60, 1, 16, ""],
        ["t2", "Driven teeth", 8, 60, 1, 32, ""],
        ["rpm", "Input speed", 10, 120, 5, 40, "rpm"],
        ["tq", "Input torque", 1, 50, 1, 10, "N·m"],
      ],
      init: () => ({ a: 0 }),
      step(s, p, dt) {
        s.a += ((p.rpm * TAU) / 60) * dt * 0.5;
      },
      draw(x, W, H, s, p, K) {
        RH.grid(x, W, H, LK(K));
        const m = Math.min(
            (W - 40) / (p.t1 + p.t2 + 2),
            (H - 60) / (Math.max(p.t1, p.t2) + 2),
          ),
          r1 = (m * p.t1) / 2,
          r2 = (m * p.t2) / 2,
          c1 = (W - m * (p.t1 + p.t2 + 2)) / 2 + r1 + m,
          cy = H / 2 - 6,
          p1 = TAU / p.t1,
          p2 = TAU / p.t2,
          a2 = Math.PI - 0.8 * p2 - ((s.a - -0.3 * p1) * p.t1) / p.t2;
        gear(
          x,
          c1,
          cy,
          r1,
          m * 0.5,
          p.t1,
          s.a - 0.3 * p1,
          "#aab2bc",
          "#2a2e35",
        );
        gear(x, c1 + r1 + r2, cy, r2, m * 0.5, p.t2, a2, "#c9a23f", "#2a2e35");
        txt(x, `${p.rpm} rpm`, c1, H - 14, K.ink, 14, "center", 600);
        txt(
          x,
          `${f((p.rpm * p.t1) / p.t2, 1)} rpm`,
          c1 + r1 + r2,
          H - 14,
          K.ink,
          14,
          "center",
          600,
        );
      },
      read: (s, p) => [
        ["Gear ratio", f(p.t2 / p.t1) + " : 1"],
        ["Output speed", f((p.rpm * p.t1) / p.t2, 1) + " rpm"],
        ["Output torque", f((p.tq * p.t2) / p.t1, 1) + " N·m"],
        ["Direction", "reversed"],
      ],
    },
  ];

  /* hands-on interaction for the featured labs */
  {
    const S = (id) => SIMS.find((d) => d.id === id),
      cl = (v, a, b) => Math.max(a, Math.min(b, v)),
      snap = (v, st, a, b) => +cl(Math.round(v / st) * st, a, b).toFixed(4),
      hold = (d) => {
        const s0 = d.step;
        d.step = function (s, p, dt) {
          if (!s._h) s0.call(d, s, p, dt);
        };
      };
    const pe = S("pendulum");
    hold(pe);
    pe.hint = "Grab the bob, pull it to one side and let go.";
    pe.drag = (s, p, X, Y, W, H, ph) => {
      if (ph === "down") s._h = 1;
      else if (ph === "move" && s._h) {
        const th = cl(Math.atan2(X - W / 2, Y - 26), -1.4, 1.4);
        s.th = th;
        s.w = 0;
        s.prev = 0;
        s.last = null;
        s.T = null;
        p.a0 = snap(Math.abs(th) / R2, 1, 5, 80);
      } else {
        s._h = 0;
        s.t = 0;
      }
    };
    const pr = S("projectile");
    hold(pr);
    pr.hint =
      "Drag from the launcher like a slingshot: the direction sets the angle, the length sets the speed.";
    pr.drag = (s, p, X, Y, W, H, ph) => {
      if (ph === "down") {
        s._h = 1;
      }
      if (ph !== "up" && s._h) {
        const dx = X - 40,
          dy = H - 34 - Y;
        p.ang = snap(Math.atan2(dy, Math.max(dx, 1)) / R2, 1, 5, 85);
        p.v = snap(
          (Math.hypot(dx, dy) / (Math.min(W, H) * 0.7)) * 40,
          1,
          5,
          40,
        );
        s.t = 0;
        s.hold = 0;
      } else {
        s._h = 0;
        s.t = 0;
        s.hold = 0;
      }
    };
    const oh = S("ohm");
    oh.hint =
      "Drag up or down to change the battery voltage; drag sideways to change the resistance.";
    oh.drag = (s, p, X, Y, W, H, ph) => {
      if (ph === "up") return;
      p.V = snap((1 - cl(Y / H, 0, 1)) * 24, 0.5, 0, 24);
      p.R = snap(1 + cl(X / W, 0, 1) * 99, 1, 1, 100);
    };
    const ti = S("titration");
    ti.hint = "Drag along the graph to add sodium hydroxide from the burette.";
    ti.drag = (s, p, X, Y, W, H, ph) => {
      if (ph === "up") return;
      const bw = Math.min(150, W * 0.26),
        x0 = bw + 44,
        x1 = W - 18;
      p.Vb = snap(((X - x0) / (x1 - x0)) * 50, 0.1, 0, 50);
    };
    const ga = S("gas");
    ga.hint = "Drag the piston to squash or expand the gas.";
    ga.drag = (s, p, X, Y, W, H, ph) => {
      if (ph === "up") return;
      const V = snap(((X - 20) / (W - 60)) * 20, 0.5, 5, 20),
        k = V / p.V;
      if (k !== 1) {
        s.ps.forEach((q) => (q.x *= k));
        p.V = V;
      }
    };
    const pu = S("punnett");
    pu.hint =
      "Tap a parent’s alleles (the coral letters on the left, blue letters on top) to change that parent.";
    pu.drag = (s, p, X, Y, W, H, ph) => {
      if (ph !== "down") return;
      const gs = Math.min((H - 50) / 3, (W * 0.5) / 3),
        ox = 20,
        oy = 24;
      if (X < ox + gs && Y > oy + gs) p.g1 = (p.g1 + 1) % 3;
      else if (Y < oy + gs && X > ox + gs && X < ox + gs * 3)
        p.g2 = (p.g2 + 1) % 3;
      else return;
      Object.assign(s, pu.init(p));
    };
    const ec = S("ecology");
    ec.hint =
      "Tap the top half to release 20 hares, the bottom half to add 5 lynx, and watch the cycle respond.";
    ec.drag = (s, p, X, Y, W, H, ph) => {
      if (ph !== "down") return;
      if (Y < H / 2) s.x += 20;
      else s.y += 5;
    };
    const wv = S("waves");
    wv.hint =
      "Drag the curve: up or down for amplitude, sideways to shift the phase.";
    wv.drag = (s, p, X, Y, W, H, ph) => {
      if (ph === "up") return;
      const v = ((H / 2 - Y) / (H / 2 - 16)) * 5;
      p.A = snap(Math.abs(v - p.D), 0.1, 0.5, 3);
      p.C = snap(
        (-((X - W / 2) / (W / 2 - 20)) * Math.PI * p.B) % (2 * Math.PI),
        0.01,
        -3.14,
        3.14,
      );
    };
    const ge = S("gears");
    ge.keep = true;
    hold(ge);
    ge.hint = "Grab the blue gear and turn it by hand.";
    ge.drag = (s, p, X, Y, W, H, ph) => {
      const m = Math.min(
          (W - 40) / (p.t1 + p.t2 + 2),
          (H - 60) / (Math.max(p.t1, p.t2) + 2),
        ),
        r1 = (m * p.t1) / 2,
        c1 = (W - m * (p.t1 + p.t2 + 2)) / 2 + r1 + m,
        a = Math.atan2(Y - (H / 2 - 6), X - c1);
      if (ph === "down") {
        s._h = 1;
        s._a = a;
      } else if (ph === "move" && s._h) {
        let d = a - s._a;
        if (d > Math.PI) d -= 2 * Math.PI;
        if (d < -Math.PI) d += 2 * Math.PI;
        s.a += d;
        s._a = a;
      } else s._h = 0;
    };
  }
  window.FEATURED = SIMS;
})();

/* OpenBench lab configurations: Physics */
(function () {
  const M = (e, m, q, p) => ({ e, m, q, p }),
    S = (q, cats, ...g) => ({
      e: "sort",
      q,
      cats,
      items: g.flatMap((a, i) => a.map((t) => [t, i])),
    }),
    ff = OB.H.f,
    sg = OB.H.sig,
    PI = Math.PI,
    TAU = 2 * PI;
  function heat(E, m) {
    const ci = 2100,
      cw = 4186,
      cs = 2010,
      Lf = 334000,
      Lv = 2.26e6;
    let e = E;
    const a = ci * m * 20;
    if (e < a) return -20 + e / (ci * m);
    e -= a;
    if (e < Lf * m) return 0;
    e -= Lf * m;
    const b = cw * m * 100;
    if (e < b) return e / (cw * m);
    e -= b;
    if (e < Lv * m) return 100;
    e -= Lv * m;
    return 100 + e / (cs * m);
  }
  const semf = (A) => {
    const Z = A / (1.98 + 0.0155 * A ** (2 / 3)),
      B =
        15.75 * A -
        17.8 * A ** (2 / 3) -
        (0.711 * Z * (Z - 1)) / A ** (1 / 3) -
        (23.7 * (A - 2 * Z) ** 2) / A;
    return Math.max(0, B / A);
  };
  const res = {
    e: "plot",
    q: "Drive an oscillator at different frequencies. Where is the amplitude largest, and how does damping change the peak?",
    c: [
      ["w0", "Natural frequency", 1, 5, 0.1, 3, "Hz"],
      ["b", "Damping", 0.1, 3, 0.05, 0.5, ""],
      ["wd", "Driving frequency", 0.2, 8, 0.05, 2.5, "Hz"],
    ],
    x: ["Driving frequency (Hz)", 0.2, 8],
    y: ["Amplitude", 0, null],
    f: (w, p) => 1 / Math.sqrt((p.w0 ** 2 - w * w) ** 2 + (p.b * w) ** 2),
    m: (p) => p.wd,
    r: (p) => {
      const A = 1 / Math.sqrt((p.w0 ** 2 - p.wd ** 2) ** 2 + (p.b * p.wd) ** 2),
        wr = Math.sqrt(Math.max(0, p.w0 ** 2 - (p.b * p.b) / 2));
      return [
        ["Amplitude now", ff(A, 3)],
        ["Resonance near", ff(wr, 2) + " Hz"],
        [
          "Peak amplitude",
          ff(1 / Math.sqrt((p.w0 ** 2 - wr * wr) ** 2 + (p.b * wr) ** 2), 3),
        ],
        ["More damping", "lower, wider peak"],
      ];
    },
  };
  OB.share = OB.share || {};
  OB.share.res = res;
  OB.add("physics", {
    "measurement-and-units": {
      "si units": S(
        "Which are the seven SI base units, and which are derived from them?",
        ["SI base unit", "Derived unit"],
        ["metre", "kilogram", "second", "ampere", "kelvin", "mole", "candela"],
        ["newton", "joule", "watt", "pascal", "volt", "hertz", "coulomb"],
      ),
      "significant figures": M(
        "num",
        "sigfig",
        "How many significant figures does your measurement justify? Watch how rounding changes the value.",
      ),
      "errors and uncertainty": M(
        "prob",
        "meas",
        "Take repeat readings of a 12.00 cm rod. Which kind of error spreads the readings out, and which shifts them all?",
      ),
      "scalars and vectors": S(
        "Does the quantity need a direction to describe it fully?",
        ["Scalar", "Vector"],
        ["mass", "speed", "distance", "temperature", "energy", "time"],
        [
          "velocity",
          "displacement",
          "force",
          "acceleration",
          "momentum",
          "weight",
        ],
      ),
      "dimensional analysis": S(
        "Match each quantity to its dimensions (M = mass, L = length, T = time).",
        ["[L]", "[L T⁻¹]", "[L T⁻²]", "[M L T⁻²]"],
        ["wavelength", "displacement", "radius"],
        ["speed", "velocity"],
        ["acceleration", "field strength g"],
        ["force", "weight", "tension"],
      ),
    },
    mechanics: {
      "motion in a straight line (kinematics)": M(
        "mech",
        "kin",
        "Predict the shape of the displacement-time graph under steady acceleration, then test it.",
      ),
      "newton's laws": M(
        "mech",
        "newton",
        "Double the force on the cart. What happens to its acceleration? Now double the mass instead.",
      ),
      friction: M(
        "mech",
        "slope",
        "At what angle does the block start to slide? How does that angle depend on the friction coefficient?",
      ),
      work: M(
        "mech",
        "energy",
        "Friction does work on the ball. Where does that energy end up?",
        { mu: 0.08 },
      ),
      "energy and power": M(
        "mech",
        "energy",
        "Trade potential energy for kinetic energy. With no friction, is the total energy conserved?",
        { mu: 0 },
      ),
      "momentum and collisions": M(
        "mech",
        "collide",
        "Is momentum conserved in both elastic and inelastic collisions? What about kinetic energy?",
      ),
      "rotational motion and torque": M(
        "mech",
        "lever",
        "Balance the beam: how far from the pivot must 5 kg sit to balance 10 kg at 1 m?",
      ),
      "gravitation and orbits": M(
        "orbit",
        "orbit",
        "Launch a planet faster or slower than circular speed. At what speed does it escape?",
      ),
      "statics and equilibrium": M(
        "vec",
        "forces",
        "Adjust three forces until the object is in equilibrium. What happens to the triangle of forces?",
      ),
    },
    "properties-of-matter": {
      density: M(
        "mech",
        "float",
        "Which objects float in water but sink in oil? Find the density at which an object only just floats.",
      ),
      pressure: M(
        "mech",
        "pressure",
        "How does pressure change with depth, and why are dams thicker at the bottom?",
      ),
      "elasticity (hooke's law)": M(
        "mech",
        "spring",
        "Double the mass on the spring. Does the extension double? Find the spring constant.",
      ),
      "fluids (buoyancy, bernoulli, viscosity)": M(
        "mech",
        "bern",
        "Why does the fluid speed up in the narrow section, and what happens to its pressure there?",
      ),
      "surface tension": M(
        "mech",
        "capil",
        "Why does water climb up a narrow tube while mercury is pushed down?",
      ),
    },
    "oscillations-and-waves": {
      "damping and resonance": res,
      "wave properties": M(
        "wave",
        "travel",
        "Change the frequency and the wavelength. Which one sets the wave speed?",
      ),
      sound: M(
        "wave",
        "sound",
        "Sound is a longitudinal wave. What changes when the pitch rises, and what changes when it gets louder?",
      ),
      "the doppler effect": M(
        "wave",
        "doppler",
        "Why does a siren sound higher as it approaches? What happens when the source outruns its own waves?",
      ),
      interference: M(
        "wave",
        "twosrc",
        "Where do waves from two sources reinforce each other, and where do they cancel?",
      ),
      diffraction: M(
        "wave",
        "slit",
        "When does a wave spread out most after passing through a gap?",
      ),
      "standing waves": M(
        "wave",
        "stand",
        "Pluck the string in different harmonics. How are the nodes, wavelength and frequency related?",
      ),
    },
    "thermal-physics": {
      temperature: {
        e: "plot",
        q: "Convert between Celsius, kelvin and Fahrenheit. At what temperature do °C and °F read the same?",
        c: [["T", "Temperature", -100, 200, 1, 25, "°C"]],
        x: ["Celsius (°C)", -100, 200],
        y: ["Reading", -200, 500],
        f: (t) => [t + 273.15, (t * 9) / 5 + 32, t],
        L: ["Kelvin", "Fahrenheit", "Celsius"],
        m: (p) => p.T,
        dash: [0, 0, 1],
        r: (p) => [
          ["Kelvin", ff(p.T + 273.15, 2) + " K"],
          ["Fahrenheit", ff((p.T * 9) / 5 + 32, 1) + " °F"],
          ["Absolute zero", "−273.15 °C = 0 K"],
          ["°C equals °F at", "−40°"],
        ],
      },
      "heat transfer (conduction, convection, radiation)": M(
        "part",
        "conduct",
        "Heat one end of a bar. Which material carries heat to the far end fastest?",
      ),
      "specific and latent heat": {
        e: "plot",
        q: "Heat a block of ice from −20 °C. Why does the temperature stop rising twice?",
        c: [
          ["m", "Mass of ice", 0.2, 2, 0.1, 1, "kg"],
          ["E", "Energy supplied", 0, 7000, 10, 600, "kJ"],
        ],
        x: (p) => ["Energy supplied (kJ)", 0, 3400 * p.m],
        y: ["Temperature (°C)", -30, 130],
        f: (E, p) => heat(E * 1000, p.m),
        m: (p) => Math.min(p.E, 3400 * p.m),
        r: (p) => [
          ["Temperature", ff(heat(p.E * 1000, p.m), 1) + " °C"],
          ["To melt (latent heat of fusion)", ff(334 * p.m, 0) + " kJ"],
          [
            "To boil away (latent heat of vaporisation)",
            ff(2260 * p.m, 0) + " kJ",
          ],
          ["Specific heat of water", "4.18 kJ/kg °C"],
        ],
      },
      "the laws of thermodynamics": {
        e: "ode",
        q: "Put a hot block against a cold one. Which way does heat flow, and where do they end up?",
        c: [
          ["T1", "Hot block", 40, 200, 5, 90, "°C"],
          ["T2", "Cold block", 0, 40, 1, 10, "°C"],
          ["m2", "Mass of cold ÷ hot block", 0.2, 5, 0.1, 1, ""],
        ],
        v: [
          ["Hot block", (p) => p.T1],
          ["Cold block", (p) => p.T2],
        ],
        d: (y, p) => {
          const q = 0.5 * (y[0] - y[1]);
          return [-q, q / p.m2];
        },
        T: 20,
        y: ["Temperature (°C)", 0, null],
        tu: "min",
        r: (y, p) => [
          ["Hot block", ff(y[0], 1) + " °C"],
          ["Cold block", ff(y[1], 1) + " °C"],
          [
            "Final temperature",
            ff((p.T1 + p.m2 * p.T2) / (1 + p.m2), 1) + " °C",
          ],
          ["Second law", "heat flows from hot to cold"],
        ],
      },
      "heat engines": {
        e: "plot",
        q: "How efficient can an engine be? Raise the hot reservoir temperature and watch the Carnot limit.",
        c: [
          ["Tc", "Cold reservoir", 250, 400, 5, 300, "K"],
          ["Th", "Hot reservoir", 300, 1500, 10, 800, "K"],
        ],
        x: ["Hot reservoir temperature (K)", 300, 1500],
        y: ["Maximum efficiency (%)", 0, 100],
        f: (T, p) => (T > p.Tc ? 100 * (1 - p.Tc / T) : NaN),
        m: (p) => p.Th,
        r: (p) => {
          const e = Math.max(0, 1 - p.Tc / p.Th);
          return [
            ["Carnot efficiency", ff(e * 100, 1) + "%"],
            ["Work from 1000 J of heat", ff(e * 1000, 0) + " J"],
            ["Heat rejected", ff((1 - e) * 1000, 0) + " J"],
            ["Formula", "η = 1 − Tc ÷ Th"],
          ];
        },
      },
      entropy: M(
        "part",
        "diffuse",
        "Remove the barrier and let the two gases mix. Why do they never unmix on their own?",
        { bar: 1 },
      ),
    },
    electricity: {
      charge: M(
        "field",
        "efield",
        "Give both charges the same sign, then opposite signs. When do they attract, and when do they repel?",
        { q2: 3 },
      ),
      "electric fields": M(
        "field",
        "efield",
        "Follow the field lines from positive to negative. Where is the field strongest?",
      ),
      potential: M(
        "field",
        "efield",
        "Look at the potential map. Where is the potential high, low and zero?",
        { vw: 1 },
      ),
      capacitance: M(
        "field",
        "cap",
        "How do plate area, separation and the dielectric change the capacitance?",
      ),
      current: {
        e: "build",
        m: "circuit",
        q: "Build the circuit from your question. Move the ammeter to different places in a series loop: is the current the same everywhere?",
        p: { pre: 0 },
      },
      "series and parallel circuits": {
        e: "build",
        m: "circuit",
        q: "Build any series or parallel circuit. What happens to the bulbs’ brightness, the current and the total resistance when you add another bulb in each arrangement?",
        p: { pre: 1 },
      },
      "kirchhoff's laws": {
        e: "build",
        m: "circuit",
        q: "Place ammeters in each branch and in the main line: do the branch currents add up to the total? Add voltmeters to check that voltages round a loop add up to the cell voltage.",
        p: { pre: 1 },
      },
      "domestic electricity": {
        e: "plot",
        q: "Which appliances cost the most to run? Work out the monthly cost from power and hours of use.",
        c: [
          ["P", "Appliance power", 5, 3000, 5, 2000, "W"],
          ["h", "Hours used per day", 0.5, 24, 0.5, 2, "h"],
          ["c", "Price per kWh", 0.05, 0.5, 0.01, 0.2, "$"],
        ],
        x: ["Hours used per day", 0, 24],
        y: ["Cost per month ($)", 0, null],
        f: (h, p) => (p.P / 1000) * h * 30 * p.c,
        m: (p) => p.h,
        r: (p) => {
          const k = (p.P / 1000) * p.h * 30,
            I = p.P / 230;
          return [
            ["Energy per month", ff(k, 1) + " kWh"],
            ["Cost per month", "$" + ff(k * p.c, 2)],
            ["Current at 230 V", ff(I, 2) + " A"],
            ["Fuse needed", I <= 3 ? "3 A" : I <= 5 ? "5 A" : "13 A"],
          ];
        },
      },
    },
    "magnetism-and-electromagnetism": {
      "magnetic fields": M(
        "field",
        "bfield",
        "Compare the field of a wire, a bar magnet and a solenoid. Where is each field strongest?",
      ),
      "the motor effect": M(
        "field",
        "motor",
        "Reverse the current or the field. Which way does the wire move, and how big is the force?",
      ),
      "electromagnetic induction": M(
        "field",
        "induce",
        "Move the magnet faster, add turns, use a stronger magnet. What makes the induced emf bigger?",
      ),
      generators: M(
        "field",
        "gen",
        "Spin the coil faster. What happens to the peak emf and to the frequency of the output?",
      ),
      transformers: M(
        "field",
        "transformer",
        "How must the turns ratio change to step 230 V down to 12 V? What happens to the current?",
      ),
      "ac circuits": {
        e: "plot",
        q: "What does the RMS value of an alternating voltage mean, and how does it relate to the peak?",
        c: [
          ["Vp", "Peak voltage", 10, 400, 5, 325, "V"],
          ["fr", "Frequency", 10, 100, 1, 50, "Hz"],
        ],
        x: ["Time (ms)", 0, 60],
        y: (p) => ["Voltage (V)", -p.Vp * 1.2, p.Vp * 1.2],
        f: (t, p) => [
          p.Vp * Math.sin((TAU * p.fr * t) / 1000),
          p.Vp / Math.SQRT2,
        ],
        L: ["Voltage", "RMS value"],
        dash: [0, 1],
        r: (p) => [
          ["RMS voltage", ff(p.Vp / Math.SQRT2, 1) + " V"],
          ["Period", ff(1000 / p.fr, 2) + " ms"],
          ["Peak-to-peak", ff(2 * p.Vp, 0) + " V"],
          ["Mains in many countries", "230 V RMS, 50 Hz"],
        ],
      },
    },
    "light-and-optics": {
      reflection: M(
        "ray",
        "reflect",
        "Measure the angles of incidence and reflection. What changes on a rough surface?",
      ),
      refraction: M(
        "ray",
        "refract",
        "Shine light from glass into air. At what angle does total internal reflection begin?",
      ),
      "lenses and mirrors": M(
        "ray",
        "lens",
        "Move the object toward the lens. When is the image real, virtual, magnified or inverted?",
      ),
      "optical instruments": M(
        "ray",
        "scope",
        "How do the focal lengths of the two lenses set a telescope’s magnification?",
      ),
      dispersion: M(
        "ray",
        "prism",
        "Why does a prism split white light into colours? Which colour bends most?",
      ),
      polarisation: M(
        "ray",
        "polar",
        "Rotate the second filter. At what angle does the light disappear?",
      ),
      "the electromagnetic spectrum": M(
        "ray",
        "em",
        "Slide across the spectrum. How do frequency and photon energy change with wavelength?",
      ),
    },
    "modern-physics": {
      "the photoelectric effect": M(
        "atom",
        "photo",
        "Does brighter red light free electrons from sodium? What about dim ultraviolet?",
      ),
      "wave-particle duality": {
        e: "plot",
        q: "Every moving particle has a de Broglie wavelength. Why do electrons diffract but tennis balls don’t?",
        c: [
          [
            "pt",
            "Particle",
            "sel",
            ["Electron", "Proton", "Tennis ball (58 g)"],
            0,
          ],
          ["lv", "Speed (power of ten, m/s)", 0, 7, 0.05, 6, ""],
        ],
        x: ["log₁₀ speed (m/s)", 0, 7],
        y: ["log₁₀ wavelength (m)", -40, -2],
        f: (l, p) =>
          Math.log10(6.626e-34 / ([9.11e-31, 1.67e-27, 0.058][p.pt] * 10 ** l)),
        m: (p) => p.lv,
        hl: () => [[-10, "size of an atom"]],
        r: (p) => {
          const lam =
            6.626e-34 / ([9.11e-31, 1.67e-27, 0.058][p.pt] * 10 ** p.lv);
          return [
            ["Speed", sg(10 ** p.lv, 3) + " m/s"],
            ["Wavelength λ = h/mv", sg(lam, 3) + " m"],
            [
              "Compared with an atom",
              lam > 1e-11
                ? "similar: diffraction is observable"
                : "far smaller: no visible wave effects",
            ],
            ["Formula", "λ = h / p"],
          ];
        },
      },
      "atomic models": M(
        "atom",
        "ruth",
        "Fire alpha particles at a gold nucleus. Why do a few bounce straight back?",
      ),
      "energy levels": M(
        "atom",
        "levels",
        "Drop an electron between levels in hydrogen. Which jumps give visible light?",
      ),
      "special and general relativity": {
        e: "plot",
        q: "How much slower does time run on a fast spaceship? Find the speed at which γ = 2.",
        c: [
          ["v", "Ship speed", 0, 0.995, 0.005, 0.8, "× c"],
          ["t", "Trip time on Earth", 1, 20, 1, 10, "years"],
        ],
        x: ["Speed (fraction of light speed)", 0, 0.999],
        y: ["Time dilation factor γ", 0, 10],
        f: (v) => 1 / Math.sqrt(1 - v * v),
        m: (p) => p.v,
        r: (p) => {
          const g = 1 / Math.sqrt(1 - p.v * p.v);
          return [
            ["γ", ff(g, 3)],
            ["Time on the ship", ff(p.t / g, 2) + " years"],
            ["Length contracted to", ff(100 / g, 1) + "%"],
            ["At everyday speeds", "γ ≈ 1"],
          ];
        },
      },
    },
    "nuclear-and-particle-physics": {
      radioactivity: S(
        "Match each property to alpha, beta or gamma radiation.",
        ["Alpha", "Beta", "Gamma"],
        ["helium nucleus", "stopped by paper", "most ionising", "charge +2"],
        ["fast electron", "stopped by thin aluminium", "charge −1"],
        ["electromagnetic wave", "reduced by thick lead", "no charge"],
      ),
      "half-life": M(
        "part",
        "decay",
        "Each nucleus decays at random. Why does half the sample still decay in a fixed time?",
      ),
      "fission and fusion": {
        e: "plot",
        q: "Why do light nuclei release energy by fusing, and heavy ones by splitting? Find the peak of the curve.",
        c: [["A", "Mass number", 4, 240, 1, 56, ""]],
        x: ["Mass number A", 4, 240],
        y: ["Binding energy per nucleon (MeV)", 0, 10],
        f: semf,
        m: (p) => p.A,
        vl: () => [[56, "iron-56"]],
        r: (p) => [
          ["Binding energy per nucleon", ff(semf(p.A), 2) + " MeV"],
          ["Total binding energy", ff(semf(p.A) * p.A, 0) + " MeV"],
          [
            "Energy released by",
            p.A < 56
              ? "fusion (joining)"
              : p.A > 60
                ? "fission (splitting)"
                : "neither: most stable region",
          ],
          ["Model", "liquid-drop formula"],
        ],
      },
      "the standard model": S(
        "Sort the fundamental particles of the standard model.",
        ["Quark", "Lepton", "Boson (force carrier)"],
        ["up", "down", "charm", "strange", "top", "bottom"],
        ["electron", "muon", "tau", "electron neutrino"],
        ["photon", "gluon", "W boson", "Z boson", "Higgs boson"],
      ),
      "quarks and leptons": S(
        "Which particles are made of quarks, and how many?",
        [
          "Baryon (three quarks)",
          "Meson (quark + antiquark)",
          "Lepton (no quarks)",
        ],
        ["proton (uud)", "neutron (udd)", "lambda Λ (uds)"],
        ["pion π⁺ (u d̄)", "kaon K⁺ (u s̄)", "J/ψ (c c̄)"],
        ["electron", "muon", "neutrino"],
      ),
    },
    "quantum-mechanics": {
      "the schrödinger equation": {
        e: "plot",
        q: "An electron trapped in a box can only have certain energies. Where is it most likely to be found?",
        c: [
          ["n", "Energy level n", 1, 6, 1, 1, ""],
          ["L", "Box width", 0.1, 2, 0.05, 0.5, "nm"],
          ["vw", "Show", "sel", ["Wavefunction ψ", "Probability |ψ|²"], 0],
        ],
        x: (p) => ["Position (nm)", 0, p.L],
        y: (p) => (p.vw ? ["|ψ|²", 0, 1.2] : ["ψ", -1.2, 1.2]),
        f: (x, p) => {
          const v = Math.sin((p.n * PI * x) / p.L);
          return p.vw ? v * v : v;
        },
        tr: false,
        r: (p) => [
          ["Energy Eₙ", ff((0.376 * p.n * p.n) / (p.L * p.L), 3) + " eV"],
          ["Nodes inside the box", String(p.n - 1)],
          ["Energy rule", "Eₙ ∝ n² / L²"],
          ["Most likely position", p.n === 1 ? "the centre" : p.n + " peaks"],
        ],
      },
      "uncertainty principle": {
        e: "plot",
        q: "Squeeze the particle’s position. What happens to the spread in its momentum?",
        c: [["dx", "Position spread Δx", 0.2, 3, 0.05, 1, ""]],
        x: ["Position or momentum (natural units)", -6, 6],
        y: ["Probability (peak = 1)", 0, 1.15],
        f: (x, p) => {
          const dp = 1 / (2 * p.dx);
          return [
            Math.exp((-x * x) / (2 * p.dx * p.dx)),
            Math.exp((-x * x) / (2 * dp * dp)),
          ];
        },
        L: ["Position", "Momentum"],
        tr: false,
        r: (p) => [
          ["Δx", ff(p.dx, 2)],
          ["Δp", ff(1 / (2 * p.dx), 2)],
          ["Δx × Δp", ff(0.5, 2) + " ħ (the minimum)"],
          ["Heisenberg", "Δx Δp ≥ ħ/2"],
        ],
      },
      "quantum tunnelling": {
        e: "plot",
        q: "An electron meets a barrier it can’t climb classically. How does the barrier’s width affect its chance of getting through?",
        c: [
          ["V", "Barrier height", 1, 10, 0.5, 5, "eV"],
          ["E", "Electron energy", 0.5, 9.5, 0.5, 2, "eV"],
          ["a", "Barrier width", 0.05, 1.5, 0.01, 0.4, "nm"],
        ],
        x: ["Barrier width (nm)", 0.05, 1.5],
        y: ["Transmission probability", 0, 1],
        f: (a, p) =>
          p.E >= p.V ? 1 : Math.exp(-2 * 5.123 * Math.sqrt(p.V - p.E) * a),
        m: (p) => p.a,
        r: (p) => {
          const T =
            p.E >= p.V ? 1 : Math.exp(-2 * 5.123 * Math.sqrt(p.V - p.E) * p.a);
          return [
            ["Transmission", sg(T, 3)],
            ["Out of a million electrons", sg(T * 1e6, 3) + " get through"],
            [
              "Decay length",
              p.E < p.V
                ? ff(1 / (5.123 * Math.sqrt(p.V - p.E)), 3) + " nm"
                : "—",
            ],
            ["Used in", "scanning tunnelling microscopes"],
          ];
        },
      },
      spin: {
        e: "prob",
        m: "coin",
        q: "Prepare electron spins at an angle, then measure them up or down. Can you predict a single result, or only the odds?",
        c: [
          ["th", "Spin preparation angle", 0, 180, 5, 60, "°"],
          ["rate", "Measurements per second", 1, 100, 1, 20, ""],
        ],
        pf: (p) => Math.cos((p.th * PI) / 360) ** 2,
        lab: ["Spin up", "Spin down"],
      },
    },
    "astrophysics-and-cosmology": {
      "the solar system": M(
        "orbit",
        "solar",
        "Watch the planets orbit. How does a planet’s distance from the Sun set its year length?",
      ),
      "stars and their life cycle": S(
        "How does a star’s mass decide how it lives and dies?",
        ["Sun-like star", "Massive star"],
        [
          "lives about 10 billion years",
          "becomes a red giant",
          "sheds a planetary nebula",
          "ends as a white dwarf",
        ],
        [
          "lives a few million years",
          "becomes a red supergiant",
          "explodes as a supernova",
          "ends as a neutron star or black hole",
        ],
      ),
      galaxies: S(
        "Classify the galaxies and their features.",
        ["Spiral", "Elliptical", "Irregular"],
        ["Milky Way", "Andromeda", "arms of young blue stars"],
        ["M87", "smooth oval shape", "mostly old red stars"],
        ["Large Magellanic Cloud", "no regular shape"],
      ),
      "the big bang": {
        e: "plot",
        q: "Distant galaxies recede faster. How old does the Hubble constant make the universe?",
        c: [
          ["H", "Hubble constant", 50, 100, 1, 70, "km/s per Mpc"],
          ["d", "Galaxy distance", 0, 1000, 10, 300, "Mpc"],
        ],
        x: ["Distance (Mpc)", 0, 1000],
        y: ["Recession speed (km/s)", 0, 90000],
        f: (d, p) => p.H * d,
        m: (p) => p.d,
        pts: () => [
          [40, 2600],
          [110, 8100],
          [190, 12700],
          [260, 19100],
          [350, 23800],
          [480, 34400],
          [600, 41300],
          [760, 53900],
          [880, 61000],
        ],
        r: (p) => [
          ["Recession speed", ff(p.H * p.d, 0) + " km/s"],
          ["Redshift z ≈ v/c", ff((p.H * p.d) / 3e5, 3)],
          ["Age ≈ 1/H₀", ff(977.8 / p.H, 1) + " billion years"],
          ["Hubble’s law", "v = H₀ d"],
        ],
      },
      "dark matter and dark energy": {
        e: "plot",
        q: "Stars far from a galaxy’s centre orbit too fast for the visible mass. How much unseen matter is needed?",
        c: [["h", "Dark matter halo", 0, 2, 0.05, 1, "× default"]],
        x: ["Distance from the centre (kpc)", 0.5, 40],
        y: ["Orbital speed (km/s)", 0, 350],
        f: (r, p) => {
          const Mv = 1 - Math.exp(-r / 3) * (1 + r / 3),
            vv = 520 * Math.sqrt(Mv / r),
            vh =
              p.h *
              200 *
              Math.sqrt(Math.max(0, 1 - (4 / r) * Math.atan(r / 4)));
          return [Math.sqrt(vv * vv + vh * vh), vv];
        },
        L: ["Visible + dark matter", "Visible matter only"],
        dash: [0, 1],
        tr: false,
        pts: () =>
          [
            [5, 195],
            [10, 215],
            [15, 220],
            [20, 218],
            [25, 222],
            [30, 220],
            [35, 219],
          ].map((q) => [q[0], q[1], "yel"]),
        r: (p) => {
          const f2 = (r) => {
              const Mv = 1 - Math.exp(-r / 3) * (1 + r / 3),
                vv = 520 * Math.sqrt(Mv / r),
                vh =
                  p.h *
                  200 *
                  Math.sqrt(Math.max(0, 1 - (4 / r) * Math.atan(r / 4)));
              return [Math.sqrt(vv * vv + vh * vh), vv];
            },
            a = f2(30);
          return [
            ["Speed at 30 kpc (with halo)", ff(a[0], 0) + " km/s"],
            ["Visible matter alone", ff(a[1], 0) + " km/s"],
            ["Observed (yellow dots)", "about 220 km/s"],
            ["Matching needs", "about 5× more dark than visible matter"],
          ];
        },
      },
    },
    electronics: {
      semiconductors: {
        e: "plot",
        q: "Heat a metal and a semiconductor. Why does one’s resistance rise while the other’s falls?",
        c: [["T", "Temperature", -20, 150, 1, 25, "°C"]],
        x: ["Temperature (°C)", -20, 150],
        y: ["Resistance (relative to 20 °C)", 0, null],
        f: (T) => [
          1 + 0.0039 * (T - 20),
          Math.exp(3500 * (1 / (T + 273) - 1 / 293)),
        ],
        L: ["Metal (copper)", "Semiconductor (thermistor)"],
        m: (p) => p.T,
        r: (p) => [
          ["Metal", ff(1 + 0.0039 * (p.T - 20), 2) + "×"],
          [
            "Semiconductor",
            ff(Math.exp(3500 * (1 / (p.T + 273) - 1 / 293)), 3) + "×",
          ],
          ["Metal: why", "atoms vibrate more and scatter electrons"],
          ["Semiconductor: why", "heat frees more charge carriers"],
        ],
      },
      diodes: {
        e: "plot",
        q: "Reverse the voltage across a diode. Why does current flow only one way, and only above a threshold?",
        c: [
          ["ty", "Diode", "sel", ["Silicon", "Germanium", "Red LED"], 0],
          ["V", "Applied voltage", -2, 2.2, 0.01, 0.7, "V"],
        ],
        x: ["Voltage (V)", -2, 2.2],
        y: ["Current (mA)", -5, 50],
        f: (V, p) => {
          const [Is, n] = [
            [1e-12, 1],
            [1e-7, 1],
            [1e-17, 2],
          ][p.ty];
          return Is * (Math.exp(Math.min(V, 3) / (n * 0.02585)) - 1) * 1000;
        },
        m: (p) => p.V,
        r: (p) => {
          const [Is, n] = [
              [1e-12, 1],
              [1e-7, 1],
              [1e-17, 2],
            ][p.ty],
            I = Is * (Math.exp(Math.min(p.V, 3) / (n * 0.02585)) - 1) * 1000;
          return [
            ["Current", I > 1000 ? "over 1 A (burns out)" : sg(I, 3) + " mA"],
            ["Bias", p.V > 0 ? "forward" : "reverse"],
            ["Turn-on voltage", ["≈ 0.6 V", "≈ 0.3 V", "≈ 1.8 V"][p.ty]],
            ["Conducting?", I > 1 ? "yes" : "no"],
          ];
        },
      },
      transistors: {
        e: "plot",
        q: "A small base current controls a large collector current. When does the transistor act as a switch that is fully on?",
        c: [
          ["b", "Current gain β", 20, 300, 5, 100, ""],
          ["Rc", "Collector resistor", 100, 5000, 50, 1000, "Ω"],
          ["Ib", "Base current", 0, 200, 1, 40, "μA"],
        ],
        x: ["Base current (μA)", 0, 200],
        y: ["Collector current (mA)", 0, null],
        f: (I, p) => Math.min((p.b * I) / 1000, (8.8 / p.Rc) * 1000),
        m: (p) => p.Ib,
        r: (p) => {
          const lin = (p.b * p.Ib) / 1000,
            sat = (8.8 / p.Rc) * 1000,
            Ic = Math.min(lin, sat);
          return [
            ["Collector current", ff(Ic, 2) + " mA"],
            [
              "Region",
              p.Ib === 0
                ? "cut-off (off)"
                : lin >= sat
                  ? "saturated (fully on)"
                  : "active (amplifying)",
            ],
            ["Gain β", String(p.b)],
            ["Supply", "9 V"],
          ];
        },
      },
      "logic gates": M(
        "logic",
        "gate",
        "Build the truth table for each gate. Which single gate can be combined to make all the others?",
      ),
      sensors: {
        e: "plot",
        q: "A sensor in a potential divider turns light or temperature into a voltage. How does the fixed resistor change the response?",
        c: [
          [
            "ty",
            "Sensor",
            "sel",
            [
              "LDR (light-dependent resistor)",
              "Thermistor (temperature sensor)",
            ],
            0,
          ],
          ["L", "Light (lux ÷ 10) or temperature (°C)", 1, 100, 1, 40, ""],
          ["Rf", "Fixed resistor", 1, 100, 1, 10, "kΩ"],
        ],
        x: ["Light level or temperature", 1, 100],
        y: ["Output voltage (V)", 0, 5],
        f: (L, p) => {
          const Rs = p.ty ? 30 * Math.exp(-0.04 * (L - 25)) : 200 / L ** 0.9;
          return (5 * p.Rf) / (Rs + p.Rf);
        },
        m: (p) => p.L,
        r: (p) => {
          const Rs = p.ty
            ? 30 * Math.exp(-0.04 * (p.L - 25))
            : 200 / p.L ** 0.9;
          return [
            ["Sensor resistance", ff(Rs, 1) + " kΩ"],
            ["Output voltage", ff((5 * p.Rf) / (Rs + p.Rf), 2) + " V"],
            ["Output rises when", p.ty ? "it gets warmer" : "it gets brighter"],
            [
              "Used in",
              p.ty
                ? "thermostats, fire alarms"
                : "street lights, camera meters",
            ],
          ];
        },
      },
    },
    "further-fields": {
      "condensed matter (solid-state) physics": S(
        "Sort the solids by how well they conduct electricity.",
        ["Conductor", "Semiconductor", "Insulator"],
        ["copper", "aluminium", "silver", "graphite"],
        ["silicon", "germanium", "gallium arsenide"],
        ["diamond", "glass", "rubber"],
      ),
      "plasma physics": {
        e: "plot",
        q: "Heat hydrogen gas until its atoms lose their electrons. At what temperature does it become a plasma?",
        c: [
          [
            "n",
            "Gas density (power of ten, particles per m³)",
            16,
            26,
            0.5,
            20,
            "",
          ],
          ["T", "Temperature", 3000, 30000, 100, 12000, "K"],
        ],
        x: ["Temperature (K)", 3000, 30000],
        y: ["Fraction ionised", 0, 1.05],
        f: (T, p) => {
          const S2 = (2.4e21 * T ** 1.5 * Math.exp(-157800 / T)) / 10 ** p.n;
          return (-S2 + Math.sqrt(S2 * S2 + 4 * S2)) / 2;
        },
        m: (p) => p.T,
        r: (p) => {
          const S2 =
              (2.4e21 * p.T ** 1.5 * Math.exp(-157800 / p.T)) / 10 ** p.n,
            x = (-S2 + Math.sqrt(S2 * S2 + 4 * S2)) / 2;
          return [
            ["Fraction ionised", ff(x * 100, 1) + "%"],
            [
              "State",
              x < 0.05 ? "neutral gas" : x < 0.95 ? "partly ionised" : "plasma",
            ],
            ["Denser gas", "needs a higher temperature"],
            ["Model", "Saha equation for hydrogen"],
          ];
        },
      },
      biophysics: {
        e: "plot",
        q: "Molecules spread through cells by diffusion. Why are most cells smaller than a tenth of a millimetre?",
        c: [
          [
            "mol",
            "Molecule",
            "sel",
            ["Oxygen in water", "Glucose in water", "A protein in water"],
            0,
          ],
          ["x", "Distance", 1, 200, 1, 20, "μm"],
        ],
        x: ["Distance (μm)", 0, 200],
        y: ["Time to diffuse (s)", 0, null],
        f: (x, p) => (x * 1e-6) ** 2 / (2 * [2e-9, 6.7e-10, 1e-10][p.mol]),
        m: (p) => p.x,
        r: (p) => {
          const D = [2e-9, 6.7e-10, 1e-10][p.mol];
          return [
            [
              "Time to cover the distance",
              sg((p.x * 1e-6) ** 2 / (2 * D), 3) + " s",
            ],
            ["Across 1 mm", sg(1e-6 / (2 * D) / 60, 3) + " minutes"],
            ["Across 1 cm", sg(1e-4 / (2 * D) / 3600, 3) + " hours"],
            ["Rule", "time ∝ distance²"],
          ];
        },
      },
      geophysics: {
        e: "plot",
        q: "P-waves outrun S-waves. How do seismologists use the gap between them to find an earthquake?",
        c: [["d", "Distance to the earthquake", 0, 2000, 10, 500, "km"]],
        x: ["Distance (km)", 0, 2000],
        y: ["Travel time (s)", 0, null],
        f: (d) => [d / 6, d / 3.5],
        L: ["P-wave (6 km/s)", "S-wave (3.5 km/s)"],
        m: (p) => p.d,
        r: (p) => [
          ["P-wave arrives", ff(p.d / 6, 0) + " s"],
          ["S-wave arrives", ff(p.d / 3.5, 0) + " s"],
          ["S − P gap", ff(p.d / 3.5 - p.d / 6, 0) + " s"],
          ["Distance ≈ gap × 8.4", "three stations pinpoint the source"],
        ],
      },
      "medical physics": {
        e: "plot",
        q: "X-rays pass through soft tissue but are stopped more by bone. Which energy gives the sharpest contrast?",
        c: [
          ["x", "Thickness", 0, 20, 0.1, 5, "cm"],
          ["E", "X-ray energy", "sel", ["Low (30 keV)", "High (100 keV)"], 0],
        ],
        x: ["Thickness (cm)", 0, 20],
        y: ["X-rays passing through (%)", 0, 100],
        f: (x, p) => {
          const [ms, mb] = [
            [0.38, 1.5],
            [0.17, 0.35],
          ][p.E];
          return [100 * Math.exp(-ms * x), 100 * Math.exp(-mb * x)];
        },
        L: ["Soft tissue", "Bone"],
        m: (p) => p.x,
        r: (p) => {
          const [ms, mb] = [
              [0.38, 1.5],
              [0.17, 0.35],
            ][p.E],
            a = 100 * Math.exp(-ms * p.x),
            b = 100 * Math.exp(-mb * p.x);
          return [
            ["Through soft tissue", ff(a, 1) + "%"],
            ["Through bone", ff(b, 2) + "%"],
            ["Contrast (tissue ÷ bone)", sg(a / b, 3) + "×"],
            ["Law", "I = I₀ e^(−μx)"],
          ];
        },
      },
    },
  });
})();

/* OpenBench lab configurations: Chemistry */
(function () {
  const M = (e, m, q, p) => ({ e, m, q, p }),
    S = (q, cats, ...g) => ({
      e: "sort",
      q,
      cats,
      items: g.flatMap((a, i) => a.map((t) => [t, i])),
    }),
    ff = OB.H.f,
    sg = OB.H.sig;
  const sm = (t) => t * t * (3 - 2 * t);
  const drug = {
    e: "ode",
    q: "Take a dose every few hours. How do the dose interval and the drug’s half-life keep blood levels between “too low” and “toxic”?",
    c: [
      ["dose", "Dose", 100, 1000, 50, 500, "mg"],
      ["tau", "Time between doses", 2, 24, 1, 8, "h"],
      ["th", "Half-life", 1, 24, 0.5, 6, "h"],
    ],
    v: [["Drug in blood (mg)", 0]],
    d: (y, p, t) => [
      (t % p.tau < 0.5 ? p.dose / 0.5 : 0) - (Math.LN2 / p.th) * y[0],
    ],
    T: 72,
    tu: "h",
    y: ["Drug in blood (mg)", 0, null],
    hl: (p) => [
      [p.dose * 0.8, "minimum effective"],
      [p.dose * 2.4, "toxic above"],
    ],
    r: (y, p, t) => [
      ["Drug in blood", ff(y[0], 0) + " mg"],
      ["Long-run average", ff((p.dose * p.th) / (Math.LN2 * p.tau), 0) + " mg"],
      ["Doses so far", String(Math.floor(t / p.tau) + 1)],
      ["Time", ff(t, 1) + " h"],
    ],
  };
  OB.share = OB.share || {};
  OB.share.drug = drug;
  const IR = [
    [
      [3350, 70, 250],
      [2950, 50, 60],
      [1050, 60, 50],
    ],
    [
      [3000, 55, 450],
      [1710, 80, 40],
      [1250, 40, 50],
    ],
    [
      [1715, 85, 35],
      [2950, 30, 60],
      [1220, 40, 50],
    ],
    [
      [1740, 85, 35],
      [1240, 70, 50],
      [2980, 30, 60],
    ],
    [
      [2950, 75, 60],
      [1460, 30, 40],
      [1380, 25, 30],
    ],
  ];
  const HYD = [
      [-162, -112, -88, -52],
      [-33, -88, -62, -17],
      [100, -60, -41, -2],
      [20, -85, -67, -35],
    ],
    HN = [
      ["CH₄", "SiH₄", "GeH₄", "SnH₄"],
      ["NH₃", "PH₃", "AsH₃", "SbH₃"],
      ["H₂O", "H₂S", "H₂Se", "H₂Te"],
      ["HF", "HCl", "HBr", "HI"],
    ];
  OB.add("chemistry", {
    foundations: {
      "matter and its states": M(
        "part",
        "states",
        "Heat ice to steam. How does particle motion change at each state, and what stays the same?",
      ),
      elements: S(
        "Sort the elements into metals and non-metals.",
        ["Metal", "Non-metal"],
        ["iron", "copper", "sodium", "magnesium", "gold"],
        ["sulfur", "oxygen", "carbon", "chlorine", "neon"],
      ),
      "compounds and mixtures": S(
        "Is each substance an element, a compound or a mixture?",
        ["Element", "Compound", "Mixture"],
        ["oxygen gas", "gold", "neon"],
        ["water", "carbon dioxide", "sodium chloride", "sugar"],
        ["air", "sea water", "brass", "salad dressing"],
      ),
      "separation techniques": S(
        "Which technique separates each mixture?",
        ["Filtration", "Crystallisation", "Distillation", "Chromatography"],
        ["sand from water", "chalk from water"],
        ["salt from salt water", "copper sulfate from its solution"],
        ["pure water from sea water", "ethanol from water"],
        ["dyes in ink", "food colourings"],
      ),
      "lab safety": S(
        "Safe or unsafe lab practice?",
        ["Safe practice", "Unsafe practice"],
        [
          "wear eye protection when heating",
          "tie back long hair",
          "point test tubes away from people",
          "use a fume cupboard for toxic gases",
          "add acid to water, not water to acid",
        ],
        [
          "eat lunch at the bench",
          "sniff chemicals directly",
          "pour solvents down the sink",
          "leave a lit Bunsen unattended",
          "return unused chemicals to the stock bottle",
        ],
      ),
    },
    "atomic-structure": {
      protons: M(
        "atom",
        "bohr",
        "Add and remove protons. Why does the number of protons alone decide which element you have?",
      ),
      "neutrons and electrons": M(
        "atom",
        "bohr",
        "Change the neutrons, then the electrons. Which changes the mass number, and which makes an ion?",
        { E: 4 },
      ),
      isotopes: M(
        "atom",
        "bohr",
        "Add neutrons to carbon. Is it still carbon? What changes and what stays the same?",
        { Z: 6, N: 8, E: 6 },
      ),
      "electron configuration": M(
        "atom",
        "orbital",
        "Fill the orbitals in order of energy. Why does 4s fill before 3d?",
      ),
      orbitals: M(
        "atom",
        "orbital",
        "Look at iron. Why are some 3d orbitals half-filled before any are paired?",
        { Z: 26 },
      ),
      "the periodic table and periodic trends": M(
        "atom",
        "trend",
        "Compare atomic radius and ionisation energy across period 3. Why do they move in opposite directions?",
      ),
    },
    "chemical-bonding": {
      ionic: {
        e: "plot",
        q: "Bring a positive and negative ion together. Why is there a best distance, the bond length?",
        c: [
          [
            "q",
            "Ion charges",
            "sel",
            ["+1 and −1 (NaCl)", "+2 and −2 (MgO)"],
            0,
          ],
          ["r", "Separation", 0.15, 1, 0.005, 0.4, "nm"],
        ],
        x: ["Separation (nm)", 0.15, 1],
        y: ["Energy (eV)", -25, 10],
        f: (r, p) => {
          const z = p.q ? 2 : 1,
            r0 = p.q ? 0.21 : 0.28,
            B = (1.44 * z * z * r0 ** 8) / 9;
          return (-1.44 * z * z) / r + B / r ** 9;
        },
        m: (p) => p.r,
        hl: () => [[0, ""]],
        r: (p) => {
          const z = p.q ? 2 : 1,
            r0 = p.q ? 0.21 : 0.28,
            B = (1.44 * z * z * r0 ** 8) / 9,
            E = (-1.44 * z * z) / p.r + B / p.r ** 9;
          return [
            ["Energy", ff(E, 2) + " eV"],
            ["Bond length", r0 + " nm"],
            ["Bond energy", ff((((1.44 * z * z) / r0) * 8) / 9, 1) + " eV"],
            [
              "Force",
              p.r > r0 + 0.005
                ? "attraction pulls them together"
                : p.r < r0 - 0.005
                  ? "repulsion pushes them apart"
                  : "balanced",
            ],
          ];
        },
      },
      "covalent and metallic bonds": S(
        "Which type of bonding holds each substance together?",
        ["Ionic", "Covalent", "Metallic"],
        ["NaCl", "MgO", "KBr"],
        ["H₂O", "CH₄", "CO₂", "Cl₂"],
        ["copper", "iron", "aluminium"],
      ),
      "intermolecular forces": {
        e: "plot",
        q: "Boiling points rise down each group, but water, ammonia and HF break the pattern. Why?",
        c: [
          [
            "g",
            "Group",
            "sel",
            [
              "Group 14 (CH₄ …)",
              "Group 15 (NH₃ …)",
              "Group 16 (H₂O …)",
              "Group 17 (HF …)",
            ],
            2,
          ],
        ],
        x: ["Period", 1.6, 5.4],
        y: ["Boiling point (°C)", -200, 120],
        xt: (p) => HN[p.g].map((n, i) => [i + 2, n]),
        tr: false,
        f: (x, p) => {
          const d = HYD[p.g],
            i = Math.min(2, Math.max(0, Math.floor(x - 2))),
            t = x - 2 - i;
          return d[i] + (d[i + 1] - d[i]) * t;
        },
        pts: (p) =>
          HYD.flatMap((d, g) =>
            d.map((v, i) => [
              i + 2,
              v,
              g === p.g ? "cor" : "line",
              g === p.g ? 7 : 4,
            ]),
          ),
        r: (p) => [
          ["Period 2 hydride", HN[p.g][0] + ": " + HYD[p.g][0] + " °C"],
          ["Hydrogen bonding?", p.g === 0 ? "no" : "yes, in " + HN[p.g][0]],
          ["Down the group", "larger molecules, stronger London forces"],
          ["Lowest boiling", HN[p.g][HYD[p.g].indexOf(Math.min(...HYD[p.g]))]],
        ],
      },
      "molecular shapes (vsepr)": M(
        "atom",
        "vsepr",
        "Add lone pairs to a tetrahedral molecule. Why does the bond angle shrink from 109.5°?",
      ),
      hybridisation: S(
        "Which hybridisation does the central atom use?",
        ["sp", "sp²", "sp³"],
        ["BeCl₂", "CO₂ (carbon)", "ethyne carbon"],
        ["BF₃", "ethene carbon", "graphite carbon"],
        ["CH₄", "NH₃", "H₂O", "diamond carbon"],
      ),
    },
    stoichiometry: {
      "the mole": {
        e: "plot",
        q: "How many particles are in a handful of a substance? Convert mass to moles.",
        c: [
          [
            "s",
            "Substance",
            "sel",
            [
              "Water, H₂O (18 g/mol)",
              "Sodium chloride, NaCl (58.5)",
              "Carbon dioxide, CO₂ (44)",
              "Glucose, C₆H₁₂O₆ (180)",
            ],
            0,
          ],
          ["m", "Mass", 1, 500, 1, 36, "g"],
        ],
        x: ["Mass (g)", 0, 500],
        y: ["Amount (mol)", 0, null],
        f: (m, p) => m / [18, 58.5, 44, 180][p.s],
        m: (p) => p.m,
        r: (p) => {
          const n = p.m / [18, 58.5, 44, 180][p.s];
          return [
            ["Amount", ff(n, 3) + " mol"],
            ["Particles", sg(n * 6.022e23, 4)],
            ["Molar mass", [18, 58.5, 44, 180][p.s] + " g/mol"],
            ["Formula", "n = m ÷ M"],
          ];
        },
      },
      "molar mass": M(
        "atom",
        "molar",
        "Build a molecule from atoms. Can you make glucose, ethanol or urea and find its molar mass?",
      ),
      "chemical equations": M(
        "atom",
        "bal",
        "Balance each equation by changing only the coefficients. Why can’t you change the formulae?",
      ),
      "limiting reagents": M(
        "atom",
        "limit",
        "Mix hydrogen and oxygen. Which runs out first, and how much water forms?",
      ),
      "percentage yield": {
        e: "plot",
        q: "Heat calcium carbonate to make calcium oxide. Why is the yield nearly always below 100%?",
        c: [
          ["m", "Mass of CaCO₃ heated", 1, 100, 1, 50, "g"],
          ["a", "Mass of CaO collected", 0, 60, 0.5, 22, "g"],
        ],
        x: ["", 0.3, 2.7],
        y: ["Mass of CaO (g)", 0, 60],
        xt: () => [
          [1, "Theoretical"],
          [2, "Actual"],
        ],
        bar: 1,
        gap: 0.5,
        tr: false,
        pts: (p) => [
          [1, (p.m * 56.08) / 100.09, "acc"],
          [2, p.a, "cor"],
        ],
        r: (p) => {
          const th = (p.m * 56.08) / 100.09,
            y = (p.a / th) * 100;
          return [
            ["Theoretical yield", ff(th, 1) + " g"],
            ["Percentage yield", ff(y, 1) + "%"],
            ["Equation", "CaCO₃ → CaO + CO₂"],
            [
              "Check",
              y > 100
                ? "over 100%: product wet or impure"
                : "losses: incomplete reaction, spills",
            ],
          ];
        },
      },
      concentration: {
        e: "plot",
        q: "Dissolve the same amount of solute in more water. How does the concentration change?",
        c: [
          ["n", "Amount of solute", 0.01, 1, 0.01, 0.25, "mol"],
          ["V", "Volume of solution", 50, 2000, 10, 500, "cm³"],
        ],
        x: ["Volume (cm³)", 50, 2000],
        y: ["Concentration (mol/dm³)", 0, null],
        f: (V, p) => p.n / (V / 1000),
        m: (p) => p.V,
        r: (p) => {
          const c = p.n / (p.V / 1000);
          return [
            ["Concentration", ff(c, 3) + " mol/dm³"],
            ["As NaCl in g/dm³", ff(c * 58.5, 1)],
            ["Formula", "c = n ÷ V"],
            ["Dilute by half", "double the volume"],
          ];
        },
      },
    },
    "physical-chemistry": {
      "thermochemistry (enthalpy, hess's law)": {
        e: "plot",
        q: "Compare exothermic and endothermic reactions. What does a catalyst change, and what does it leave alone?",
        c: [
          ["dH", "Enthalpy change ΔH", -200, 200, 5, -100, "kJ/mol"],
          ["Ea", "Activation energy", 10, 200, 5, 80, "kJ/mol"],
          ["cat", "Catalyst", "sel", ["No", "Yes"], 0],
        ],
        x: ["Reaction progress", 0, 1],
        y: ["Energy (kJ/mol)", -250, 300],
        tr: false,
        f: (x, p) => {
          const g = (Ea) => {
            const E2 = Math.max(Ea, p.dH + 10);
            return p.dH * sm(x) + (E2 - 0.5 * p.dH) * 4 * x * (1 - x);
          };
          return p.cat ? [g(p.Ea), g(p.Ea * 0.55)] : [g(p.Ea)];
        },
        dash: [0, 1],
        L: ["Uncatalysed", "With catalyst"],
        hl: (p) => [
          [0, "reactants"],
          [p.dH, "products"],
        ],
        r: (p) => {
          const E2 = Math.max(p.Ea, p.dH + 10);
          return [
            [
              "Type",
              p.dH < 0
                ? "exothermic (releases heat)"
                : p.dH > 0
                  ? "endothermic (absorbs heat)"
                  : "thermoneutral",
            ],
            ["ΔH", p.dH + " kJ/mol"],
            [
              "Activation energy",
              ff(E2, 0) +
                (p.cat ? " → " + ff(Math.max(p.Ea * 0.55, p.dH + 10), 0) : "") +
                " kJ/mol",
            ],
            ["ΔH with a catalyst", "unchanged"],
          ];
        },
      },
      "entropy and gibbs free energy": {
        e: "plot",
        q: "A reaction is spontaneous when ΔG is negative. At what temperature does this one switch?",
        c: [
          ["dH", "ΔH", -200, 200, 5, 50, "kJ/mol"],
          ["dS", "ΔS", -300, 300, 5, 150, "J/mol K"],
          ["T", "Temperature", 0, 1500, 10, 300, "K"],
        ],
        x: ["Temperature (K)", 0, 1500],
        y: ["ΔG (kJ/mol)", -300, 300],
        f: (T, p) => p.dH - (T * p.dS) / 1000,
        m: (p) => p.T,
        hl: () => [[0, "spontaneous below this line"]],
        r: (p) => {
          const G = p.dH - (p.T * p.dS) / 1000,
            Tc = p.dS ? (p.dH * 1000) / p.dS : NaN;
          return [
            ["ΔG = ΔH − TΔS", ff(G, 1) + " kJ/mol"],
            ["Spontaneous?", G < 0 ? "yes" : "no"],
            ["Switches at", Tc > 0 ? ff(Tc, 0) + " K" : "never"],
            ["Favoured by", p.dS > 0 ? "high temperature" : "low temperature"],
          ];
        },
      },
      "reaction rates (kinetics)": M(
        "part",
        "react",
        "Raise the temperature or add a catalyst. Why do more collisions succeed?",
      ),
      "chemical equilibrium": M(
        "part",
        "equil",
        "Start with only A. Why does the ratio of B to A settle down even though particles keep changing?",
      ),
      "le chatelier's principle": M(
        "part",
        "lechat",
        "The forward reaction is exothermic. Heat the mixture: which way does the equilibrium shift?",
      ),
    },
    "acids-bases-and-salts": {
      buffers: {
        e: "plot",
        q: "Add strong acid to a buffer and to pure water. Why does the buffer’s pH barely move?",
        c: [
          [
            "pKa",
            "Buffer",
            "sel",
            [
              "Ethanoic acid / ethanoate (pKa 4.76)",
              "Ammonium / ammonia (pKa 9.25)",
            ],
            0,
          ],
          ["v", "0.1 M HCl added", 0, 40, 0.5, 10, "cm³"],
        ],
        x: ["0.1 M HCl added (cm³)", 0, 40],
        y: ["pH", 0, 14],
        f: (v, p) => {
          const k = p.pKa ? 9.25 : 4.76,
            a = 0.1 * v;
          return [
            k + Math.log10((5 - a) / (5 + a)),
            v ? -Math.log10(a / 1000 / ((50 + v) / 1000)) : 7,
          ];
        },
        L: ["Buffer", "Pure water"],
        m: (p) => p.v,
        r: (p) => {
          const k = p.pKa ? 9.25 : 4.76,
            a = 0.1 * p.v,
            b = k + Math.log10((5 - a) / (5 + a)),
            w = p.v ? -Math.log10(a / 1000 / ((50 + p.v) / 1000)) : 7;
          return [
            ["Buffer pH", ff(b, 2)],
            ["Water pH", ff(w, 2)],
            ["Buffer change", ff(b - k, 2)],
            ["Henderson-Hasselbalch", "pH = pKa + log([A⁻]/[HA])"],
          ];
        },
      },
    },
    "redox-and-electrochemistry": {
      "oxidation numbers": S(
        "Is each change an oxidation or a reduction?",
        ["Oxidation", "Reduction"],
        [
          "loss of electrons",
          "Zn → Zn²⁺ + 2e⁻",
          "oxidation number increases",
          "Fe²⁺ → Fe³⁺",
          "gain of oxygen",
        ],
        [
          "gain of electrons",
          "Cu²⁺ + 2e⁻ → Cu",
          "oxidation number decreases",
          "Cl₂ → 2Cl⁻",
          "loss of oxygen",
        ],
      ),
      "galvanic cells": M(
        "circ",
        "cell",
        "Pair different metals. Which pair gives the biggest voltage, and which way do electrons flow?",
      ),
      electrolysis: M(
        "circ",
        "elec",
        "Double the current or the time. What happens to the mass of copper deposited?",
      ),
      batteries: {
        e: "plot",
        q: "Compare how battery chemistries hold their voltage. Why do lithium-ion cells drop off suddenly at the end?",
        c: [
          [
            "ty",
            "Battery",
            "sel",
            [
              "Alkaline AA (1.5 V, 2.5 Ah)",
              "Lithium-ion (3.7 V, 3 Ah)",
              "Lead-acid cell (2 V, 50 Ah)",
            ],
            0,
          ],
          ["I", "Current drawn", 0.1, 5, 0.1, 0.5, "A"],
        ],
        x: (p) => ["Time (hours)", 0, ([2.5, 3, 50][p.ty] / p.I) * 1.1],
        y: ["Voltage (V)", 0, 4.5],
        f: (t, p) => {
          const T = [2.5, 3, 50][p.ty] / p.I,
            q = t / T;
          if (q > 1) return NaN;
          return [
            1.55 - 0.45 * q - 0.3 * q ** 4,
            4.15 - 0.45 * q - (q > 0.9 ? (q - 0.9) * 6 : 0),
            2.12 - 0.25 * q - (q > 0.9 ? (q - 0.9) * 3 : 0),
          ][p.ty];
        },
        r: (p) => {
          const C = [2.5, 3, 50][p.ty],
            V = [1.5, 3.7, 2][p.ty];
          return [
            ["Run time", ff(C / p.I, 1) + " h"],
            ["Stored energy", ff(C * V, 1) + " Wh"],
            ["Nominal voltage", V + " V"],
            ["Higher current", "shorter run time"],
          ];
        },
      },
      corrosion: {
        e: "ode",
        q: "Iron nails are left in four conditions. Which two things are needed for rusting, and what speeds it up?",
        c: [
          [
            "cond",
            "Conditions",
            "sel",
            [
              "Dry air only",
              "Boiled water, no air",
              "Air and water",
              "Salt water and air",
            ],
            2,
          ],
        ],
        v: [["Iron rusted (%)", 0]],
        d: (y, p) => [(([0, 0.05, 1.2, 3.5][p.cond] * (100 - y[0])) / 100) * 3],
        T: 30,
        tu: "days",
        y: ["Rusted (%)", 0, 100],
        r: (y, p, t) => [
          ["Rusted", ff(y[0], 1) + "%"],
          [
            "Conditions",
            [
              "no water",
              "no oxygen",
              "oxygen and water",
              "oxygen, water and salt",
            ][p.cond],
          ],
          ["Rusting needs", "oxygen and water"],
          ["Day", ff(t, 0)],
        ],
      },
    },
    "inorganic-chemistry": {
      "groups of the periodic table": S(
        "Which group does each element or property belong to?",
        [
          "Group 1 (alkali metals)",
          "Group 7 (halogens)",
          "Group 0 (noble gases)",
        ],
        ["lithium", "sodium", "potassium", "react vigorously with water"],
        ["chlorine", "bromine", "iodine", "diatomic molecules"],
        ["helium", "neon", "argon", "very unreactive"],
      ),
      "transition metals": S(
        "Typical of transition metals, or of group 1 metals?",
        ["Transition metals", "Group 1 metals"],
        [
          "coloured compounds",
          "act as catalysts",
          "high melting points",
          "ions with different charges",
          "hard and strong",
        ],
        [
          "soft enough to cut with a knife",
          "float on water",
          "react violently with water",
          "form only +1 ions",
        ],
      ),
      "coordination compounds": S(
        "What shape does each complex ion take?",
        [
          "Linear (2 ligands)",
          "Tetrahedral or square planar (4)",
          "Octahedral (6)",
        ],
        ["[Ag(NH₃)₂]⁺", "[CuCl₂]⁻"],
        ["[CuCl₄]²⁻", "[Ni(CN)₄]²⁻", "cisplatin"],
        ["[Cu(H₂O)₆]²⁺", "[Fe(CN)₆]³⁻", "[Co(NH₃)₆]³⁺"],
      ),
      "extraction of metals": S(
        "How is each metal extracted from its ore? (Think about the reactivity series.)",
        ["Electrolysis", "Heating with carbon", "Found uncombined"],
        ["potassium", "sodium", "aluminium", "magnesium"],
        ["zinc", "iron", "lead", "tin"],
        ["gold", "platinum"],
      ),
    },
    "organic-chemistry": {
      "hydrocarbons (alkanes, alkenes, alkynes)": S(
        "Sort the hydrocarbons and formulae.",
        ["Alkane", "Alkene", "Alkyne"],
        ["methane", "ethane", "propane", "CₙH₂ₙ₊₂"],
        ["ethene", "propene", "but-1-ene", "CₙH₂ₙ"],
        ["ethyne", "propyne", "CₙH₂ₙ₋₂"],
      ),
      "functional groups (alcohols, aldehydes, ketones, carboxylic acids, esters, amines)":
        S(
          "Which functional group does each molecule contain?",
          [
            "Alcohol (-OH)",
            "Carbonyl (C=O)",
            "Carboxylic acid",
            "Amine (-NH₂)",
          ],
          ["ethanol", "methanol", "propan-2-ol"],
          ["ethanal", "propanone", "methanal"],
          ["ethanoic acid", "methanoic acid"],
          ["methylamine", "ethylamine"],
        ),
      isomerism: S(
        "Which kind of isomerism links each pair?",
        ["Structural isomerism", "Stereoisomerism"],
        [
          "butane and methylpropane",
          "propan-1-ol and propan-2-ol",
          "ethanol and methoxymethane",
          "chain isomers",
          "position isomers",
        ],
        [
          "cis and trans but-2-ene",
          "E/Z isomers",
          "the two forms of lactic acid",
          "mirror-image molecules",
        ],
      ),
      "reaction mechanisms": S(
        "Which mechanism does each describe?",
        [
          "Free-radical substitution",
          "Electrophilic addition",
          "Nucleophilic substitution",
        ],
        [
          "methane + chlorine in UV",
          "initiation, propagation, termination",
          "Cl• radicals",
        ],
        ["ethene + bromine", "ethene + HBr", "carbocation intermediate"],
        ["bromoethane + OH⁻ → ethanol", "halogenoalkane + CN⁻"],
      ),
      polymers: S(
        "Addition or condensation polymer?",
        ["Addition polymer", "Condensation polymer"],
        [
          "poly(ethene)",
          "PVC",
          "polystyrene",
          "PTFE",
          "monomer has a C=C bond",
        ],
        [
          "nylon",
          "polyester (PET)",
          "proteins",
          "starch",
          "small molecule (water) released",
        ],
      ),
      "aromatic compounds": S(
        "Is each molecule aromatic (contains a benzene-type ring)?",
        ["Aromatic", "Not aromatic"],
        ["benzene", "methylbenzene", "phenol", "naphthalene", "aspirin"],
        ["cyclohexane", "hexane", "ethene", "cyclohexene"],
      ),
    },
    "analytical-chemistry": {
      "qualitative analysis": S(
        "Which kind of test identifies each ion or gas?",
        ["Flame test", "Gas test", "Precipitate test"],
        [
          "lithium: crimson flame",
          "sodium: yellow flame",
          "potassium: lilac flame",
        ],
        [
          "hydrogen: squeaky pop",
          "oxygen: relights a glowing splint",
          "CO₂: turns limewater milky",
        ],
        [
          "chloride: white with silver nitrate",
          "sulfate: white with barium chloride",
          "copper(II): blue with NaOH",
        ],
      ),
      chromatography: M(
        "part",
        "chrom",
        "Run the sample. How many dyes does it contain, and does the Rf value depend on the solvent?",
      ),
      "spectroscopy (ir, nmr, uv-vis, mass spec)": {
        e: "plot",
        q: "Each bond absorbs infrared at its own wavenumber. Which peaks identify an alcohol, an acid and a ketone?",
        c: [
          [
            "mol",
            "Molecule",
            "sel",
            [
              "Ethanol",
              "Ethanoic acid",
              "Propanone",
              "Ethyl ethanoate",
              "Hexane",
            ],
            0,
          ],
        ],
        x: ["Wavenumber (cm⁻¹)", 500, 4000],
        y: ["Transmittance (%)", 0, 105],
        tr: false,
        f: (v, p) =>
          100 -
          IR[p.mol].reduce(
            (a, [c, d, w]) => a + d * Math.exp(-(((v - c) / w) ** 2)),
            0,
          ),
        vl: () => [
          [1700, "C=O"],
          [3300, "O-H"],
        ],
        r: (p) => [
          [
            "Molecule",
            [
              "Ethanol",
              "Ethanoic acid",
              "Propanone",
              "Ethyl ethanoate",
              "Hexane",
            ][p.mol],
          ],
          [
            "Key peak",
            [
              "broad O-H near 3350",
              "very broad O-H near 3000 + C=O 1710",
              "sharp C=O near 1715",
              "C=O near 1740 + C-O 1240",
              "only C-H near 2950",
            ][p.mol],
          ],
          [
            "Functional group",
            ["alcohol", "carboxylic acid", "ketone", "ester", "alkane"][p.mol],
          ],
          ["Fingerprint region", "below 1500 cm⁻¹"],
        ],
      },
    },
    biochemistry: {
      proteins: S(
        "Which level of protein structure does each describe?",
        ["Primary", "Secondary", "Tertiary", "Quaternary"],
        ["sequence of amino acids", "peptide bonds"],
        ["α-helix", "β-pleated sheet"],
        ["3D folding of one chain", "disulfide bridges"],
        ["several polypeptide chains", "haemoglobin’s four subunits"],
      ),
      carbohydrates: S(
        "Sort the carbohydrates by size.",
        ["Monosaccharide", "Disaccharide", "Polysaccharide"],
        ["glucose", "fructose", "galactose"],
        ["sucrose", "lactose", "maltose"],
        ["starch", "glycogen", "cellulose"],
      ),
      lipids: S(
        "Saturated or unsaturated?",
        ["Saturated fat", "Unsaturated fat"],
        ["butter", "lard", "no C=C double bonds", "solid at room temperature"],
        [
          "olive oil",
          "sunflower oil",
          "fish oil",
          "has C=C double bonds",
          "liquid at room temperature",
        ],
      ),
      "nucleic acids": S(
        "Is each feature found in DNA, RNA or both?",
        ["DNA only", "RNA only", "Both"],
        ["deoxyribose", "thymine", "double helix"],
        ["ribose", "uracil", "usually single-stranded"],
        ["adenine", "guanine", "cytosine", "phosphate groups"],
      ),
      enzymes: {
        e: "plot",
        q: "Increase the substrate concentration. Why does the rate level off, and how do inhibitors change the curve?",
        c: [
          ["Vm", "Vmax", 10, 100, 1, 60, "μmol/min"],
          ["Km", "Km", 0.5, 20, 0.5, 4, "mM"],
          [
            "inh",
            "Inhibitor",
            "sel",
            ["None", "Competitive", "Non-competitive"],
            0,
          ],
          ["S", "Substrate concentration", 0, 50, 0.5, 10, "mM"],
        ],
        x: ["Substrate concentration (mM)", 0, 50],
        y: ["Rate (μmol/min)", 0, 110],
        f: (S2, p) => {
          const K2 = p.inh === 1 ? p.Km * 3 : p.Km,
            V2 = p.inh === 2 ? p.Vm / 2 : p.Vm;
          return [(V2 * S2) / (K2 + S2), (p.Vm * S2) / (p.Km + S2)];
        },
        L: ["With inhibitor", "No inhibitor"],
        dash: [0, 1],
        m: (p) => p.S,
        r: (p) => {
          const K2 = p.inh === 1 ? p.Km * 3 : p.Km,
            V2 = p.inh === 2 ? p.Vm / 2 : p.Vm;
          return [
            ["Rate", ff((V2 * p.S) / (K2 + p.S), 1) + " μmol/min"],
            ["Half of Vmax at", ff(K2, 1) + " mM"],
            [
              "Inhibitor effect",
              [
                "none",
                "raises Km (beaten by more substrate)",
                "lowers Vmax (can’t be beaten)",
              ][p.inh],
            ],
            ["Michaelis-Menten", "v = Vmax[S] / (Km + [S])"],
          ];
        },
      },
    },
    "nuclear-chemistry": {
      "radioactive decay": M(
        "part",
        "decay",
        "Watch the nuclei decay. After three half-lives, what fraction is left?",
      ),
      "nuclear reactions": S(
        "Which kind of decay is each?",
        ["Alpha decay", "Beta-minus decay", "Gamma emission"],
        ["U-238 → Th-234 + He-4", "Ra-226 → Rn-222", "mass number falls by 4"],
        ["C-14 → N-14 + e⁻", "Sr-90 → Y-90", "atomic number rises by 1"],
        ["excited Co-60 → Co-60", "no change in mass or atomic number"],
      ),
      "uses of radioisotopes": S(
        "What is each radioisotope used for?",
        ["Medicine", "Industry", "Dating"],
        [
          "Tc-99m medical imaging",
          "I-131 thyroid treatment",
          "Co-60 radiotherapy",
        ],
        [
          "Am-241 in smoke detectors",
          "beta source gauging paper thickness",
          "tracers finding leaks in pipes",
        ],
        [
          "C-14 dating of remains",
          "U-238 dating of rocks",
          "K-40 dating of volcanic rock",
        ],
      ),
    },
    "applied-chemistry": {
      "environmental chemistry (pollution, the ozone layer, green chemistry)": {
        e: "ode",
        q: "Emissions keep adding CO₂ while oceans and forests absorb some. What happens over 80 years if emissions grow, hold steady or fall?",
        c: [
          ["g", "Emissions change", -4, 3, 0.1, 0, "% per year"],
          ["k", "Ocean and land uptake", 0.005, 0.03, 0.001, 0.015, "per year"],
        ],
        v: [["CO₂ (ppm)", 420]],
        d: (y, p, t) => [2.4 * Math.exp((p.g / 100) * t) - p.k * (y[0] - 280)],
        T: 80,
        tu: "years",
        y: ["CO₂ (ppm)", 250, null],
        r: (y, p, t) => [
          ["CO₂ now", ff(y[0], 0) + " ppm"],
          ["Pre-industrial", "280 ppm"],
          ["Emissions", p.g > 0 ? "growing" : p.g < 0 ? "falling" : "steady"],
          ["Year", String(2026 + Math.round(t))],
        ],
      },
      "industrial processes (haber, contact)": {
        e: "plot",
        q: "Why does the Haber process run at about 450 °C and 200 atm when lower temperatures give more ammonia?",
        c: [
          ["P", "Pressure", 50, 400, 10, 200, "atm"],
          ["T", "Temperature", 300, 600, 5, 450, "°C"],
        ],
        x: ["Temperature (°C)", 300, 600],
        y: ["Percent", 0, 100],
        f: (T, p) => {
          const T50 = 330 + 110 * Math.log10(p.P / 50);
          return [
            100 / (1 + Math.exp((T - T50) / 45)),
            (100 * Math.exp(-8000 / (T + 273))) / Math.exp(-8000 / 873),
          ];
        },
        L: ["Ammonia yield at equilibrium", "Reaction rate (relative)"],
        m: (p) => p.T,
        r: (p) => {
          const T50 = 330 + 110 * Math.log10(p.P / 50),
            y = 100 / (1 + Math.exp((p.T - T50) / 45)),
            r = (100 * Math.exp(-8000 / (p.T + 273))) / Math.exp(-8000 / 873);
          return [
            ["Equilibrium yield", ff(y, 0) + "%"],
            ["Relative rate", ff(r, 0) + "%"],
            ["Compromise", "450 °C, 200 atm, iron catalyst"],
            ["Model", "simplified, for illustration"],
          ];
        },
      },
      "materials science and nanochemistry": {
        e: "plot",
        q: "Shrink a particle to the nanoscale. Why do nanoparticles behave so differently from the bulk material?",
        c: [["d", "Particle size", 1, 100, 1, 10, "nm"]],
        x: ["Particle size (nm)", 1, 100],
        y: ["Surface area ÷ volume (per nm)", 0, 6.2],
        f: (d) => 6 / d,
        m: (p) => p.d,
        r: (p) => [
          ["Surface area ÷ volume", ff(6 / p.d, 3) + " per nm"],
          [
            "Atoms at the surface",
            ff((1 - (1 - 0.5 / p.d) ** 3) * 100, 1) + "%",
          ],
          ["Smaller particles", "more reactive, new optical properties"],
          ["Uses", "catalysts, sunscreens, medicine"],
        ],
      },
      "food and pharmaceutical chemistry": drug,
    },
  });
})();

/* OpenBench lab configurations: Biology */
(function () {
  const M = (e, m, q, p) => ({ e, m, q, p }),
    S = (q, cats, ...g) => ({
      e: "sort",
      q,
      cats,
      items: g.flatMap((a, i) => a.map((t) => [t, i])),
    }),
    ff = OB.H.f,
    sg = OB.H.sig;
  const maxOf = (s, k) => Math.max(...s.h.map((r) => r[k + 1]));
  const sir = (q, c, v0, beta) => ({
    e: "ode",
    q,
    c,
    v: v0,
    d: (y, p) => {
      const g = 0.2,
        b = beta(p) * g;
      return [
        (-b * y[0] * y[1]) / 100,
        (b * y[0] * y[1]) / 100 - g * y[1],
        g * y[1],
      ];
    },
    T: 160,
    tu: "days",
    y: ["% of population", 0, 100],
    r: (y, p, t, s) => [
      ["Infected now", ff(y[1], 1) + "%"],
      ["Peak infected", ff(maxOf(s, 1), 1) + "%"],
      ["Recovered or immune", ff(y[2], 1) + "%"],
      ["Day", ff(t, 0)],
    ],
  });
  const immune = {
    e: "ode",
    q: "Compare a first infection with a second one. Why does the second produce antibodies faster and in greater amounts?",
    c: [
      [
        "ex",
        "Exposure",
        "sel",
        ["First infection", "Second infection (memory cells)"],
        0,
      ],
    ],
    v: [
      ["Pathogens", 10],
      ["Antibodies", 0],
    ],
    d: (y, p) => [
      1.1 * y[0] - 0.12 * y[1] * y[0],
      (((p.ex ? 6 : 0.9) * y[0]) / (y[0] + 40)) * (1 + y[1] / 30) - 0.04 * y[1],
    ],
    T: 30,
    tu: "days",
    y: ["Level", 0, null],
    r: (y, p, t, s) => [
      ["Pathogens", ff(y[0], 0)],
      ["Antibodies", ff(y[1], 0)],
      ["Peak pathogens", ff(maxOf(s, 0), 0)],
      [
        "Response",
        p.ex
          ? "fast and strong: memory cells"
          : "slow: B cells must be selected first",
      ],
    ],
  };
  const growth = [
      [0, 50],
      [1, 75],
      [2, 87],
      [4, 102],
      [6, 115],
      [8, 127],
      [10, 138],
      [12, 150],
      [14, 163],
      [16, 171],
      [18, 174],
    ],
    gi = (a) => {
      for (let i = 0; i < growth.length - 1; i++) {
        const [a0, h0] = growth[i],
          [a1, h1] = growth[i + 1];
        if (a <= a1) return h0 + ((h1 - h0) * (a - a0)) / (a1 - a0);
      }
      return 174;
    };
  const HOM = [
    ["Australopithecus afarensis", -3.2, 450],
    ["Homo habilis", -2, 610],
    ["Homo erectus", -1.5, 900],
    ["Homo heidelbergensis", -0.5, 1200],
    ["Neanderthals", -0.1, 1450],
    ["Homo sapiens", 0, 1350],
  ];
  OB.add("biology", {
    "cell-biology": {
      "cell structure": S(
        "Is each structure found in plant cells, animal cells, or both?",
        ["Plant cells only", "Animal cells only", "Both"],
        ["cell wall", "chloroplasts", "large permanent vacuole"],
        ["centrioles"],
        ["nucleus", "cell membrane", "mitochondria", "ribosomes", "cytoplasm"],
      ),
      organelles: S(
        "Match each organelle or feature to its job.",
        [
          "Makes proteins",
          "Releases energy",
          "Photosynthesis",
          "Controls the cell",
        ],
        ["ribosome", "rough ER"],
        ["mitochondrion", "site of aerobic respiration"],
        ["chloroplast", "contains chlorophyll"],
        ["nucleus", "contains DNA"],
      ),
      "prokaryotes and eukaryotes": S(
        "Prokaryote, eukaryote, or a feature of both?",
        ["Prokaryote", "Eukaryote", "Both"],
        ["E. coli", "plasmids", "circular DNA, no nucleus"],
        ["yeast", "human cheek cell", "nucleus", "membrane-bound organelles"],
        ["ribosomes", "cell membrane"],
      ),
      "cell membranes": S(
        "How does each substance cross the cell membrane?",
        ["Crosses the membrane freely", "Needs a protein channel or carrier"],
        ["oxygen", "carbon dioxide", "steroid hormones", "ethanol"],
        ["glucose", "sodium ions", "potassium ions", "amino acids"],
      ),
      "transport (diffusion, osmosis, active transport)": M(
        "part",
        "osmosis",
        "Water crosses the membrane but solute can’t. Which way does water move, and why?",
      ),
      "cell division (mitosis, meiosis)": S(
        "Mitosis, meiosis, or both?",
        ["Mitosis", "Meiosis", "Both"],
        [
          "two daughter cells",
          "genetically identical cells",
          "growth and repair",
        ],
        [
          "four daughter cells",
          "makes gametes",
          "chromosome number halved",
          "crossing over",
        ],
        ["DNA is copied first"],
      ),
    },
    biochemistry: {
      "biological molecules": S(
        "Which food test gives a positive result?",
        [
          "Iodine: blue-black",
          "Benedict’s: brick red",
          "Biuret: purple",
          "Emulsion: cloudy",
        ],
        ["starch", "potato"],
        ["glucose", "apple juice"],
        ["protein", "egg white"],
        ["lipid", "cooking oil"],
      ),
      enzymes: {
        e: "plot",
        q: "Find each enzyme’s optimum. Why does activity collapse above about 50 °C or far from the right pH?",
        c: [
          ["vw", "Vary", "sel", ["Temperature", "pH"], 0],
          [
            "en",
            "Enzyme",
            "sel",
            [
              "Salivary amylase",
              "Pepsin (stomach)",
              "Trypsin (small intestine)",
            ],
            0,
          ],
          ["v", "Temperature (°C) or pH", 0, 80, 0.5, 37, ""],
        ],
        x: (p) => (p.vw ? ["pH", 0, 14] : ["Temperature (°C)", 0, 80]),
        y: ["Rate (% of maximum)", 0, 110],
        f: (v, p) => {
          if (p.vw) {
            const o = [6.8, 2, 8][p.en];
            return 100 * Math.exp(-(((v - o) / 1.3) ** 2));
          }
          return v <= 37
            ? 100 * 2 ** ((v - 37) / 10)
            : 100 * Math.exp(-(((v - 37) / 8) ** 2));
        },
        m: (p) => (p.vw ? Math.min(14, p.v) : p.v),
        r: (p) => {
          const o = [6.8, 2, 8][p.en],
            v = p.vw ? Math.min(14, p.v) : p.v,
            r = p.vw
              ? 100 * Math.exp(-(((v - o) / 1.3) ** 2))
              : v <= 37
                ? 100 * 2 ** ((v - 37) / 10)
                : 100 * Math.exp(-(((v - 37) / 8) ** 2));
          return [
            ["Rate", ff(r, 0) + "%"],
            ["Optimum", p.vw ? "pH " + o : "about 37 °C"],
            [
              "State",
              !p.vw && v > 50
                ? "denatured: active site has changed shape"
                : p.vw && Math.abs(v - o) > 3
                  ? "denatured by pH"
                  : "working",
            ],
            [
              "Enzyme",
              ["amylase (mouth)", "pepsin (stomach)", "trypsin (intestine)"][
                p.en
              ],
            ],
          ];
        },
      },
      metabolism: {
        e: "plot",
        q: "Bigger animals burn more energy in total but less per kilogram. Why does a shrew eat its own weight every day?",
        c: [["lm", "Body mass (power of ten, kg)", -2, 3.7, 0.05, 1.85, ""]],
        x: ["log₁₀ body mass (kg)", -2, 3.7],
        y: ["Metabolic rate per kg (W/kg)", 0, null],
        f: (l) => 3.4 * (10 ** l) ** -0.25,
        m: (p) => p.lm,
        r: (p) => {
          const m = 10 ** p.lm;
          return [
            ["Body mass", sg(m, 3) + " kg"],
            ["Total metabolic rate", sg(3.4 * m ** 0.75, 3) + " W"],
            ["Per kilogram", sg(3.4 * m ** -0.25, 3) + " W/kg"],
            ["Kleiber’s law", "rate ∝ mass^¾"],
          ];
        },
      },
      photosynthesis: {
        e: "plot",
        q: "Increase the light. Why does the rate stop rising, and what is the limiting factor then?",
        c: [
          ["co2", "CO₂ concentration", 0.01, 0.2, 0.01, 0.04, "%"],
          ["T", "Temperature", 5, 45, 1, 25, "°C"],
          ["L", "Light intensity", 0, 100, 1, 50, "%"],
        ],
        x: ["Light intensity (%)", 0, 100],
        y: ["Rate (relative)", 0, 105],
        f: (L, p) => {
          const c = p.co2 / (p.co2 + 0.05) / (0.2 / 0.25),
            t = Math.exp(-(((p.T - 30) / 10) ** 2));
          return (100 * c * t * L) / (L + 15);
        },
        m: (p) => p.L,
        r: (p) => {
          const c = p.co2 / (p.co2 + 0.05) / (0.2 / 0.25),
            t = Math.exp(-(((p.T - 30) / 10) ** 2)),
            l = p.L / (p.L + 15),
            lim =
              l < 0.7
                ? "light intensity"
                : c < 0.6
                  ? "carbon dioxide"
                  : t < 0.8
                    ? "temperature"
                    : "near the maximum";
          return [
            ["Rate", ff(100 * c * t * l, 0)],
            ["Limiting factor", lim],
            ["Equation", "CO₂ + H₂O → glucose + O₂"],
            ["Optimum temperature", "about 30 °C"],
          ];
        },
      },
      "cellular respiration": S(
        "Aerobic or anaerobic respiration?",
        ["Aerobic", "Anaerobic in muscles", "Anaerobic in yeast"],
        [
          "needs oxygen",
          "releases the most energy",
          "glucose + O₂ → CO₂ + H₂O",
        ],
        ["makes lactic acid", "causes an oxygen debt", "happens in a sprint"],
        ["makes ethanol and CO₂", "used in brewing and baking"],
      ),
    },
    genetics: {
      "dna and rna": M(
        "gene",
        "pair",
        "Read the base pairs. If one strand is ATGC, what is the other, and what is the mRNA?",
      ),
      "protein synthesis": M(
        "gene",
        "trans",
        "Follow the ribosome along the mRNA. How many bases code for one amino acid?",
      ),
      mutations: M(
        "gene",
        "mut",
        "Compare a substitution with an insertion. Why can one base added change the whole protein?",
      ),
      "genetic engineering": S(
        "Which tool does each job in genetic engineering?",
        ["Restriction enzyme", "DNA ligase", "Vector"],
        ["cuts DNA at a specific sequence", "leaves sticky ends"],
        ["joins DNA fragments", "seals the gene into the plasmid"],
        ["plasmid", "modified virus", "carries the gene into the host cell"],
      ),
      crispr: M(
        "gene",
        "crispr",
        "Slide Cas9 along the DNA. Why does it cut only where the guide RNA matches and a PAM follows?",
      ),
      biotechnology: {
        e: "ode",
        q: "Yeast in a fermenter turns sugar into ethanol. Why does growth stop before all the sugar is used?",
        c: [
          ["S0", "Starting sugar", 50, 300, 10, 150, "g/L"],
          ["r", "Yeast growth rate", 0.1, 1, 0.05, 0.4, "per h"],
        ],
        v: [
          ["Yeast (g/L)", 1],
          ["Sugar (g/L)", (p) => p.S0],
          ["Ethanol (g/L)", 0],
        ],
        d: (y, p) => {
          const g =
            ((p.r * y[0] * y[1]) / (y[1] + 10)) * Math.max(0, 1 - y[2] / 90);
          return [g, -g * 3, g * 1.4];
        },
        T: 48,
        tu: "h",
        y: ["Concentration (g/L)", 0, null],
        r: (y, p, t) => [
          ["Yeast", ff(y[0], 1) + " g/L"],
          ["Sugar left", ff(y[1], 1) + " g/L"],
          ["Ethanol", ff(y[2], 1) + " g/L"],
          ["Growth stops when", "sugar runs out or ethanol becomes toxic"],
        ],
      },
    },
    evolution: {
      "natural selection": M(
        "part",
        "moth",
        "Birds eat the moths they can see. Switch the bark from pale to dark: which moth colour wins over the generations?",
      ),
      adaptation: S(
        "Is each adaptation suited to a hot desert or the Arctic?",
        ["Hot desert", "Arctic"],
        [
          "camel stores fat in its hump",
          "long eyelashes keep out sand",
          "large ears lose heat",
          "cactus spines reduce water loss",
        ],
        [
          "thick fur",
          "small ears keep heat in",
          "white coat for camouflage",
          "thick blubber",
        ],
      ),
      speciation: {
        e: "ode",
        q: "Two populations live in different habitats. How much gene flow keeps them one species?",
        c: [
          ["m", "Gene flow between populations", 0, 0.5, 0.01, 0.05, ""],
          ["env", "Difference between habitats", 0, 10, 0.5, 6, ""],
        ],
        v: [
          ["Population 1 trait", 0],
          ["Population 2 trait", 0],
        ],
        d: (y, p) => [
          0.3 * (-p.env / 2 - y[0]) + p.m * (y[1] - y[0]),
          0.3 * (p.env / 2 - y[1]) + p.m * (y[0] - y[1]),
        ],
        neg: true,
        T: 40,
        tu: "thousand generations",
        y: ["Average trait", -6, 6],
        r: (y, p) => {
          const d = Math.abs(y[1] - y[0]);
          return [
            ["Trait difference", ff(d, 2)],
            ["Gene flow", String(p.m)],
            [
              "Outcome",
              d > 4
                ? "diverging: likely new species"
                : d > 2
                  ? "distinct varieties"
                  : "still one population",
            ],
            ["Key factor", "isolation reduces gene flow"],
          ];
        },
      },
      "evidence for evolution": S(
        "Which kind of evidence is each?",
        ["Fossil record", "Comparative anatomy", "Molecular (DNA) evidence"],
        [
          "transitional fossils such as Tiktaalik",
          "Archaeopteryx",
          "older species in deeper rock",
        ],
        [
          "pentadactyl limb in bats, whales and humans",
          "vestigial structures",
          "homologous structures",
        ],
        ["shared genes with chimpanzees", "similar protein sequences"],
      ),
      "human evolution": {
        e: "plot",
        q: "How did brain size change across human ancestors? Pick a species to compare.",
        c: [["k", "Species", "sel", HOM.map((h) => h[0]), 5]],
        x: ["Million years ago (0 = today)", -3.5, 0.2],
        y: ["Brain volume (cm³)", 0, 1700],
        tr: false,
        pts: (p) =>
          HOM.map((h, i) => [
            h[1],
            h[2],
            i === p.k ? "cor" : "acc",
            i === p.k ? 9 : 6,
          ]),
        r: (p) => {
          const h = HOM[p.k];
          return [
            ["Species", h[0]],
            [
              "Lived about",
              h[1] === 0 ? "today" : -h[1] + " million years ago",
            ],
            ["Brain volume", h[2] + " cm³"],
            ["Trend", "brains roughly tripled in 3 million years"],
          ];
        },
      },
    },
    "classification-and-diversity": {
      taxonomy: S(
        "Place each name at its level of classification.",
        ["Kingdom", "Class", "Family", "Species"],
        ["Animalia", "Plantae"],
        ["Mammalia", "Aves"],
        ["Felidae", "Hominidae"],
        ["Panthera leo", "Homo sapiens"],
      ),
      "the kingdoms of life": S(
        "Which kingdom does each organism belong to?",
        ["Animals", "Plants", "Fungi", "Bacteria"],
        ["lion", "earthworm"],
        ["oak tree", "moss"],
        ["mushroom", "yeast", "bread mould"],
        ["E. coli", "Streptococcus"],
      ),
      viruses: {
        e: "ode",
        q: "A virus hijacks cells to copy itself. How well must an antiviral drug work to stop the infection taking off?",
        c: [
          ["eff", "Antiviral effectiveness", 0, 0.95, 0.05, 0, ""],
          ["b", "Infection rate", 0.5, 3, 0.1, 1.5, ""],
        ],
        v: [
          ["Healthy cells", 100],
          ["Infected cells", 0],
          ["Virus particles", 1],
        ],
        d: (y, p) => {
          const inf = p.b * 0.01 * (1 - p.eff) * y[0] * y[2];
          return [-inf + 0.02 * (100 - y[0]), inf - y[1], 10 * y[1] - 3 * y[2]];
        },
        T: 20,
        tu: "days",
        y: ["Level", 0, null],
        r: (y, p, t, s) => [
          ["Healthy cells", ff(y[0], 0) + "%"],
          ["Peak virus", ff(maxOf(s, 2), 0)],
          ["Drug blocks", Math.round(p.eff * 100) + "% of infections"],
          ["Day", ff(t, 1)],
        ],
      },
      bacteria: {
        e: "ode",
        q: "Bacteria double every few minutes. Why does the population stop growing?",
        c: [
          ["dt", "Doubling time", 10, 120, 5, 20, "min"],
          ["K", "Nutrient limit", 10, 1000, 10, 500, "million cells"],
        ],
        v: [["Bacteria (millions)", 0.001]],
        d: (y, p) => [(Math.LN2 / (p.dt / 60)) * y[0] * (1 - y[0] / p.K)],
        T: 12,
        tu: "h",
        y: ["Bacteria (millions)", 0, null],
        r: (y, p, t) => [
          ["Population", sg(y[0], 3) + " million"],
          ["Doublings so far", ff(Math.log2(y[0] / 0.001), 1)],
          [
            "Phase",
            y[0] < p.K * 0.02
              ? "log phase (exponential)"
              : y[0] < p.K * 0.95
                ? "slowing"
                : "stationary phase",
          ],
          ["Time", ff(t, 1) + " h"],
        ],
      },
      fungi: S(
        "Is each one a fungus?",
        ["Fungus", "Not a fungus"],
        ["yeast", "mushroom", "bread mould", "athlete’s foot", "toadstool"],
        ["bacteria", "algae", "moss", "amoeba"],
      ),
      protists: S(
        "Is each organism a protist?",
        ["Protist", "Not a protist"],
        ["amoeba", "paramecium", "euglena", "Plasmodium (malaria)", "kelp"],
        ["yeast", "E. coli", "moss", "mushroom"],
      ),
      plants: S(
        "Which group of plants does each belong to?",
        ["Flowering plants", "Conifers", "Ferns", "Mosses"],
        ["rose", "grass", "seeds inside fruits"],
        ["pine", "spruce", "seeds in cones"],
        ["bracken", "tree fern", "spores, with roots and veins"],
        ["sphagnum", "spores, no true roots"],
      ),
      animals: S(
        "Which vertebrate group does each belong to?",
        ["Mammals", "Birds", "Reptiles", "Fish"],
        ["bat", "whale", "fur and milk"],
        ["eagle", "penguin", "feathers"],
        ["crocodile", "snake", "dry scales, leathery eggs"],
        ["shark", "salmon", "gills and fins"],
      ),
    },
    "plant-biology": {
      "plant structure": S(
        "Which part of the plant does each job?",
        ["Root", "Stem", "Leaf"],
        ["absorbs water and minerals", "root hair cells", "anchors the plant"],
        ["holds leaves up to the light", "carries water up from the roots"],
        ["main site of photosynthesis", "stomata", "palisade cells"],
      ),
      "transport (xylem and phloem)": S(
        "Xylem or phloem?",
        ["Xylem", "Phloem"],
        [
          "carries water and minerals",
          "dead, hollow cells",
          "one direction: upward",
          "walls strengthened with lignin",
          "transpiration stream",
        ],
        [
          "carries sugars",
          "living cells",
          "both directions",
          "sieve plates",
          "translocation",
        ],
      ),
      transpiration: {
        e: "plot",
        q: "Plants lose water through their leaves. How do wind, temperature, humidity and light change the rate?",
        c: [
          ["w", "Wind speed", 0, 10, 0.5, 3, "m/s"],
          ["T", "Temperature", 5, 40, 1, 25, "°C"],
          ["hu", "Humidity", 10, 95, 5, 50, "%"],
          [
            "L",
            "Light",
            "sel",
            ["Dark (stomata close)", "Light (stomata open)"],
            1,
          ],
        ],
        x: ["Wind speed (m/s)", 0, 10],
        y: ["Water loss (g per hour)", 0, null],
        f: (w, p) =>
          (p.L ? 1 : 0.1) *
          (0.4 + 0.6 * (1 - Math.exp(-w / 3))) *
          (1 - p.hu / 100) *
          2 ** ((p.T - 20) / 10) *
          10,
        m: (p) => p.w,
        r: (p) => {
          const v =
            (p.L ? 1 : 0.1) *
            (0.4 + 0.6 * (1 - Math.exp(-p.w / 3))) *
            (1 - p.hu / 100) *
            2 ** ((p.T - 20) / 10) *
            10;
          return [
            ["Water loss", ff(v, 2) + " g/h"],
            ["Stomata", p.L ? "open" : "closed"],
            ["Faster when", "windy, warm, dry and bright"],
            ["Measured with", "a potometer"],
          ];
        },
      },
      reproduction: S(
        "Sexual or asexual reproduction in plants?",
        ["Sexual", "Asexual"],
        ["pollination", "seeds", "fertilisation", "genetic variation"],
        ["strawberry runners", "bulbs", "cuttings", "offspring are clones"],
      ),
      hormones: S(
        "Which plant hormone does each?",
        ["Auxin", "Gibberellin", "Ethene"],
        ["phototropism", "rooting powder", "selective weedkillers"],
        ["triggers seed germination", "stem elongation"],
        ["ripens fruit", "ripening bananas in storage"],
      ),
      tropisms: M(
        "part",
        "trop",
        "Shine light from one side. Why does the shoot bend toward it, and what does auxin do?",
      ),
    },
    "human-and-animal-anatomy-and-physiology": {
      "nutrition and digestion": S(
        "Which digestive enzyme does each?",
        ["Amylase (carbohydrase)", "Protease", "Lipase"],
        ["starch → sugars", "made in salivary glands"],
        ["protein → amino acids", "pepsin in the stomach", "trypsin"],
        ["fats → fatty acids and glycerol", "helped by bile"],
      ),
      "respiratory, circulatory and excretory systems": {
        e: "ode",
        q: "Start exercising. How quickly do heart rate and breathing rise, and how does fitness change them?",
        c: [
          ["ex", "Exercise intensity", 0, 100, 5, 60, "%"],
          ["fit", "Fitness", "sel", ["Untrained", "Trained athlete"], 0],
        ],
        v: [
          ["Heart rate (bpm)", (p) => (p.fit ? 55 : 72)],
          ["Breathing rate (per min)", 14],
        ],
        d: (y, p) => {
          const rest = p.fit ? 55 : 72,
            tg = rest + (p.ex / 100) * (190 - rest) * (p.fit ? 0.8 : 1),
            bt = 14 + (p.ex / 100) * 30;
          return [(tg - y[0]) / 0.6, (bt - y[1]) / 0.8];
        },
        T: 10,
        tu: "min",
        y: ["Rate", 0, 200],
        r: (y, p) => [
          ["Heart rate", ff(y[0], 0) + " bpm"],
          ["Breathing rate", ff(y[1], 0) + " per min"],
          ["Cardiac output", ff(y[0] * (p.fit ? 0.1 : 0.07), 1) + " L/min"],
          ["Why", "muscles need more oxygen and glucose"],
        ],
      },
      "nervous and endocrine systems": S(
        "Nervous system or endocrine system?",
        ["Nervous system", "Endocrine system"],
        [
          "electrical impulses",
          "very fast response",
          "neurones",
          "reflex arc",
          "synapses",
        ],
        [
          "hormones in the blood",
          "slower, longer-lasting response",
          "glands",
          "insulin",
          "adrenaline",
        ],
      ),
      "muscles and skeleton": M(
        "mech",
        "lever",
        "Your forearm is a lever with the elbow as pivot. Why must the biceps pull much harder than the load it lifts?",
        { m1: 20, d1: 0.4, m2: 4, d2: 2 },
      ),
      reproduction: {
        e: "plot",
        q: "Follow the hormones through a 28-day menstrual cycle. Which hormone surge triggers ovulation?",
        c: [["d", "Day of the cycle", 1, 28, 1, 14, ""]],
        x: ["Day", 1, 28],
        y: ["Hormone level (relative)", 0, 1.15],
        f: (d) => [
          0.35 +
            0.25 * Math.exp(-(((d - 3) / 3) ** 2)) +
            0.3 * Math.exp(-(((d - 14) / 1.2) ** 2)),
          0.15 + 0.85 * Math.exp(-(((d - 14) / 1) ** 2)),
          0.2 +
            0.6 * Math.exp(-(((d - 12.5) / 2.2) ** 2)) +
            0.3 * Math.exp(-(((d - 21) / 3) ** 2)),
          0.05 + 0.8 * Math.exp(-(((d - 21) / 3.5) ** 2)),
        ],
        L: ["FSH", "LH", "Oestrogen", "Progesterone"],
        m: (p) => p.d,
        mk: 1,
        r: (p) => [
          ["Day", String(p.d)],
          [
            "Phase",
            p.d <= 5
              ? "menstruation"
              : p.d < 13
                ? "follicular: egg matures"
                : p.d <= 15
                  ? "ovulation"
                  : "luteal: uterus lining maintained",
          ],
          [
            "Key hormone",
            p.d <= 5
              ? "FSH starts to rise"
              : p.d < 13
                ? "oestrogen builds the lining"
                : p.d <= 15
                  ? "LH surge releases the egg"
                  : "progesterone",
          ],
          ["Cycle length", "about 28 days"],
        ],
      },
      immunity: immune,
      homeostasis: {
        e: "ode",
        q: "Eat a meal and watch blood glucose. How does insulin bring it back, and what happens in diabetes?",
        c: [
          ["meal", "Carbohydrate in the meal", 0, 150, 5, 75, "g"],
          [
            "ins",
            "Insulin response",
            "sel",
            ["Normal", "Reduced (type 2 diabetes)", "None (untreated type 1)"],
            0,
          ],
        ],
        v: [
          ["Blood glucose (mmol/L)", 5],
          ["Insulin (relative)", (p) => (p.ins === 2 ? 0 : 1)],
        ],
        d: (y, p, t) => {
          const k = [1, 0.35, 0][p.ins];
          return [
            p.meal * 0.06 * Math.exp(-t / 0.8) -
              0.9 * y[1] * (y[0] - 4.5) * 0.5 -
              0.08 * (y[0] - 4.5),
            k * Math.max(0, y[0] - 5) * 1.5 -
              1.2 * (y[1] - (p.ins === 2 ? 0 : 1)),
          ];
        },
        T: 6,
        tu: "h",
        y: ["Level", 0, null],
        hl: () => [
          [7.8, "high"],
          [4, "low"],
        ],
        r: (y, p, t, s) => [
          ["Blood glucose", ff(y[0], 1) + " mmol/L"],
          ["Peak glucose", ff(maxOf(s, 0), 1) + " mmol/L"],
          ["Insulin", ff(y[1], 2)],
          [
            "Status",
            y[0] > 11
              ? "hyperglycaemia"
              : y[0] > 7.8
                ? "raised"
                : "normal range",
          ],
        ],
      },
    },
    "the-heart": {
      "structure of the heart": {
        e: "heart",
        m: "label",
        q: "Can you name every part of the heart? Drag each label to its numbered pin, then check which side carries oxygenated blood.",
      },
      "blood flow through the heart": {
        e: "heart",
        m: "pump",
        q: "Follow the blood: from the body into the right atrium, to the lungs, back to the left atrium and out through the aorta. Why does the heart need two separate pumps?",
      },
      "the cardiac cycle": {
        e: "heart",
        m: "cycle",
        q: "One heartbeat has five phases. Drag through the cycle: when exactly do the valves open and close, and why does the pressure decide it?",
      },
      "heart valves and heart sounds": {
        e: "heart",
        m: "pump",
        q: "Which valves make “lub” and which make “dub”? Switch on the sounds, then compare a healthy heart with a stiff (stenosed) or leaky (regurgitant) valve.",
        p: { cond: 0, spd: 1 },
      },
      "the heart's electrical system (ecg)": {
        e: "heart",
        m: "ecg",
        q: "How does one spark from the SA node make the whole heart contract in the right order? Match each wave of the ECG to what the heart is doing.",
      },
      "heart rate and cardiac output": {
        e: "heart",
        m: "output",
        q: "Cardiac output = heart rate × stroke volume. How does exercise change each one, and why is a trained athlete’s resting heart rate lower?",
      },
      "coronary heart disease": {
        e: "heart",
        m: "cad",
        q: "Fatty plaque narrows a coronary artery. At what point does the heart muscle run short of oxygen, first during exercise and then even at rest?",
      },
    },
    microbiology: {
      microorganisms: S(
        "Which type of microorganism is each?",
        ["Bacterium", "Virus", "Fungus", "Protist"],
        ["Salmonella", "E. coli"],
        ["HIV", "influenza", "tobacco mosaic virus"],
        ["yeast", "athlete’s foot"],
        ["Plasmodium", "amoeba"],
      ),
      "disease and pathogens": sir(
        "A disease spreads through a population. How does R₀ shape the outbreak, and how much does reducing contact help?",
        [
          ["R0", "Basic reproduction number R₀", 0.5, 6, 0.1, 2.5, ""],
          ["sd", "Contact reduction", 0, 0.8, 0.05, 0, ""],
        ],
        [
          ["Susceptible", 99],
          ["Infected", 1],
          ["Recovered", 0],
        ],
        (p) => p.R0 * (1 - p.sd),
      ),
      antibiotics: {
        e: "ode",
        q: "An antibiotic kills sensitive bacteria. Why is stopping the course early risky, and how does resistance take over?",
        c: [
          ["dose", "Antibiotic strength", 0, 3, 0.1, 1.5, ""],
          ["days", "Course length", 1, 14, 1, 7, "days"],
        ],
        v: [
          ["Sensitive bacteria", 1000],
          ["Resistant bacteria", 1],
        ],
        d: (y, p, t) => {
          const A = t < p.days ? p.dose : 0,
            N = (y[0] + y[1]) / 2000;
          return [
            0.8 * y[0] * (1 - N) - A * y[0],
            0.6 * y[1] * (1 - N) - A * 0.05 * y[1],
          ];
        },
        T: 21,
        tu: "days",
        y: ["Bacteria", 0, null],
        r: (y, p, t) => [
          ["Sensitive", ff(y[0], 0)],
          ["Resistant", ff(y[1], 0)],
          ["Course", t < p.days ? "still taking" : "finished"],
          [
            "Outcome",
            y[0] + y[1] < 5
              ? "infection cleared"
              : y[1] > y[0]
                ? "resistant strain dominates"
                : "infection persists",
          ],
        ],
      },
      vaccines: sir(
        "Vaccinate part of the population. What percentage gives herd immunity for a given R₀?",
        [
          ["v", "Vaccinated", 0, 95, 5, 0, "%"],
          ["R0", "R₀", 1, 8, 0.1, 4, ""],
        ],
        [
          ["Susceptible", (p) => 99 * (1 - p.v / 100)],
          ["Infected", 1],
          ["Recovered or immune", (p) => (99 * p.v) / 100],
        ],
        (p) => p.R0,
      ),
    },
    ecology: {
      ecosystems: S(
        "Biotic (living) or abiotic (non-living) factor?",
        ["Biotic factor", "Abiotic factor"],
        [
          "predators",
          "disease",
          "competition",
          "pollinators",
          "food availability",
        ],
        ["temperature", "light intensity", "soil pH", "rainfall", "wind"],
      ),
      "food chains and webs": {
        e: "ode",
        q: "Grass, rabbits and foxes form a food chain. What happens to the grass and rabbits if the foxes are removed?",
        c: [
          ["rem", "Remove the foxes", "sel", ["No", "Yes"], 0],
          ["g", "Grass growth", 0.5, 2, 0.1, 1, ""],
        ],
        v: [
          ["Grass", 80],
          ["Rabbits", 20],
          ["Foxes", (p) => (p.rem ? 0 : 5)],
        ],
        d: (y, p) => [
          p.g * y[0] * (1 - y[0] / 100) - 0.02 * y[0] * y[1],
          0.01 * y[0] * y[1] - 0.4 * y[1] - 0.03 * y[1] * y[2],
          0.005 * y[1] * y[2] - 0.2 * y[2],
        ],
        T: 60,
        tu: "years",
        y: ["Population", 0, null],
        r: (y) => [
          ["Grass", ff(y[0], 0)],
          ["Rabbits", ff(y[1], 0)],
          ["Foxes", ff(y[2], 0)],
          ["Energy flows", "grass → rabbits → foxes"],
        ],
      },
      "energy flow": {
        e: "plot",
        q: "Only part of the energy passes up each level of a food chain. Why are there so few top predators?",
        c: [
          ["eff", "Transfer efficiency", 1, 30, 1, 10, "%"],
          ["E", "Energy captured by plants", 1000, 50000, 1000, 10000, "kJ"],
        ],
        x: ["", 0.4, 4.6],
        y: ["Energy (kJ)", 0, null],
        xt: () => [
          [1, "Producers"],
          [2, "Herbivores"],
          [3, "Carnivores"],
          [4, "Top carnivores"],
        ],
        bar: 1,
        gap: 0.7,
        tr: false,
        pts: (p) =>
          [0, 1, 2, 3].map((i) => [
            i + 1,
            p.E * (p.eff / 100) ** i,
            ["grn", "acc", "yel", "cor"][i],
          ]),
        r: (p) =>
          [0, 1, 2, 3].map((i) => [
            ["Producers", "Herbivores", "Carnivores", "Top carnivores"][i],
            sg(p.E * (p.eff / 100) ** i, 3) + " kJ",
          ]),
      },
      "nutrient cycles (carbon, nitrogen, water)": S(
        "Does each process add carbon dioxide to the air, or remove it?",
        ["Adds CO₂ to the air", "Removes CO₂ from the air"],
        [
          "respiration",
          "burning fossil fuels",
          "decomposition",
          "volcanoes",
          "burning forests",
        ],
        [
          "photosynthesis",
          "oceans dissolving CO₂",
          "growing trees",
          "forming limestone",
        ],
      ),
      biodiversity: {
        e: "plot",
        q: "Two habitats have the same species. Why is the one with even numbers more diverse?",
        c: [
          ["a", "Species A", 0, 50, 1, 25, ""],
          ["b", "Species B", 0, 50, 1, 25, ""],
          ["c", "Species C", 0, 50, 1, 25, ""],
          ["d", "Species D", 0, 50, 1, 25, ""],
        ],
        x: ["", 0.4, 4.6],
        y: ["Individuals", 0, 55],
        xt: () => [
          [1, "A"],
          [2, "B"],
          [3, "C"],
          [4, "D"],
        ],
        bar: 1,
        gap: 0.7,
        tr: false,
        pts: (p) =>
          [p.a, p.b, p.c, p.d].map((v, i) => [
            i + 1,
            v,
            ["acc", "cor", "grn", "yel"][i],
          ]),
        r: (p) => {
          const n = [p.a, p.b, p.c, p.d],
            N = n.reduce((s, v) => s + v, 0),
            D =
              N > 1
                ? 1 - n.reduce((s, v) => s + v * (v - 1), 0) / (N * (N - 1))
                : 0;
          return [
            ["Species richness", String(n.filter((v) => v > 0).length)],
            ["Simpson’s index", ff(D, 3)],
            [
              "Interpretation",
              D > 0.7
                ? "high diversity"
                : D > 0.4
                  ? "moderate"
                  : "low: dominated by one species",
            ],
            ["Individuals", String(N)],
          ];
        },
      },
      conservation: {
        e: "ode",
        q: "A protected species faces poaching. How much hunting can the population survive, and how does habitat size help?",
        c: [
          ["h", "Animals poached per year", 0, 30, 1, 10, ""],
          ["K", "Habitat carrying capacity", 50, 500, 10, 200, ""],
        ],
        v: [["Population", (p) => p.K * 0.5]],
        d: (y, p) => [0.3 * y[0] * (1 - y[0] / p.K) - (y[0] > 1 ? p.h : 0)],
        T: 50,
        tu: "years",
        y: ["Population", 0, null],
        r: (y, p) => [
          ["Population", ff(y[0], 0)],
          ["Maximum sustainable take", ff((0.3 * p.K) / 4, 0) + " per year"],
          [
            "Outcome",
            y[0] < 2
              ? "extinct"
              : p.h > (0.3 * p.K) / 4
                ? "declining toward extinction"
                : "survives",
          ],
          ["Help by", "protecting habitat, stopping poaching"],
        ],
      },
      "human impact and climate change": {
        e: "plot",
        q: "How much warming does extra carbon dioxide cause? Explore climate sensitivity.",
        c: [
          ["S", "Climate sensitivity", 1.5, 4.5, 0.1, 3, "°C per doubling"],
          ["C", "CO₂ concentration", 280, 1000, 5, 420, "ppm"],
        ],
        x: ["CO₂ (ppm)", 280, 1000],
        y: ["Long-term warming (°C)", 0, 7],
        f: (C, p) => p.S * Math.log2(C / 280),
        m: (p) => p.C,
        vl: () => [[420, "today"]],
        r: (p) => [
          ["Warming", ff(p.S * Math.log2(p.C / 280), 2) + " °C"],
          ["CO₂ doublings", ff(Math.log2(p.C / 280), 2)],
          ["Pre-industrial", "280 ppm"],
          ["Model", "ΔT = S × log₂(C ÷ 280)"],
        ],
      },
    },
    "behaviour-ethology": {
      "animal behaviour": S(
        "Innate (instinct) or learned behaviour?",
        ["Innate", "Learned"],
        [
          "spider spinning a web",
          "baby suckling",
          "birds migrating",
          "salmon swimming upstream",
        ],
        [
          "dog sitting on command",
          "chimpanzee using sticks for termites",
          "avoiding wasps after a sting",
          "local dialects in bird song",
        ],
      ),
      communication: S(
        "How is each signal sent?",
        ["Sight", "Sound", "Chemical", "Touch"],
        ["peacock tail display", "firefly flashes"],
        ["bird song", "whale song", "wolf howl"],
        ["ant pheromone trails", "dog scent marking"],
        ["grooming in primates", "elephants touching trunks"],
      ),
    },
    "developmental-biology": {
      embryology: {
        e: "plot",
        q: "A fertilised egg divides again and again. How many divisions does it take to reach 1000 cells?",
        c: [["n", "Cell divisions", 0, 10, 1, 4, ""]],
        x: ["Number of divisions", 0, 10],
        y: ["Cells", 0, 1100],
        f: (n) => 2 ** n,
        m: (p) => p.n,
        pts: () => [...Array(11).keys()].map((n) => [n, 2 ** n, "acc", 4]),
        r: (p) => [
          ["Cells", String(2 ** p.n)],
          [
            "Stage",
            p.n === 0
              ? "zygote"
              : p.n <= 3
                ? "cleavage"
                : p.n <= 5
                  ? "morula (ball of cells)"
                  : "blastocyst",
          ],
          ["Each division", "doubles the cell number"],
          ["Total size", "barely changes at first"],
        ],
      },
      growth: {
        e: "plot",
        q: "Children grow fast as babies, steadily in childhood, then spurt again. When is growth fastest?",
        c: [["age", "Age", 0, 18, 0.5, 10, "years"]],
        x: ["Age (years)", 0, 18],
        y: ["Average height (cm)", 40, 190],
        f: gi,
        m: (p) => p.age,
        pts: () => growth.map((g) => [g[0], g[1], "acc", 4]),
        r: (p) => {
          const r =
            gi(Math.min(18, p.age + 0.5)) - gi(Math.max(0, p.age - 0.5));
          return [
            ["Height", ff(gi(p.age), 0) + " cm"],
            ["Growth rate", ff(r, 1) + " cm per year"],
            [
              "Phase",
              p.age < 2
                ? "infancy: very fast"
                : p.age < 11
                  ? "childhood: steady"
                  : p.age < 16
                    ? "adolescent growth spurt"
                    : "slowing to adult height",
            ],
            ["Data", "approximate averages"],
          ];
        },
      },
      "stem cells": S(
        "Embryonic or adult stem cells?",
        ["Embryonic stem cells", "Adult stem cells"],
        [
          "can become any cell type",
          "come from an early embryo",
          "raise ethical concerns",
        ],
        [
          "found in bone marrow",
          "make only a few cell types",
          "used in bone marrow transplants",
        ],
      ),
    },
    "further-fields": {
      "molecular biology": {
        e: "plot",
        q: "PCR copies DNA by doubling it each cycle. How many cycles make a billion copies from one?",
        c: [
          ["n", "PCR cycles", 0, 35, 1, 20, ""],
          ["e", "Efficiency per cycle", 0.5, 1, 0.01, 0.95, ""],
        ],
        x: ["Cycle", 0, 35],
        y: ["DNA copies (log₁₀)", 0, 11],
        f: (n, p) => n * Math.log10(1 + p.e),
        m: (p) => p.n,
        hl: () => [[9, "a billion copies"]],
        r: (p) => {
          const c = (1 + p.e) ** p.n;
          return [
            ["Copies", sg(c, 3)],
            ["Cycles to reach 10⁹", ff(9 / Math.log10(1 + p.e), 1)],
            ["Each cycle", "denature, anneal primers, extend"],
            ["Used for", "testing, forensics, research"],
          ];
        },
      },
      bioinformatics: M(
        "gene",
        "align",
        "Compare DNA from two species. How does sequence similarity show how closely related they are?",
      ),
      "marine biology": {
        e: "plot",
        q: "Sunlight fades quickly with depth. How deep can seaweed and plankton photosynthesise in clear and murky water?",
        c: [
          [
            "k",
            "Water",
            "sel",
            ["Clear open ocean", "Coastal water", "Murky estuary"],
            0,
          ],
          ["z", "Depth", 0, 250, 1, 50, "m"],
        ],
        x: ["Depth (m)", 0, 250],
        y: ["Light remaining (%)", 0, 100],
        f: (z, p) => 100 * Math.exp(-[0.04, 0.15, 0.8][p.k] * z),
        m: (p) => p.z,
        hl: () => [[1, "1%: photosynthesis limit"]],
        r: (p) => {
          const k = [0.04, 0.15, 0.8][p.k];
          return [
            ["Light at this depth", sg(100 * Math.exp(-k * p.z), 3) + "%"],
            ["Sunlit zone ends at", ff(Math.log(100) / k, 0) + " m"],
            [
              "Zone",
              100 * Math.exp(-k * p.z) > 1
                ? "sunlit (photic)"
                : "twilight or dark",
            ],
            ["Beer-Lambert", "I = I₀ e^(−kz)"],
          ];
        },
      },
      neuroscience: {
        e: "ode",
        q: "A neurone fires only above a threshold. Increase the stimulus: when does it start firing, and does each spike get bigger?",
        c: [["I", "Stimulus current", 0, 1.5, 0.05, 0.5, ""]],
        v: [
          ["Membrane voltage", -1.2],
          ["Recovery variable", -0.6],
        ],
        d: (y, p) => [
          y[0] - y[0] ** 3 / 3 - y[1] + p.I,
          0.08 * (y[0] + 0.7 - 0.8 * y[1]),
        ],
        neg: true,
        T: 100,
        tu: "ms (scaled)",
        y: ["Voltage (scaled)", -2.5, 2.5],
        r: (y, p, t, s) => {
          let n = 0;
          for (let i = 1; i < s.h.length; i++)
            if (s.h[i - 1][1] < 1 && s.h[i][1] >= 1) n++;
          return [
            ["Voltage", ff(y[0], 2)],
            ["Spikes so far", String(n)],
            [
              "Firing?",
              p.I > 0.33
                ? "yes: repeated action potentials"
                : "no: below threshold",
            ],
            ["All or nothing", "spikes are the same size"],
          ];
        },
      },
      immunology: immune,
      pharmacology: (OB.share && OB.share.drug) || {
        e: "plot",
        q: "Drug levels",
        x: ["", 0, 1],
        f: (x) => x,
      },
    },
  });
})();

/* OpenBench lab configurations: Mathematics */
(function () {
  const M = (e, m, q, p) => ({ e, m, q, p }),
    S = (q, cats, ...g) => ({
      e: "sort",
      q,
      cats,
      items: g.flatMap((a, i) => a.map((t) => [t, i])),
    }),
    ff = OB.H.f,
    sg = OB.H.sig,
    PI = Math.PI,
    TAU = 2 * PI;
  const fact = (n) => {
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  };
  const four = {
    e: "plot",
    q: "Add more terms to the series. How closely can sine waves build a square wave, or a polynomial match sin x?",
    c: [
      [
        "ty",
        "Series",
        "sel",
        ["Fourier series: square wave", "Taylor series: sin x"],
        0,
      ],
      ["n", "Number of terms", 1, 20, 1, 3, ""],
    ],
    x: ["x", -TAU, TAU],
    y: ["y", -2, 2],
    tr: false,
    dash: [0, 1],
    L: ["Approximation", "Target"],
    f: (x, p) => {
      if (p.ty === 0) {
        let s = 0;
        for (let k = 1; k <= p.n; k++)
          s += (4 / (PI * (2 * k - 1))) * Math.sin((2 * k - 1) * x);
        return [s, Math.sign(Math.sin(x))];
      }
      let s = 0;
      for (let k = 0; k < p.n; k++)
        s += ((-1) ** k * x ** (2 * k + 1)) / fact(2 * k + 1);
      return [s, Math.sin(x)];
    },
    r: (p) => [
      ["Terms", String(p.n)],
      [
        "Series",
        p.ty ? "sin x = x − x³/3! + x⁵/5! − …" : "(4/π)(sin x + sin 3x/3 + …)",
      ],
      ["More terms", "closer fit"],
      [
        "Note",
        p.ty
          ? "accurate near 0, drifts far from it"
          : "overshoot at jumps (Gibbs effect)",
      ],
    ],
  };
  OB.share = OB.share || {};
  OB.share.four = four;
  OB.add("mathematics", {
    number: {
      "number types": S(
        "Which set does each number belong to? Choose the most specific one.",
        [
          "Natural number",
          "Negative integer",
          "Rational, not an integer",
          "Irrational",
        ],
        ["7", "42", "1"],
        ["−3", "−15"],
        ["½", "0.75", "−2.5", "0.333…"],
        ["√2", "π", "e"],
      ),
      "place value": M(
        "num",
        "place",
        "What is each digit worth? Change the number and watch the columns.",
      ),
      fractions: M(
        "num",
        "frac",
        "Which fractions are equivalent? Find the simplest form and show it on the number line.",
      ),
      "decimals and percentages": M(
        "num",
        "frac",
        "Convert the fraction to a decimal and a percentage. Which fractions give recurring decimals?",
        { a: 3, b: 4 },
      ),
      "ratio and proportion": M(
        "num",
        "ratio",
        "Share an amount in a given ratio. How much is one part worth?",
      ),
      "indices and surds": M(
        "num",
        "idx",
        "Test the laws of indices. What do a power of 0, a negative power and a power of ½ mean?",
      ),
      "standard form": M(
        "num",
        "std",
        "Write very large and very small lengths in standard form. Where does each fall on the scale?",
      ),
      "number bases": M(
        "logic",
        "bits",
        "Count in binary, octal and hexadecimal. Why do computers use base 2?",
      ),
    },
    algebra: {
      expressions: M(
        "geo",
        "expand",
        "Expand (x + a)(x + b) using the area model. Where does the middle term come from?",
      ),
      "linear equations": M(
        "num",
        "balance",
        "Keep the scales balanced: do the same to both sides to find x.",
      ),
      inequalities: M(
        "num",
        "ineq",
        "Solve the inequality and show it on the number line. Why does the sign flip when you divide by a negative?",
      ),
      "simultaneous equations": {
        e: "plot",
        q: "Two lines, two equations: where they cross is the solution. When are there no solutions, or infinitely many?",
        c: [
          ["m1", "Line 1 gradient", -3, 3, 0.1, 1, ""],
          ["c1", "Line 1 intercept", -5, 5, 0.5, 1, ""],
          ["m2", "Line 2 gradient", -3, 3, 0.1, -0.5, ""],
          ["c2", "Line 2 intercept", -5, 5, 0.5, 4, ""],
        ],
        x: ["x", -6, 6],
        y: ["y", -8, 8],
        f: (x, p) => [p.m1 * x + p.c1, p.m2 * x + p.c2],
        L: ["Line 1", "Line 2"],
        m: (p) =>
          Math.abs(p.m1 - p.m2) > 1e-9 ? (p.c2 - p.c1) / (p.m1 - p.m2) : null,
        r: (p) => {
          if (Math.abs(p.m1 - p.m2) < 1e-9)
            return [
              [
                "Solution",
                Math.abs(p.c1 - p.c2) < 1e-9
                  ? "infinitely many (same line)"
                  : "none (parallel lines)",
              ],
            ];
          const x = (p.c2 - p.c1) / (p.m1 - p.m2);
          return [
            ["x", ff(x, 3)],
            ["y", ff(p.m1 * x + p.c1, 3)],
            ["Equation 1", `y = ${p.m1}x + ${p.c1}`],
            ["Equation 2", `y = ${p.m2}x + ${p.c2}`],
          ];
        },
      },
      quadratics: {
        e: "plot",
        q: "Change a, b and c. How does the discriminant tell you how many times the parabola crosses the x-axis?",
        c: [
          ["a", "a", -3, 3, 0.1, 1, ""],
          ["b", "b", -6, 6, 0.5, -2, ""],
          ["c", "c", -8, 8, 0.5, -3, ""],
        ],
        x: ["x", -6, 6],
        y: ["y", -10, 10],
        f: (x, p) => p.a * x * x + p.b * x + p.c,
        m: (p) => (p.a ? -p.b / (2 * p.a) : null),
        r: (p) => {
          if (!p.a) return [["Not a quadratic", "a = 0"]];
          const D = p.b * p.b - 4 * p.a * p.c,
            vx = -p.b / (2 * p.a);
          return [
            ["Discriminant b² − 4ac", ff(D, 2)],
            [
              "Roots",
              D < 0
                ? "none (no real roots)"
                : D === 0
                  ? ff(vx, 3)
                  : `${ff((-p.b - Math.sqrt(D)) / (2 * p.a), 3)} and ${ff((-p.b + Math.sqrt(D)) / (2 * p.a), 3)}`,
            ],
            [
              "Vertex",
              `(${ff(vx, 2)}, ${ff(p.a * vx * vx + p.b * vx + p.c, 2)})`,
            ],
            ["Opens", p.a > 0 ? "upward (minimum)" : "downward (maximum)"],
          ];
        },
      },
      polynomials: {
        e: "plot",
        q: "Place the three roots of a cubic. How do they fix the shape of the curve and its expanded form?",
        c: [
          ["k", "Leading coefficient", -2, 2, 0.1, 0.5, ""],
          ["r1", "Root 1", -4, 4, 0.5, -3, ""],
          ["r2", "Root 2", -4, 4, 0.5, 0, ""],
          ["r3", "Root 3", -4, 4, 0.5, 2, ""],
        ],
        x: ["x", -5, 5],
        y: ["y", -20, 20],
        f: (x, p) => p.k * (x - p.r1) * (x - p.r2) * (x - p.r3),
        tr: false,
        pts: (p) => [p.r1, p.r2, p.r3].map((r) => [r, 0, "cor", 6]),
        r: (p) => {
          const a = p.k,
            b = -p.k * (p.r1 + p.r2 + p.r3),
            c = p.k * (p.r1 * p.r2 + p.r1 * p.r3 + p.r2 * p.r3),
            d = -p.k * p.r1 * p.r2 * p.r3;
          return [
            [
              "Expanded",
              `${ff(a, 1)}x³ ${b < 0 ? "−" : "+"} ${ff(Math.abs(b), 1)}x² ${c < 0 ? "−" : "+"} ${ff(Math.abs(c), 1)}x ${d < 0 ? "−" : "+"} ${ff(Math.abs(d), 1)}`,
            ],
            ["y-intercept", ff(d, 2)],
            ["Roots", [p.r1, p.r2, p.r3].join(", ")],
            [
              "End behaviour",
              a > 0 ? "falls left, rises right" : "rises left, falls right",
            ],
          ];
        },
      },
      "sequences and series": {
        e: "plot",
        q: "Compare arithmetic and geometric sequences. Which grows faster in the long run, and when does a series converge?",
        c: [
          ["ty", "Type", "sel", ["Arithmetic", "Geometric"], 0],
          ["a", "First term", -5, 10, 0.5, 2, ""],
          ["d", "Common difference or ratio", -3, 3, 0.1, 1.5, ""],
          ["n", "Terms shown", 3, 20, 1, 10, ""],
        ],
        x: (p) => ["Term number", 0.4, p.n + 0.6],
        y: (p) => {
          const t = [...Array(p.n)].map((_, i) =>
            p.ty ? p.a * p.d ** i : p.a + i * p.d,
          );
          return [
            "Term value",
            Math.min(0, ...t) * 1.15,
            Math.max(1, ...t) * 1.15,
          ];
        },
        bar: 1,
        gap: 0.7,
        tr: false,
        pts: (p) =>
          [...Array(p.n)].map((_, i) => {
            const v = p.ty ? p.a * p.d ** i : p.a + i * p.d;
            return [i + 1, v, v < 0 ? "cor" : "acc"];
          }),
        r: (p) => {
          const n = p.n,
            u = p.ty ? p.a * p.d ** (n - 1) : p.a + (n - 1) * p.d,
            Sn = p.ty
              ? p.d === 1
                ? p.a * n
                : (p.a * (1 - p.d ** n)) / (1 - p.d)
              : (n / 2) * (2 * p.a + (n - 1) * p.d);
          return [
            [
              "nth term",
              p.ty ? `${p.a} × ${p.d}ⁿ⁻¹` : `${p.a} + (n − 1) × ${p.d}`,
            ],
            ["Term " + n, sg(u, 4)],
            ["Sum of " + n + " terms", sg(Sn, 4)],
            [
              "Sum to infinity",
              p.ty && Math.abs(p.d) < 1
                ? sg(p.a / (1 - p.d), 4)
                : "does not converge",
            ],
          ];
        },
      },
      logarithms: {
        e: "plot",
        q: "A logarithm asks “what power?”. Change the base and test the laws of logs.",
        c: [
          ["b", "Base b", 1.5, 10, 0.1, 10, ""],
          ["x", "x", 0.1, 100, 0.1, 50, ""],
        ],
        x: ["x", 0.05, 100],
        y: ["log_b(x)", -3, 5],
        f: (x, p) => Math.log(x) / Math.log(p.b),
        m: (p) => p.x,
        r: (p) => {
          const v = Math.log(p.x) / Math.log(p.b);
          return [
            ["log_b(x)", ff(v, 4)],
            ["Check: b to that power", sg(p.b ** v, 4)],
            ["log(xy)", "log x + log y"],
            ["log(xⁿ)", "n log x"],
          ];
        },
      },
      exponentials: {
        e: "plot",
        q: "Repeated multiplication gives exponential growth or decay. How long does it take to double or halve?",
        c: [
          ["a", "Starting value", 1, 100, 1, 10, ""],
          ["b", "Growth factor b", 0.5, 2, 0.01, 1.2, ""],
          ["x", "x", 0, 20, 0.1, 5, ""],
        ],
        x: ["x", 0, 20],
        y: ["y = a × bˣ", 0, null],
        f: (x, p) => p.a * p.b ** x,
        m: (p) => p.x,
        r: (p) => [
          ["y", sg(p.a * p.b ** p.x, 4)],
          ["Type", p.b > 1 ? "growth" : p.b < 1 ? "decay" : "constant"],
          [
            p.b >= 1 ? "Doubling time" : "Half-life",
            p.b === 1 ? "—" : ff(Math.abs(Math.LN2 / Math.log(p.b)), 2),
          ],
          ["Percent change per step", ff((p.b - 1) * 100, 0) + "%"],
        ],
      },
    },
    geometry: {
      angles: M(
        "geo",
        "angles",
        "Rotate the transversal. Which angles stay equal, and which always add to 180°?",
      ),
      triangles: M(
        "geo",
        "tri",
        "Change two angles. Why must the third always make the total 180°?",
      ),
      polygons: M(
        "geo",
        "poly",
        "Split a polygon into triangles from one corner. How does that give the interior angle sum?",
      ),
      "circle theorems": {
        e: "build",
        m: "circle",
        q: "Recreate the diagram from your question: add points, join chords and radii, add tangents. Every angle is measured and the theorem behind it is named.",
        p: { pre: 1 },
      },
      circles: M(
        "geo",
        "circle",
        "Change the radius and the sector angle. How do arc length and sector area depend on them?",
      ),
      "congruence and similarity": M(
        "geo",
        "simil",
        "Scale a shape by k. Why does the area grow by k² and not by k?",
      ),
      transformations: M(
        "geo",
        "trans",
        "Apply translations, rotations, reflections and enlargements. Which keep the shape congruent?",
      ),
      constructions: M(
        "geo",
        "cons",
        "Construct a perpendicular bisector with compass arcs. Why must the radius be more than half of AB?",
      ),
      area: M(
        "geo",
        "area",
        "Count the squares, then use the formula. Why is a triangle half of a rectangle?",
      ),
      "perimeter and volume": M(
        "geo",
        "vol",
        "Compare a cylinder and a cone of the same size. How do their volumes compare?",
      ),
      "coordinate geometry": M(
        "geo",
        "coord",
        "Drag the points A and B. How do you find the gradient, midpoint, length and equation of the line?",
      ),
    },
    trigonometry: {
      "trig ratios": M(
        "geo",
        "soh",
        "Change the angle. Why do sin, cos and tan stay the same however big the triangle is?",
      ),
      pythagoras: M(
        "geo",
        "pyth",
        "Do the squares on the two short sides always add up to the square on the hypotenuse?",
      ),
      "the sine and cosine rules": M(
        "geo",
        "tri",
        "Use the sine rule to find the missing sides, then check them with the cosine rule.",
      ),
      "trig identities": {
        e: "plot",
        q: "Graph both sides of an identity. If the curves match for every x, the identity is true.",
        c: [
          [
            "id",
            "Identity",
            "sel",
            [
              "sin²x + cos²x = 1",
              "sin 2x = 2 sin x cos x",
              "tan x = sin x ÷ cos x",
            ],
            0,
          ],
        ],
        x: ["x", -TAU, TAU],
        y: ["y", -2, 2],
        tr: false,
        dash: [0, 1, 1],
        f: (x, p) =>
          p.id === 0
            ? [
                Math.sin(x) ** 2 + Math.cos(x) ** 2,
                Math.sin(x) ** 2,
                Math.cos(x) ** 2,
              ]
            : p.id === 1
              ? [Math.sin(2 * x), 2 * Math.sin(x) * Math.cos(x)]
              : [Math.tan(x), Math.sin(x) / Math.cos(x)],
        r: (p) => [
          [
            "Identity",
            [
              "sin²x + cos²x = 1",
              "sin 2x = 2 sin x cos x",
              "tan x = sin x ÷ cos x",
            ][p.id],
          ],
          ["Thick curve", "left-hand side"],
          ["Dashed", "right-hand side (or parts)"],
          ["Holds for", "every x where both sides are defined"],
        ],
      },
    },
    statistics: {
      "data collection": M(
        "prob",
        "charts",
        "Collect a survey of favourite sports. How do tally marks turn into a frequency table?",
        { ty: 4 },
      ),
      "averages and spread": M(
        "prob",
        "avg",
        "Change the spread of the data. Which averages move, and how do the range and IQR respond?",
      ),
      "charts and graphs": M(
        "prob",
        "charts",
        "Show the same survey as different charts. Which suits this kind of data, and which misleads?",
      ),
      "distributions (normal, binomial)": M(
        "prob",
        "galton",
        "Drop balls through a Galton board. Why does the binomial pile-up look like a normal curve?",
      ),
      sampling: M(
        "prob",
        "sampling",
        "Compare a random sample with a convenience sample. Which one is biased?",
      ),
      "hypothesis testing": M(
        "prob",
        "hyp",
        "Is the coin fair? Run experiments and see how often the test rejects H₀.",
      ),
      "correlation and regression": M(
        "prob",
        "scatter",
        "Change the correlation. How do r, the line of best fit and the scatter change?",
      ),
    },
    probability: {
      "basic probability": M(
        "prob",
        "coin",
        "Flip a coin many times. Does the proportion of heads settle down toward the probability?",
      ),
      "combined events": M(
        "prob",
        "dice",
        "Roll two dice. Why is 7 the most common total?",
      ),
      "tree diagrams": M(
        "prob",
        "urn",
        "Draw two balls from a bag. Multiply along the branches to get each outcome’s probability.",
      ),
      "conditional probability": M(
        "prob",
        "urn",
        "Without replacement, how does the first draw change the probabilities for the second?",
        { rep: 0 },
      ),
      "permutations and combinations": M(
        "prob",
        "perm",
        "How many ways can you arrange r of n items? When does order matter?",
      ),
    },
    calculus: {
      limits: {
        e: "plot",
        q: "sin x ÷ x can’t be evaluated at 0. Approach 0 from either side: what value does it head toward?",
        c: [["h", "x (approach 0)", 0.01, 3, 0.01, 1, ""]],
        x: ["x", -10, 10],
        y: ["sin x ÷ x", -0.4, 1.2],
        f: (x) => (Math.abs(x) < 1e-9 ? NaN : Math.sin(x) / x),
        m: (p) => p.h,
        r: (p) => [
          ["At x = h", ff(Math.sin(p.h) / p.h, 6)],
          ["At x = −h", ff(Math.sin(-p.h) / -p.h, 6)],
          ["Limit as x → 0", "1"],
          ["At x = 0", "not defined (0 ÷ 0)"],
        ],
      },
      differentiation: {
        e: "plot",
        q: "The derivative is the gradient of the tangent. Move the point: where is the gradient zero?",
        c: [
          ["fn", "Function", "sel", ["x³ − 3x", "sin x", "eˣ ÷ 4"], 0],
          ["a", "Point x = a", -2.5, 2.5, 0.05, 1.5, ""],
        ],
        x: ["x", -3, 3],
        y: ["y", -6, 6],
        f: (x, p) => {
          const g = [(t) => t ** 3 - 3 * t, Math.sin, (t) => Math.exp(t) / 4][
              p.fn
            ],
            d = [(t) => 3 * t * t - 3, Math.cos, (t) => Math.exp(t) / 4][p.fn];
          return [g(x), g(p.a) + d(p.a) * (x - p.a)];
        },
        L: ["Function", "Tangent"],
        m: (p) => p.a,
        r: (p) => {
          const g = [(t) => t ** 3 - 3 * t, Math.sin, (t) => Math.exp(t) / 4][
              p.fn
            ],
            d = [(t) => 3 * t * t - 3, Math.cos, (t) => Math.exp(t) / 4][p.fn];
          return [
            ["f(a)", ff(g(p.a), 3)],
            ["Gradient f′(a)", ff(d(p.a), 3)],
            [
              "Tangent",
              `y = ${ff(d(p.a), 2)}x ${g(p.a) - d(p.a) * p.a < 0 ? "−" : "+"} ${ff(Math.abs(g(p.a) - d(p.a) * p.a), 2)}`,
            ],
            ["Derivative", ["3x² − 3", "cos x", "eˣ ÷ 4"][p.fn]],
          ];
        },
      },
      integration: {
        e: "plot",
        q: "Fill the area under y = x² with rectangles. As the rectangles get thinner, what does the total approach?",
        c: [
          ["n", "Rectangles", 1, 50, 1, 8, ""],
          ["b", "Upper limit b", 0.5, 3, 0.05, 2, ""],
        ],
        x: ["x", 0, 3.2],
        y: ["y", 0, 10],
        f: (x) => x * x,
        tr: false,
        bar: (p) => p.b / p.n,
        gap: 0.98,
        pts: (p) =>
          [...Array(p.n)].map((_, i) => {
            const w = p.b / p.n,
              m = (i + 0.5) * w;
            return [m, m * m, "acc", 0.45];
          }),
        r: (p) => {
          let s = 0;
          const w = p.b / p.n;
          for (let i = 0; i < p.n; i++) {
            const m = (i + 0.5) * w;
            s += m * m * w;
          }
          const ex = p.b ** 3 / 3;
          return [
            ["Sum of rectangles", ff(s, 4)],
            ["Exact ∫₀ᵇ x² dx", ff(ex, 4)],
            ["Error", ff(Math.abs(s - ex), 5)],
            ["Antiderivative", "x³ ÷ 3"],
          ];
        },
      },
      "multivariable calculus": M(
        "vec",
        "grad",
        "The gradient vector points uphill. Where is it zero on each surface?",
      ),
      "series (taylor and fourier)": four,
    },
    "vectors-and-matrices": {
      "vector operations": M(
        "vec",
        "add",
        "Add two vectors tip to tail. Does the order matter? What does the dot product tell you?",
      ),
      matrices: M(
        "vec",
        "matrix",
        "A matrix moves every point of the plane. Which entries stretch, shear or rotate the grid?",
      ),
      determinants: M(
        "vec",
        "matrix",
        "The determinant is the area scale factor. What happens to the square when it is zero or negative?",
        { a: 2, b: 1, c: 1, d: 1.5 },
      ),
      transformations: M(
        "vec",
        "matrix",
        "Which matrix rotates by 90°? Which one reflects in the x-axis?",
        { a: 0, b: -1, c: 1, d: 0 },
      ),
    },
    "linear-algebra": {
      "vector spaces": M(
        "vec",
        "span",
        "Combine u and v with any coefficients. When do they reach every point in the plane?",
      ),
      "eigenvalues and eigenvectors": M(
        "vec",
        "eigen",
        "Which directions does the matrix only stretch, without turning? Those are the eigenvectors.",
      ),
    },
    "discrete-mathematics": {
      sets: M(
        "num",
        "venn",
        "Fill in the Venn diagram. How do you find the union, intersection and conditional probability?",
      ),
      logic: M(
        "logic",
        "gate",
        "Build truth tables for AND, OR, NOT and XOR. Which inputs make each one true?",
      ),
      proof: S(
        "Which method of proof suits each statement?",
        [
          "Proof by induction",
          "Proof by contradiction",
          "Direct proof or counterexample",
        ],
        ["1 + 2 + … + n = n(n + 1)/2", "2ⁿ > n for every n ≥ 1"],
        ["√2 is irrational", "there are infinitely many primes"],
        [
          "the sum of two even numbers is even",
          "“all primes are odd” is false: 2",
        ],
      ),
      "graph theory": M(
        "logic",
        "graph",
        "Count the odd-degree vertices. When can you draw the graph without lifting your pen?",
      ),
      combinatorics: M(
        "prob",
        "perm",
        "How many ways can you choose a team of r from n players? How many ways can you line them up?",
      ),
      algorithms: M(
        "logic",
        "sort",
        "Race the sorting algorithms. Which needs the fewest comparisons and swaps?",
      ),
    },
    "pure-mathematics": {
      "number theory": M(
        "num",
        "sieve",
        "Sieve out the multiples. Why can you stop once you pass √N?",
      ),
      "abstract algebra (groups, rings, fields)": M(
        "num",
        "modgrid",
        "Build multiplication tables mod n. Why does every non-zero element have an inverse only when n is prime?",
      ),
      "real and complex analysis": M(
        "vec",
        "complex",
        "Raise a complex number to higher powers. Why do the points spiral, and when do they stay on the unit circle?",
      ),
      topology: S(
        "Topologists treat shapes as the same if one can be stretched into the other without tearing. How many holes does each have?",
        ["No holes (like a sphere)", "One hole (like a doughnut)", "Two holes"],
        ["ball", "cube", "bowl", "plate"],
        ["mug", "doughnut", "ring", "drinking straw"],
        ["figure-eight pretzel", "two-holed button"],
      ),
    },
    "applied-mathematics": {
      mechanics: M(
        "mech",
        "kin",
        "Use the equations of motion to predict where the car will be after 4 seconds, then check.",
      ),
      "numerical methods": {
        e: "plot",
        q: "Euler’s method steps along the slope of y′ = y. How does the step size affect the error?",
        c: [["h", "Step size h", 0.05, 1, 0.05, 0.5, ""]],
        x: ["x", 0, 3],
        y: ["y", 0, 22],
        tr: false,
        f: (x, p) => {
          const k = Math.floor(x / p.h + 1e-9),
            y0 = (1 + p.h) ** k;
          return [Math.exp(x), y0 * (1 + (x - k * p.h))];
        },
        L: ["Exact eˣ", "Euler approximation"],
        dash: [0, 1],
        pts: (p) => {
          const o = [];
          for (let k = 0; k * p.h <= 3 + 1e-9; k++)
            o.push([k * p.h, (1 + p.h) ** k, "cor", 4]);
          return o;
        },
        r: (p) => {
          const k = Math.round(3 / p.h),
            e = (1 + p.h) ** k;
          return [
            ["Exact y(3)", ff(Math.exp(3), 3)],
            ["Euler y(3)", ff(e, 3)],
            ["Error", ff(((Math.exp(3) - e) / Math.exp(3)) * 100, 1) + "%"],
            ["Smaller h", "more steps, smaller error"],
          ];
        },
      },
      optimisation: {
        e: "plot",
        q: "Cut squares from the corners of a sheet and fold up a box. What cut gives the biggest volume?",
        c: [
          ["L", "Sheet side", 10, 60, 1, 30, "cm"],
          ["x", "Size of the cut-out square", 0, 15, 0.1, 5, "cm"],
        ],
        x: (p) => ["Cut-out size (cm)", 0, p.L / 2],
        y: ["Volume (cm³)", 0, null],
        f: (x, p) => x * (p.L - 2 * x) ** 2,
        m: (p) => Math.min(p.x, p.L / 2),
        r: (p) => {
          const x = Math.min(p.x, p.L / 2);
          return [
            ["Volume", ff(x * (p.L - 2 * x) ** 2, 1) + " cm³"],
            ["Best cut-out", ff(p.L / 6, 2) + " cm"],
            ["Maximum volume", ff((2 * p.L ** 3) / 27, 1) + " cm³"],
            ["Method", "set dV/dx = 0"],
          ];
        },
      },
      "linear programming": M(
        "vec",
        "lp",
        "Slide the profit line across the feasible region. Why is the best answer always at a corner?",
      ),
    },
    "financial-mathematics": {
      interest: {
        e: "plot",
        q: "Compare simple and compound interest. When does the gap between them start to grow fast?",
        c: [
          ["P", "Amount invested", 100, 10000, 100, 1000, "$"],
          ["r", "Interest rate", 0.5, 20, 0.5, 5, "% per year"],
          ["t", "Years", 0, 40, 1, 10, ""],
        ],
        x: ["Years", 0, 40],
        y: ["Value ($)", 0, null],
        f: (t, p) => [p.P * (1 + p.r / 100) ** t, p.P * (1 + (p.r / 100) * t)],
        L: ["Compound", "Simple"],
        m: (p) => p.t,
        r: (p) => [
          ["Compound value", "$" + ff(p.P * (1 + p.r / 100) ** p.t, 2)],
          ["Simple value", "$" + ff(p.P * (1 + (p.r / 100) * p.t), 2)],
          [
            "Difference",
            "$" +
              ff(
                p.P * (1 + p.r / 100) ** p.t - p.P * (1 + (p.r / 100) * p.t),
                2,
              ),
          ],
          [
            "Doubling time (compound)",
            ff(Math.log(2) / Math.log(1 + p.r / 100), 1) + " years",
          ],
        ],
      },
      depreciation: {
        e: "plot",
        q: "A car loses value each year. Compare straight-line depreciation with the reducing-balance method.",
        c: [
          ["P", "Purchase price", 1000, 50000, 500, 20000, "$"],
          ["r", "Depreciation rate", 5, 40, 1, 20, "% per year"],
          ["t", "Years", 0, 15, 1, 5, ""],
        ],
        x: ["Years", 0, 15],
        y: ["Value ($)", 0, null],
        f: (t, p) => [
          p.P * (1 - p.r / 100) ** t,
          Math.max(0, p.P * (1 - (p.r / 100) * t)),
        ],
        L: ["Reducing balance", "Straight line"],
        m: (p) => p.t,
        r: (p) => [
          ["Reducing balance", "$" + ff(p.P * (1 - p.r / 100) ** p.t, 2)],
          [
            "Straight line",
            "$" + ff(Math.max(0, p.P * (1 - (p.r / 100) * p.t)), 2),
          ],
          ["Formula", "V = P(1 − r)ᵗ"],
          ["Never reaches 0", "reducing balance"],
        ],
      },
      annuities: {
        e: "plot",
        q: "Save a fixed amount every month. How much of the final total comes from interest?",
        c: [
          ["pm", "Monthly payment", 10, 1000, 10, 200, "$"],
          ["r", "Annual interest rate", 0, 15, 0.5, 6, "%"],
          ["t", "Years", 0, 40, 1, 20, ""],
        ],
        x: ["Years", 0, 40],
        y: ["Balance ($)", 0, null],
        f: (t, p) => {
          const i = p.r / 1200,
            n = 12 * t;
          return [i ? (p.pm * ((1 + i) ** n - 1)) / i : p.pm * n, p.pm * n];
        },
        L: ["Balance", "Money paid in"],
        m: (p) => p.t,
        r: (p) => {
          const i = p.r / 1200,
            n = 12 * p.t,
            F = i ? (p.pm * ((1 + i) ** n - 1)) / i : p.pm * n;
          return [
            ["Final balance", "$" + ff(F, 2)],
            ["Paid in", "$" + ff(p.pm * n, 2)],
            ["Interest earned", "$" + ff(F - p.pm * n, 2)],
            ["Future value", "FV = P((1 + i)ⁿ − 1) ÷ i"],
          ];
        },
      },
      loans: {
        e: "plot",
        q: "Borrow money for a fixed term. How do the rate and the term change the monthly payment and the total interest?",
        c: [
          ["P", "Loan amount", 1000, 500000, 1000, 200000, "$"],
          ["r", "Annual interest rate", 1, 20, 0.25, 8, "%"],
          ["y", "Term", 1, 30, 1, 20, "years"],
        ],
        x: (p) => ["Years", 0, p.y],
        y: ["Balance owed ($)", 0, null],
        f: (t, p) => {
          const i = p.r / 1200,
            n = 12 * p.y,
            Mp = (p.P * i) / (1 - (1 + i) ** -n),
            k = 12 * t;
          return Math.max(
            0,
            p.P * (1 + i) ** k - (Mp * ((1 + i) ** k - 1)) / i,
          );
        },
        r: (p) => {
          const i = p.r / 1200,
            n = 12 * p.y,
            Mp = (p.P * i) / (1 - (1 + i) ** -n);
          return [
            ["Monthly payment", "$" + ff(Mp, 2)],
            ["Total repaid", "$" + ff(Mp * n, 0)],
            ["Total interest", "$" + ff(Mp * n - p.P, 0)],
            ["Early payments", "mostly interest"],
          ];
        },
      },
    },
  });
})();

/* OpenBench lab configurations: Engineering */
(function () {
  const M = (e, m, q, p) => ({ e, m, q, p }),
    S = (q, cats, ...g) => ({
      e: "sort",
      q,
      cats,
      items: g.flatMap((a, i) => a.map((t) => [t, i])),
    }),
    ff = OB.H.f,
    sg = OB.H.sig,
    PI = Math.PI,
    TAU = 2 * PI;
  const SS = [
    (e) =>
      e < 0.125
        ? 2000 * e
        : e < 2
          ? 250
          : e < 20
            ? 250 + 170 * ((e - 2) / 18) ** 0.6
            : e <= 25
              ? 420 - 40 * ((e - 20) / 5) ** 2
              : NaN,
    (e) =>
      e < 0.39
        ? 700 * e
        : e < 12
          ? 270 + 40 * Math.sqrt((e - 0.39) / 11.6)
          : e <= 15
            ? 310 - (20 * (e - 12)) / 3
            : NaN,
    (e) => (e <= 0.2 ? 1000 * e : NaN),
    (e) => (e <= 30 ? 0.05 * e + 0.0004 * e * e : NaN),
  ];
  const step = (t, z, w) => {
    if (z < 1) {
      const wd = w * Math.sqrt(1 - z * z);
      return (
        1 -
        Math.exp(-z * w * t) *
          (Math.cos(wd * t) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * t))
      );
    }
    if (z === 1) return 1 - (1 + w * t) * Math.exp(-w * t);
    const s = Math.sqrt(z * z - 1),
      r1 = -w * (z - s),
      r2 = -w * (z + s);
    return 1 + (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r1 - r2);
  };
  const vib = {
    ...OB.share.res,
    q: "A machine vibrates when it is driven near its natural frequency. How does adding damping protect it?",
  };
  OB.add("engineering", {
    "core-foundations-all-branches": {
      "engineering mathematics": {
        ...OB.share.four,
        q: "Engineers break signals into sine waves. How many harmonics does it take to rebuild a square wave?",
      },
      "technical drawing and cad": M(
        "geo",
        "vol",
        "Draw each solid in oblique projection. How do the width and height set the volume and surface area?",
      ),
      "materials science": {
        e: "plot",
        q: "Stretch four materials. Which are stiff, which are ductile, and which snap without warning?",
        c: [
          [
            "mat",
            "Material",
            "sel",
            ["Mild steel", "Aluminium alloy", "Cast iron (brittle)", "Rubber"],
            0,
          ],
          ["e", "Strain", 0, 30, 0.05, 5, "%"],
        ],
        x: ["Strain (%)", 0, 30],
        y: ["Stress (MPa)", 0, null],
        f: (e, p) => SS[p.mat](e),
        m: (p) => p.e,
        r: (p) => {
          const s = SS[p.mat](p.e),
            E = ["200 GPa", "70 GPa", "100 GPa", "about 0.005 GPa"][p.mat];
          return [
            ["Stress", Number.isFinite(s) ? ff(s, 1) + " MPa" : "fractured"],
            ["Young’s modulus", E],
            [
              "Behaviour",
              !Number.isFinite(s)
                ? "broken"
                : p.mat === 2
                  ? "elastic then brittle fracture"
                  : p.e < [0.125, 0.39, 0.2, 30][p.mat]
                    ? "elastic (springs back)"
                    : "plastic (permanent stretch)",
            ],
            [
              "Breaks at",
              ["25%", "15%", "0.2%", "over 30%"][p.mat] + " strain",
            ],
          ];
        },
      },
      "statics and dynamics": M(
        "vec",
        "forces",
        "A joint in a structure must be in equilibrium. Adjust the member forces until the resultant is zero.",
      ),
      "strength of materials": {
        e: "plot",
        q: "Load the centre of a simply supported beam. How do the span and the section change how far it sags?",
        c: [
          ["P", "Load at the centre", 100, 10000, 100, 2000, "N"],
          ["L", "Span", 1, 10, 0.5, 4, "m"],
          [
            "sec",
            "Beam section",
            "sel",
            ["Timber 100 × 200 mm", "Small steel I-beam", "Large steel I-beam"],
            0,
          ],
        ],
        x: (p) => ["Position along the beam (m)", 0, p.L],
        y: (p) => {
          const m =
            ((p.P * p.L ** 3) / (48 * [6.67e5, 1.6e6, 1.6e7][p.sec])) * 1000;
          return ["Deflection (mm)", -m * 1.25, m * 0.25];
        },
        tr: false,
        f: (x, p) => {
          const EI = [6.67e5, 1.6e6, 1.6e7][p.sec],
            X = x <= p.L / 2 ? x : p.L - x;
          return ((-p.P * X * (3 * p.L * p.L - 4 * X * X)) / (48 * EI)) * 1000;
        },
        r: (p) => {
          const EI = [6.67e5, 1.6e6, 1.6e7][p.sec],
            d = ((p.P * p.L ** 3) / (48 * EI)) * 1000;
          return [
            ["Maximum deflection", ff(d, 2) + " mm"],
            ["Maximum bending moment", ff((p.P * p.L) / 4 / 1000, 2) + " kN m"],
            ["Limit (span ÷ 360)", ff((p.L * 1000) / 360, 1) + " mm"],
            ["Check", d <= (p.L * 1000) / 360 ? "passes" : "too flexible"],
          ];
        },
      },
      thermodynamics: {
        e: "plot",
        q: "Plot a gas on a pressure-volume diagram. How much work does it do when it expands at constant temperature?",
        c: [
          ["n", "Amount of gas", 0.5, 3, 0.1, 1, "mol"],
          ["T1", "Temperature 1", 200, 600, 10, 300, "K"],
          ["T2", "Temperature 2", 200, 800, 10, 500, "K"],
          ["V", "Volume", 5, 50, 0.5, 20, "L"],
        ],
        x: ["Volume (L)", 5, 50],
        y: ["Pressure (kPa)", 0, null],
        f: (V, p) => [(p.n * 8.314 * p.T1) / V, (p.n * 8.314 * p.T2) / V],
        L: ["Isotherm at T1", "Isotherm at T2"],
        m: (p) => p.V,
        r: (p) => [
          ["Pressure at T1", ff((p.n * 8.314 * p.T1) / p.V, 1) + " kPa"],
          ["Pressure at T2", ff((p.n * 8.314 * p.T2) / p.V, 1) + " kPa"],
          [
            "Work to double V at T1",
            ff(p.n * 8.314 * p.T1 * Math.LN2, 0) + " J",
          ],
          ["Ideal gas law", "pV = nRT"],
        ],
      },
      "fluid mechanics": {
        e: "plot",
        q: "Will the flow in this pipe be smooth or turbulent? Find the speed at which the Reynolds number passes 4000.",
        c: [
          ["fl", "Fluid", "sel", ["Water", "Air", "Oil"], 0],
          ["D", "Pipe diameter", 5, 200, 5, 50, "mm"],
          ["v", "Flow speed", 0.01, 5, 0.01, 0.5, "m/s"],
        ],
        x: ["Flow speed (m/s)", 0, 5],
        y: ["Reynolds number", 0, null],
        f: (v, p) => {
          const [r, mu] = [
            [1000, 0.001],
            [1.2, 1.8e-5],
            [900, 0.1],
          ][p.fl];
          return (r * v * p.D) / 1000 / mu;
        },
        m: (p) => p.v,
        hl: () => [
          [2300, "laminar below"],
          [4000, "turbulent above"],
        ],
        r: (p) => {
          const [r, mu] = [
              [1000, 0.001],
              [1.2, 1.8e-5],
              [900, 0.1],
            ][p.fl],
            Re = (r * p.v * p.D) / 1000 / mu;
          return [
            ["Reynolds number", sg(Re, 3)],
            [
              "Flow",
              Re < 2300
                ? "laminar (smooth)"
                : Re < 4000
                  ? "transitional"
                  : "turbulent",
            ],
            ["Re", "ρvD ÷ μ"],
            ["Flow rate", ff(PI * (p.D / 2000) ** 2 * p.v * 1000, 3) + " L/s"],
          ];
        },
      },
      "engineering ethics and project management": S(
        "Ethical, professional practice or not?",
        ["Good practice", "Bad practice"],
        [
          "report a safety defect even if it delays the job",
          "declare a conflict of interest",
          "keep a risk register",
          "follow the building codes",
        ],
        [
          "sign off drawings you haven’t checked",
          "swap in cheaper materials without telling the client",
          "hide a budget overrun",
          "accept gifts from a bidder during tendering",
        ],
      ),
    },
    mechanical: {
      "machine design": {
        e: "plot",
        q: "Size a steel rod so it carries its load with a factor of safety of 2.",
        c: [
          ["d", "Rod diameter", 5, 50, 1, 12, "mm"],
          [
            "mat",
            "Material",
            "sel",
            [
              "Mild steel (yield 250 MPa)",
              "Aluminium (270 MPa)",
              "High-strength steel (700 MPa)",
            ],
            0,
          ],
          ["F", "Load", 0, 100, 1, 20, "kN"],
        ],
        x: ["Load (kN)", 0, 100],
        y: ["Stress (MPa)", 0, 800],
        f: (F, p) => (F * 1000) / (PI * (p.d / 2) ** 2),
        m: (p) => p.F,
        hl: (p) => {
          const y = [250, 270, 700][p.mat];
          return [
            [y, "yield"],
            [y / 2, "design limit (FoS 2)"],
          ];
        },
        r: (p) => {
          const s = (p.F * 1000) / (PI * (p.d / 2) ** 2),
            y = [250, 270, 700][p.mat];
          return [
            ["Stress σ = F ÷ A", ff(s, 1) + " MPa"],
            ["Factor of safety", s ? ff(y / s, 2) : "∞"],
            [
              "Verdict",
              y / s >= 2 ? "safe" : y / s >= 1 ? "under-designed" : "yields",
            ],
            [
              "Minimum diameter for FoS 2",
              ff(2 * Math.sqrt((2 * p.F * 1000) / (PI * y)), 1) + " mm",
            ],
          ];
        },
      },
      "heat transfer": {
        e: "plot",
        q: "Insulate a wall. How quickly does extra thickness stop paying off?",
        c: [
          [
            "ins",
            "Insulation",
            "sel",
            ["Mineral wool", "Polyurethane foam"],
            0,
          ],
          ["t", "Insulation thickness", 0, 200, 5, 50, "mm"],
          ["dT", "Inside − outside temperature", 5, 40, 1, 20, "°C"],
        ],
        x: ["Insulation thickness (mm)", 0, 200],
        y: ["Heat loss through 10 m² (W)", 0, null],
        f: (t, p) => {
          const k = [0.04, 0.025][p.ins],
            U = 1 / (0.5 + t / 1000 / k);
          return U * 10 * p.dT;
        },
        m: (p) => p.t,
        r: (p) => {
          const k = [0.04, 0.025][p.ins],
            U = 1 / (0.5 + p.t / 1000 / k);
          return [
            ["U-value", ff(U, 3) + " W/m² K"],
            ["Heat loss", ff(U * 10 * p.dT, 0) + " W"],
            ["Without insulation", ff(2 * 10 * p.dT, 0) + " W"],
            ["Saving", ff((1 - U / 2) * 100, 0) + "%"],
          ];
        },
      },
      "internal combustion engines": M(
        "mech",
        "engine",
        "Follow the four strokes. On which stroke does the engine actually do work?",
      ),
      "refrigeration and air conditioning": {
        e: "plot",
        q: "An air conditioner pumps heat out. Why does it work harder and use more power on a hotter day?",
        c: [
          ["Tin", "Room temperature", 15, 30, 1, 22, "°C"],
          ["Tout", "Outdoor temperature", 20, 50, 1, 35, "°C"],
        ],
        x: ["Outdoor temperature (°C)", 20, 50],
        y: ["Coefficient of performance (COP)", 0, 12],
        f: (To, p) => {
          const Tc = p.Tin - 5 + 273,
            Th = To + 10 + 273;
          return Th > Tc ? (0.5 * Tc) / (Th - Tc) : NaN;
        },
        m: (p) => p.Tout,
        r: (p) => {
          const Tc = p.Tin - 5 + 273,
            Th = p.Tout + 10 + 273,
            C = (0.5 * Tc) / (Th - Tc);
          return [
            ["COP", ff(C, 2)],
            ["Power to remove 3.5 kW of heat", ff(3500 / C, 0) + " W"],
            ["Heat dumped outside", ff(3500 + 3500 / C, 0) + " W"],
            ["Higher COP when", "smaller temperature lift"],
          ];
        },
      },
      "manufacturing processes (machining, welding, casting)": S(
        "Which manufacturing process is each?",
        ["Machining", "Welding", "Casting"],
        ["lathe turning", "milling", "drilling", "removes material as chips"],
        ["MIG welding", "joining two steel plates by melting"],
        [
          "pouring molten metal into a mould",
          "sand casting",
          "die-casting engine blocks",
        ],
      ),
      vibrations: vib,
    },
    electrical: {
      "circuit theory": {
        e: "build",
        m: "circuit",
        q: "Build the circuit from your problem sheet and check each current and voltage. Short out a bulb with a switch and explain what happens.",
        p: { pre: 4 },
      },
      "electrical machines (motors, generators, transformers)": M(
        "field",
        "gen",
        "A generator is a motor run backwards. How do speed, turns and field strength set the output?",
      ),
      "power systems": {
        e: "plot",
        q: "Demand peaks in the evening, but solar peaks at noon. How much flexible generation is needed through the day?",
        c: [
          ["sol", "Solar capacity", 0, 100, 5, 40, "% of peak demand"],
          ["base", "Baseload", 0, 100, 5, 40, "% of peak demand"],
        ],
        x: ["Hour of day", 0, 24],
        y: ["Power (% of peak demand)", 0, 110],
        f: (h, p) => {
          const d =
              55 +
              20 * Math.exp(-(((h - 8) / 2) ** 2)) +
              35 * Math.exp(-(((h - 19) / 2.5) ** 2)),
            s = h > 6 && h < 18 ? p.sol * Math.sin((PI * (h - 6)) / 12) : 0;
          return [d, s, Math.max(0, d - s - p.base)];
        },
        L: ["Demand", "Solar", "Flexible supply needed"],
        r: (p) => {
          const d = (h) =>
              55 +
              20 * Math.exp(-(((h - 8) / 2) ** 2)) +
              35 * Math.exp(-(((h - 19) / 2.5) ** 2)),
            s = (h) =>
              h > 6 && h < 18 ? p.sol * Math.sin((PI * (h - 6)) / 12) : 0;
          return [
            [
              "Midday flexible need",
              ff(Math.max(0, d(12) - s(12) - p.base), 0) + "%",
            ],
            ["Evening peak need", ff(Math.max(0, d(19) - p.base), 0) + "%"],
            [
              "Surplus at noon",
              ff(Math.max(0, s(12) + p.base - d(12)), 0) + "%",
            ],
            ["Options", "storage, imports, demand shifting"],
          ];
        },
      },
      "transmission and distribution": {
        e: "plot",
        q: "Why are power lines run at hundreds of kilovolts? See how voltage changes the energy lost as heat.",
        c: [
          ["P", "Power sent", 10, 1000, 10, 100, "MW"],
          ["R", "Line resistance", 1, 20, 0.5, 5, "Ω"],
          ["V", "Transmission voltage", 11, 765, 1, 132, "kV"],
        ],
        x: ["Voltage (kV)", 11, 765],
        y: ["Power lost (%)", 0, 50],
        f: (V, p) => Math.min(100, ((p.P * 1e6 * p.R) / (V * 1e3) ** 2) * 100),
        m: (p) => p.V,
        r: (p) => {
          const I = (p.P * 1e6) / (p.V * 1e3),
            L = (I * I * p.R) / 1e6;
          return [
            ["Current", ff(I, 0) + " A"],
            ["Power lost", ff(L, 2) + " MW"],
            ["Percentage lost", ff(Math.min(100, (L / p.P) * 100), 2) + "%"],
            ["Why high voltage", "loss ∝ I², and I = P ÷ V"],
          ];
        },
      },
      "electrical installation and wiring": {
        e: "plot",
        q: "Pick the right fuse for each appliance. What happens if the fuse rating is too high?",
        c: [
          ["P", "Appliance power", 100, 4000, 50, 1500, "W"],
          ["fz", "Fuse", "sel", ["3 A", "5 A", "13 A"], 2],
        ],
        x: ["Appliance power (W)", 0, 4000],
        y: ["Current at 230 V (A)", 0, 20],
        f: (P) => P / 230,
        m: (p) => p.P,
        hl: (p) => [[[3, 5, 13][p.fz], "fuse rating"]],
        r: (p) => {
          const I = p.P / 230,
            F = [3, 5, 13][p.fz];
          return [
            ["Current", ff(I, 2) + " A"],
            ["Fuse", F + " A"],
            [
              "Result",
              I > F
                ? "fuse blows"
                : F - I > 6
                  ? "works, but fuse too high to protect the cable"
                  : "correct choice",
            ],
            ["Best fuse", I <= 3 ? "3 A" : I <= 5 ? "5 A" : "13 A"],
          ];
        },
      },
      "renewable energy systems": {
        e: "plot",
        q: "Wind power rises with the cube of wind speed. How much more power does a gale give, and why do turbines shut down in storms?",
        c: [
          ["r", "Blade length", 5, 80, 1, 40, "m"],
          ["v", "Wind speed", 0, 25, 0.5, 10, "m/s"],
        ],
        x: ["Wind speed (m/s)", 0, 26],
        y: ["Power output (MW)", 0, null],
        f: (v, p) => {
          if (v < 3 || v > 25) return 0;
          const vv = Math.min(v, 12);
          return (0.5 * 1.225 * PI * p.r * p.r * vv ** 3 * 0.4) / 1e6;
        },
        m: (p) => p.v,
        r: (p) => {
          const v = p.v,
            P =
              v < 3 || v > 25
                ? 0
                : (0.5 * 1.225 * PI * p.r * p.r * Math.min(v, 12) ** 3 * 0.4) /
                  1e6;
          return [
            ["Power", ff(P, 2) + " MW"],
            ["Swept area", ff(PI * p.r * p.r, 0) + " m²"],
            ["Energy in a day at this speed", ff(P * 24, 1) + " MWh"],
            [
              "Status",
              v < 3
                ? "below cut-in speed"
                : v > 25
                  ? "shut down (storm)"
                  : v > 12
                    ? "at rated power"
                    : "generating",
            ],
          ];
        },
      },
    },
    "electronic-and-computer": {
      "analogue and digital electronics": {
        e: "plot",
        q: "An analogue-to-digital converter samples a signal. How do bit depth and sample rate change the copy?",
        c: [
          ["bits", "Bit depth", 1, 8, 1, 3, "bits"],
          ["fs", "Samples per cycle", 4, 64, 1, 16, ""],
        ],
        x: ["Time (one cycle)", 0, 1],
        y: ["Signal", -1.3, 1.3],
        tr: false,
        f: (t, p) => {
          const k = Math.floor(t * p.fs) / p.fs,
            L = 2 ** p.bits - 1;
          return [
            Math.sin(TAU * t),
            (Math.round(((Math.sin(TAU * k) + 1) / 2) * L) / L) * 2 - 1,
          ];
        },
        L: ["Analogue", "Digital"],
        r: (p) => [
          ["Levels", String(2 ** p.bits)],
          ["Resolution", ff(2 / (2 ** p.bits - 1), 3) + " of full scale"],
          ["Samples per cycle", String(p.fs)],
          ["Nyquist rule", "sample at more than twice the highest frequency"],
        ],
      },
      "microcontrollers and embedded systems": {
        e: "plot",
        q: "A microcontroller dims an LED by switching it on and off fast. How does the duty cycle set the average voltage?",
        c: [
          ["d", "Duty cycle", 0, 100, 1, 30, "%"],
          ["fr", "PWM frequency", 1, 10, 1, 2, "kHz"],
        ],
        x: ["Time (ms)", 0, 2],
        y: ["Voltage (V)", 0, 6],
        tr: false,
        f: (t, p) => [(t * p.fr) % 1 < p.d / 100 ? 5 : 0, (5 * p.d) / 100],
        L: ["PWM output", "Average"],
        dash: [0, 1],
        r: (p) => [
          ["Average voltage", ff((5 * p.d) / 100, 2) + " V"],
          ["Period", ff(1 / p.fr, 2) + " ms"],
          ["LED brightness", p.d + "%"],
          ["Also drives", "motor speed, servo position"],
        ],
      },
      "signal processing": {
        e: "plot",
        q: "A noisy signal goes through a low-pass filter. Where should the cut-off be to remove the noise but keep the signal?",
        c: [["fc", "Cut-off frequency", 1, 40, 0.5, 5, "Hz"]],
        x: ["Time (s)", 0, 1],
        y: ["Signal", -1.6, 1.6],
        tr: false,
        f: (t, p) => {
          const g = (f2) => 1 / Math.sqrt(1 + (f2 / p.fc) ** 2),
            ph = (f2) => -Math.atan(f2 / p.fc);
          return [
            Math.sin(TAU * 2 * t) + 0.4 * Math.sin(TAU * 25 * t),
            g(2) * Math.sin(TAU * 2 * t + ph(2)) +
              0.4 * g(25) * Math.sin(TAU * 25 * t + ph(25)),
          ];
        },
        L: ["Input (2 Hz + 25 Hz noise)", "Filtered output"],
        r: (p) => {
          const g = (f2) => 1 / Math.sqrt(1 + (f2 / p.fc) ** 2);
          return [
            ["Signal kept (2 Hz)", ff(g(2) * 100, 0) + "%"],
            ["Noise kept (25 Hz)", ff(g(25) * 100, 0) + "%"],
            ["Cut-off", p.fc + " Hz"],
            [
              "Trade-off",
              "lower cut-off removes more noise but delays the signal",
            ],
          ];
        },
      },
      "communication systems": {
        e: "plot",
        q: "Radio carries a message on a fast carrier wave. Compare amplitude and frequency modulation.",
        c: [
          [
            "ty",
            "Modulation",
            "sel",
            ["AM (amplitude modulation)", "FM (frequency modulation)"],
            0,
          ],
          ["fm", "Message frequency", 1, 5, 0.5, 2, "Hz"],
          ["dm", "Modulation depth", 0, 1, 0.05, 0.6, ""],
        ],
        x: ["Time (s)", 0, 1],
        y: ["Signal", -2, 2],
        tr: false,
        f: (t, p) => {
          const m = Math.sin(TAU * p.fm * t);
          return [
            p.ty
              ? Math.sin(TAU * 30 * t + p.dm * 8 * Math.sin(TAU * p.fm * t))
              : (1 + p.dm * m) * Math.sin(TAU * 30 * t),
            1.5 * m,
          ];
        },
        L: ["Transmitted signal", "Message"],
        dash: [0, 1],
        r: (p) => [
          ["Type", p.ty ? "FM: frequency changes" : "AM: amplitude changes"],
          ["Carrier", "30 Hz (scaled down)"],
          ["Message", p.fm + " Hz"],
          ["Noise resistance", p.ty ? "better" : "worse"],
        ],
      },
      "computer architecture": S(
        "Which part of a computer is each?",
        ["Processor (CPU)", "Memory", "Input / output"],
        [
          "arithmetic logic unit",
          "control unit",
          "registers",
          "program counter",
        ],
        ["RAM", "ROM", "hard drive storage"],
        ["keyboard", "display", "USB port"],
      ),
    },
    "civil-and-structural": {
      "structural analysis": {
        e: "plot",
        q: "Move a point load along a beam. Where is the bending moment greatest, and how do the support reactions change?",
        c: [
          ["P", "Point load", 1, 50, 1, 20, "kN"],
          ["L", "Span", 2, 12, 0.5, 6, "m"],
          ["a", "Load position from the left", 0.5, 11.5, 0.1, 2, "m"],
        ],
        x: (p) => ["Position (m)", 0, p.L],
        y: ["Bending moment (kN m)", 0, null],
        tr: false,
        f: (x, p) => {
          const a = Math.min(p.a, p.L - 0.01),
            RA = (p.P * (p.L - a)) / p.L,
            RB = (p.P * a) / p.L;
          return x < a ? RA * x : RB * (p.L - x);
        },
        vl: (p) => [[Math.min(p.a, p.L - 0.01), "load"]],
        r: (p) => {
          const a = Math.min(p.a, p.L - 0.01);
          return [
            ["Left reaction", ff((p.P * (p.L - a)) / p.L, 2) + " kN"],
            ["Right reaction", ff((p.P * a) / p.L, 2) + " kN"],
            ["Maximum moment", ff((p.P * a * (p.L - a)) / p.L, 2) + " kN m"],
            ["Worst position", "load at mid-span"],
          ];
        },
      },
      "concrete and steel design": {
        e: "plot",
        q: "Concrete is weak in tension, so steel bars carry it. How does adding steel raise the beam’s moment capacity?",
        c: [
          ["As", "Steel bar area", 100, 3000, 50, 800, "mm²"],
          ["d", "Effective depth", 200, 800, 10, 450, "mm"],
          ["b", "Beam width", 200, 500, 10, 300, "mm"],
        ],
        x: ["Steel area (mm²)", 100, 3000],
        y: ["Moment capacity (kN m)", 0, null],
        f: (As, p) => {
          const a = (As * 500) / (0.85 * 30 * p.b);
          return (As * 500 * (p.d - a / 2)) / 1e6;
        },
        m: (p) => p.As,
        r: (p) => {
          const a = (p.As * 500) / (0.85 * 30 * p.b);
          return [
            [
              "Moment capacity",
              ff((p.As * 500 * (p.d - a / 2)) / 1e6, 0) + " kN m",
            ],
            ["Compression zone depth", ff(a, 0) + " mm"],
            ["Check", a > 0.4 * p.d ? "over-reinforced: brittle" : "ductile"],
            ["Assumed", "30 MPa concrete, 500 MPa steel"],
          ];
        },
      },
      surveying: M(
        "geo",
        "height",
        "Measure a building’s height from the ground with a theodolite. How sensitive is the answer to the angle?",
      ),
      "soil mechanics and geotechnics": {
        e: "plot",
        q: "A new building squeezes water out of the ground beneath it. Why does clay settle for years while sand settles at once?",
        c: [
          ["soil", "Soil", "sel", ["Sand", "Silt", "Clay"], 2],
          ["S", "Final settlement", 10, 200, 5, 80, "mm"],
          ["t", "Time", 0, 10, 0.1, 2, "years"],
        ],
        x: ["Time (years)", 0, 10],
        y: ["Settlement (mm)", 0, null],
        f: (t, p) => p.S * (1 - Math.exp(-t / [0.02, 0.5, 3][p.soil])),
        m: (p) => p.t,
        r: (p) => {
          const tau = [0.02, 0.5, 3][p.soil];
          return [
            ["Settlement", ff(p.S * (1 - Math.exp(-p.t / tau)), 1) + " mm"],
            ["Complete", ff((1 - Math.exp(-p.t / tau)) * 100, 0) + "%"],
            ["90% settled after", ff(tau * Math.log(10), 2) + " years"],
            ["Why", "water drains slowly from fine clay"],
          ];
        },
      },
      "hydraulics and water engineering": {
        e: "ode",
        q: "Drain a tank through a pipe at the bottom. Why does it empty more slowly as the water level falls?",
        c: [
          ["h0", "Starting water depth", 0.5, 5, 0.1, 3, "m"],
          ["d", "Outlet diameter", 2, 10, 0.5, 5, "cm"],
          ["A", "Tank area", 1, 5, 0.5, 2, "m²"],
        ],
        v: [["Water depth (m)", (p) => p.h0]],
        d: (y, p) => [
          -((PI * (p.d / 200) ** 2) / p.A) *
            Math.sqrt(2 * 9.81 * Math.max(0, y[0])) *
            60,
        ],
        T: 60,
        tu: "min",
        y: ["Water depth (m)", 0, null],
        r: (y, p) => {
          const a = PI * (p.d / 200) ** 2;
          return [
            ["Depth", ff(y[0], 2) + " m"],
            [
              "Outflow now",
              ff(a * Math.sqrt(2 * 9.81 * Math.max(0, y[0])) * 1000, 2) +
                " L/s",
            ],
            [
              "Time to empty",
              ff(((p.A / a) * Math.sqrt((2 * p.h0) / 9.81)) / 60, 1) + " min",
            ],
            ["Torricelli’s law", "v = √(2gh)"],
          ];
        },
      },
      "transport and highway engineering": {
        e: "plot",
        q: "How far does a car travel before it stops? See how speed, reaction time and the road surface add up.",
        c: [
          ["rt", "Reaction time", 0.5, 2.5, 0.1, 1, "s"],
          [
            "rd",
            "Road surface",
            "sel",
            ["Dry (μ 0.8)", "Wet (μ 0.5)", "Icy (μ 0.1)"],
            0,
          ],
          ["v", "Speed", 10, 130, 5, 60, "km/h"],
        ],
        x: ["Speed (km/h)", 10, 130],
        y: ["Distance (m)", 0, null],
        f: (v, p) => {
          const u = v / 3.6,
            a = u * p.rt,
            b = (u * u) / (2 * [0.8, 0.5, 0.1][p.rd] * 9.81);
          return [a + b, a, b];
        },
        L: ["Stopping distance", "Thinking", "Braking"],
        m: (p) => p.v,
        r: (p) => {
          const u = p.v / 3.6,
            a = u * p.rt,
            b = (u * u) / (2 * [0.8, 0.5, 0.1][p.rd] * 9.81);
          return [
            ["Thinking distance", ff(a, 1) + " m"],
            ["Braking distance", ff(b, 1) + " m"],
            ["Stopping distance", ff(a + b, 1) + " m"],
            ["Double the speed", "braking distance × 4"],
          ];
        },
      },
      "construction management": S(
        "When in a construction project does each task happen?",
        ["Before construction", "During construction", "After handover"],
        [
          "site survey",
          "planning permission",
          "tendering",
          "health and safety plan",
        ],
        ["groundworks", "pouring concrete", "scaffold inspections"],
        [
          "snagging (fixing defects)",
          "as-built drawings",
          "maintenance schedule",
        ],
      ),
    },
    chemical: {
      "mass and energy balances": {
        e: "plot",
        q: "Two streams mix in a tank. What fraction of each gives the outlet concentration and temperature you need?",
        c: [
          ["c1", "Stream 1 concentration", 0, 100, 1, 80, "g/L"],
          ["c2", "Stream 2 concentration", 0, 100, 1, 10, "g/L"],
          ["T1", "Stream 1 temperature", 10, 90, 1, 70, "°C"],
          ["T2", "Stream 2 temperature", 10, 90, 1, 20, "°C"],
          ["fr", "Fraction from stream 1", 0, 1, 0.01, 0.4, ""],
        ],
        x: ["Fraction of flow from stream 1", 0, 1],
        y: ["Outlet value", 0, 100],
        f: (x, p) => [x * p.c1 + (1 - x) * p.c2, x * p.T1 + (1 - x) * p.T2],
        L: ["Concentration (g/L)", "Temperature (°C)"],
        m: (p) => p.fr,
        r: (p) => [
          [
            "Outlet concentration",
            ff(p.fr * p.c1 + (1 - p.fr) * p.c2, 1) + " g/L",
          ],
          [
            "Outlet temperature",
            ff(p.fr * p.T1 + (1 - p.fr) * p.T2, 1) + " °C",
          ],
          ["Mass balance", "in = out (steady state)"],
          ["Assumes", "equal heat capacities"],
        ],
      },
      "unit operations (distillation, filtration, heat exchangers)": {
        e: "plot",
        q: "In distillation the vapour is richer in the more volatile liquid. How does relative volatility set the number of stages needed?",
        c: [
          ["al", "Relative volatility α", 1, 10, 0.1, 2.5, ""],
          ["x", "Liquid mole fraction", 0, 1, 0.01, 0.4, ""],
        ],
        x: ["Mole fraction in liquid", 0, 1],
        y: ["Mole fraction in vapour", 0, 1],
        f: (x, p) => [(p.al * x) / (1 + (p.al - 1) * x), x],
        L: ["Equilibrium curve", "y = x"],
        dash: [0, 1],
        m: (p) => p.x,
        r: (p) => {
          const y = (p.al * p.x) / (1 + (p.al - 1) * p.x);
          return [
            ["Vapour mole fraction", ff(y, 3)],
            ["Enrichment", ff(y - p.x, 3)],
            [
              "Minimum stages for 95% purity",
              p.al > 1
                ? ff(Math.log((0.95 / 0.05) ** 2) / Math.log(p.al), 1)
                : "impossible",
            ],
            ["α = 1", "no separation by distillation"],
          ];
        },
      },
      "reaction engineering": {
        e: "ode",
        q: "A batch reactor turns A into the product B, which then breaks down to C. When should you stop to get the most B?",
        c: [
          ["k1", "k₁ (A → B)", 0.1, 2, 0.05, 0.5, "per min"],
          ["k2", "k₂ (B → C)", 0.05, 2, 0.05, 0.2, "per min"],
        ],
        v: [
          ["A", 1],
          ["B (wanted)", 0],
          ["C", 0],
        ],
        d: (y, p) => [-p.k1 * y[0], p.k1 * y[0] - p.k2 * y[1], p.k2 * y[1]],
        T: 20,
        tu: "min",
        y: ["Concentration (mol/L)", 0, 1.05],
        r: (y, p, t) => {
          const ts =
            Math.abs(p.k1 - p.k2) > 1e-9
              ? Math.log(p.k1 / p.k2) / (p.k1 - p.k2)
              : 1 / p.k1;
          return [
            ["A", ff(y[0], 3)],
            ["B", ff(y[1], 3)],
            ["Best time to stop", ff(ts, 1) + " min"],
            ["Time", ff(t, 1) + " min"],
          ];
        },
      },
      "process control": {
        e: "ode",
        q: "A proportional controller heats a tank. Why does it settle a little below the set point?",
        c: [
          ["Kp", "Controller gain Kp", 0.1, 10, 0.1, 2, ""],
          ["set", "Set point", 30, 90, 1, 60, "°C"],
        ],
        v: [["Tank temperature (°C)", 20]],
        d: (y, p) => {
          const Q = Math.max(0, Math.min(30, p.Kp * (p.set - y[0])));
          return [0.1 * Q - 0.05 * (y[0] - 20)];
        },
        T: 60,
        tu: "min",
        y: ["Temperature (°C)", 0, 100],
        hl: (p) => [[p.set, "set point"]],
        r: (y, p) => [
          ["Temperature", ff(y[0], 1) + " °C"],
          ["Error", ff(p.set - y[0], 1) + " °C"],
          [
            "Heater power",
            ff(Math.max(0, Math.min(30, p.Kp * (p.set - y[0]))), 1) + " kW",
          ],
          [
            "Steady-state offset",
            ff(((p.set - 20) * 0.05) / (0.05 + 0.1 * p.Kp), 1) +
              " °C (P-only control)",
          ],
        ],
      },
      "plant design": S(
        "Which kind of equipment is each?",
        ["Reactor", "Separator", "Heat exchanger", "Pump"],
        ["continuous stirred tank", "packed-bed reactor"],
        ["distillation column", "cyclone"],
        ["shell-and-tube exchanger", "plate cooler"],
        ["centrifugal pump", "positive-displacement pump"],
      ),
    },
    "control-and-mechatronics": {
      "control systems": {
        e: "plot",
        q: "Give a system a step input. How does the damping ratio decide whether it overshoots, oscillates or creeps?",
        c: [
          ["z", "Damping ratio ζ", 0.05, 2, 0.05, 0.3, ""],
          ["wn", "Natural frequency ωn", 0.5, 5, 0.1, 2, "rad/s"],
        ],
        x: ["Time (s)", 0, 15],
        y: ["Output", 0, 2],
        tr: false,
        f: (t, p) => step(t, Math.round(p.z * 100) / 100, p.wn),
        hl: () => [[1, "target"]],
        r: (p) => {
          const z = p.z;
          return [
            [
              "Type",
              z < 1
                ? "underdamped (overshoots)"
                : z === 1
                  ? "critically damped"
                  : "overdamped (slow)",
            ],
            [
              "Overshoot",
              z < 1
                ? ff(100 * Math.exp((-z * PI) / Math.sqrt(1 - z * z)), 1) + "%"
                : "none",
            ],
            ["Settling time", ff(4 / (z * p.wn), 2) + " s"],
            ["Best compromise", "ζ ≈ 0.7"],
          ];
        },
      },
      "pid control": {
        e: "ode",
        q: "Tune a PID controller to move a motor to position 1. What does each of P, I and D do?",
        c: [
          ["Kp", "Kp (proportional)", 0, 10, 0.1, 2, ""],
          ["Ki", "Ki (integral)", 0, 5, 0.1, 0.5, ""],
          ["Kd", "Kd (derivative)", 0, 5, 0.1, 0.5, ""],
        ],
        v: [
          ["Position", 0],
          ["Velocity", 0, 0],
          ["Integral of error", 0, 0],
        ],
        neg: true,
        d: (y, p) => {
          const e = 1 - y[0],
            u = p.Kp * e + p.Ki * y[2] - p.Kd * y[1];
          return [y[1], u - 0.5 * y[1], e];
        },
        T: 20,
        y: ["Position", -0.2, 2],
        hl: () => [[1, "set point"]],
        r: (y, p, t, s) => {
          const mx = Math.max(...s.h.map((r) => r[1]));
          return [
            ["Position", ff(y[0], 3)],
            ["Overshoot", ff(Math.max(0, mx - 1) * 100, 1) + "%"],
            ["Error", ff(1 - y[0], 3)],
            ["P · I · D", "react now · remove offset · damp"],
          ];
        },
      },
      "sensors and actuators": {
        e: "plot",
        q: "A servo turns to an angle set by the length of a control pulse. What pulse gives 90°?",
        c: [["pw", "Pulse width", 0.5, 2.5, 0.01, 1.5, "ms"]],
        x: ["Pulse width (ms)", 0.5, 2.5],
        y: ["Servo angle (°)", 0, 180],
        f: (w) => Math.max(0, Math.min(180, ((w - 0.5) / 2) * 180)),
        m: (p) => p.pw,
        ex: (x, b, p, K) => {
          const cx = b.R - 60,
            cy = b.T + 60,
            a =
              Math.PI -
              (Math.max(0, Math.min(180, ((p.pw - 0.5) / 2) * 180)) * Math.PI) /
                180;
          x.beginPath();
          x.arc(cx, cy, 40, Math.PI, 0);
          x.strokeStyle = K.line;
          x.lineWidth = 2;
          x.stroke();
          OB.H.line(
            x,
            [
              [cx, cy],
              [cx + 38 * Math.cos(a), cy - 38 * Math.sin(a)],
            ],
            K.cor,
            5,
          );
          OB.H.dot(x, cx, cy, 6, K.ink);
        },
        r: (p) => [
          [
            "Angle",
            ff(Math.max(0, Math.min(180, ((p.pw - 0.5) / 2) * 180)), 0) + "°",
          ],
          ["Pulse repeats", "every 20 ms (50 Hz)"],
          ["Sensor feedback", "a potentiometer inside measures the angle"],
          ["Range", "0.5 ms → 0°, 2.5 ms → 180°"],
        ],
      },
      robotics: M(
        "vec",
        "arm",
        "Set the joint angles of a two-link robot arm. Where does the gripper end up, and can it reach every point?",
      ),
      "automation and plcs": M(
        "logic",
        "plc",
        "Press Start, then release it. Why does the motor keep running, and what stops it?",
      ),
    },
    "other-branches": {
      aerospace: {
        e: "plot",
        q: "Tilt the wing. Why does lift rise with angle of attack until the wing suddenly stalls?",
        c: [
          ["v", "Air speed", 20, 300, 5, 80, "m/s"],
          ["S", "Wing area", 10, 500, 5, 120, "m²"],
          ["a", "Angle of attack", -4, 20, 0.5, 6, "°"],
        ],
        x: ["Angle of attack (°)", -4, 20],
        y: ["Lift (kN)", 0, null],
        f: (a, p) => {
          const CL =
            a <= 15 ? 0.1 * (a + 2) : Math.max(0.3, 1.7 - 0.15 * (a - 15));
          return Math.max(0, (0.5 * 1.225 * p.v * p.v * p.S * CL) / 1000);
        },
        m: (p) => p.a,
        r: (p) => {
          const CL =
              p.a <= 15
                ? 0.1 * (p.a + 2)
                : Math.max(0.3, 1.7 - 0.15 * (p.a - 15)),
            L = Math.max(0, (0.5 * 1.225 * p.v * p.v * p.S * CL) / 1000);
          return [
            ["Lift", ff(L, 0) + " kN"],
            ["Mass it can support", ff(L / 9.81, 1) + " tonnes"],
            ["Lift coefficient", ff(CL, 2)],
            ["Stalled?", p.a > 15 ? "yes: airflow has separated" : "no"],
          ];
        },
      },
      biomedical: {
        e: "plot",
        q: "Read an ECG trace. How do you get the heart rate from the gap between R peaks?",
        c: [["hr", "Heart rate", 40, 180, 1, 72, "bpm"]],
        x: ["Time (s)", 0, 4],
        y: ["Voltage (mV)", -0.5, 1.6],
        tr: false,
        f: (t, p) => {
          const T = 60 / p.hr,
            g = (c, a, w) => {
              let s = 0;
              for (let k = -1; k < 6; k++) {
                const x = t - k * T - c;
                s += a * Math.exp(-(x * x) / (2 * w * w));
              }
              return s;
            };
          return (
            g(0.1, 0.15, 0.025) +
            g(0.2, -0.1, 0.01) +
            g(0.22, 1.2, 0.012) +
            g(0.245, -0.25, 0.012) +
            g(0.45, 0.3, 0.05)
          );
        },
        r: (p) => [
          ["Heart rate", p.hr + " bpm"],
          ["R-R interval", ff(60 / p.hr, 2) + " s"],
          [
            "Rhythm",
            p.hr < 60
              ? "bradycardia (slow)"
              : p.hr > 100
                ? "tachycardia (fast)"
                : "normal resting",
          ],
          ["Waves", "P (atria), QRS (ventricles), T (recovery)"],
        ],
      },
      environmental: {
        e: "ode",
        q: "Sewage in a river uses up oxygen as bacteria break it down. How far downstream does oxygen sink to its lowest?",
        c: [
          ["L0", "Pollution load (BOD)", 2, 30, 1, 12, "mg/L"],
          ["k1", "Breakdown rate", 0.1, 0.6, 0.02, 0.3, "per day"],
          ["k2", "Re-aeration rate", 0.1, 1, 0.02, 0.5, "per day"],
        ],
        v: [
          ["BOD remaining (mg/L)", (p) => p.L0],
          ["Oxygen deficit (mg/L)", 0],
        ],
        d: (y, p) => [-p.k1 * y[0], p.k1 * y[0] - p.k2 * y[1]],
        T: 20,
        tu: "days downstream",
        y: ["mg/L", 0, null],
        r: (y, p, t, s) => {
          const md = Math.max(...s.h.map((r) => r[2]));
          return [
            ["Dissolved oxygen", ff(9 - y[1], 2) + " mg/L"],
            ["Lowest oxygen so far", ff(9 - md, 2) + " mg/L"],
            ["Fish", 9 - md < 5 ? "stressed (below 5 mg/L)" : "safe"],
            ["Model", "Streeter-Phelps oxygen sag"],
          ];
        },
      },
      "mining and metallurgy": {
        e: "plot",
        q: "Froth flotation floats valuable mineral off crushed ore. How do grind size and time change how much you recover?",
        c: [
          [
            "g",
            "Grind size",
            "sel",
            ["Coarse (200 μm)", "Medium (100 μm)", "Fine (50 μm)"],
            1,
          ],
          ["t", "Flotation time", 0, 20, 0.5, 6, "min"],
        ],
        x: ["Flotation time (min)", 0, 20],
        y: ["Metal recovered (%)", 0, 100],
        f: (t, p) =>
          [80, 92, 95][p.g] * (1 - Math.exp(-[0.15, 0.35, 0.5][p.g] * t)),
        m: (p) => p.t,
        r: (p) => [
          [
            "Recovery",
            ff(
              [80, 92, 95][p.g] * (1 - Math.exp(-[0.15, 0.35, 0.5][p.g] * p.t)),
              1,
            ) + "%",
          ],
          ["Maximum possible", [80, 92, 95][p.g] + "%"],
          ["Finer grinding", "frees more mineral but costs more energy"],
          ["Model", "first-order flotation"],
        ],
      },
      "industrial engineering": M(
        "prob",
        "qc",
        "Watch the control chart as the machine drifts. When should you stop the line?",
      ),
      "software engineering": M(
        "logic",
        "sort",
        "Compare algorithms on the same data. Why does the choice of algorithm matter more as the input grows?",
      ),
    },
  });
})();
