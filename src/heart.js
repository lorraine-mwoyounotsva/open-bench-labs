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
