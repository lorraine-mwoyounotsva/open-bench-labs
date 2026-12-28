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
