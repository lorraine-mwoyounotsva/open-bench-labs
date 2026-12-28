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
