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
