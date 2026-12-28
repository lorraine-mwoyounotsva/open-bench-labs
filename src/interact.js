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
