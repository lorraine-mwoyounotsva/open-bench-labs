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
