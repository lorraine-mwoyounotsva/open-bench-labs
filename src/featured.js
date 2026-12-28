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
