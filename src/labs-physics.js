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
