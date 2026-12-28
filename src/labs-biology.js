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
