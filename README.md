# Open Bench Labs: free virtual science labs

A static website with 354 interactive simulations across physics, chemistry, biology, mathematics and engineering. Every subject, topic and lab has its own page. The site is free to use.

## What's in this folder

```
build.js            ← generates the whole site; CONFIG at the top
src/
  curriculum.txt    ← subjects, topics and subtopics (one topic per line)
  engines1.js       ← simulation engines: graphs, ODEs, sorting, probability, number, logic, geometry, vectors
  engines2.js       ← particles, mechanics, optics, waves, fields, orbits, atoms, circuits, genetics
  interact.js       ← drag, tap and hover interactions for every engine
  featured.js       ← the nine flagship simulations
  labs-*.js         ← one file per subject: the question, controls and content for every lab
  app.js            ← browser runtime (lab pages, thumbnails, search, contact form)
  site.css          ← all styles
dist/               ← the finished website, ready to upload
```

## 1. Set your details

Open `build.js` and edit `CONFIG`:

- `url`: your live domain, e.g. `https://www.openbench.org`. It's used for canonical links and the sitemap.
- `email`: shown on the contact and privacy pages.
- `formspree`: optional. Create a free form at formspree.io and paste its URL to make the contact form work.

Then rebuild:

```
node build.js
```

You need Node 16 or newer. There are no npm packages to install.

## 2. Upload

Upload everything inside `dist/` to any static host: cPanel `public_html`, Netlify, Cloudflare Pages, Vercel or GitHub Pages. Keep the folder structure as it is. `robots.txt` and `sitemap.xml` must sit at the root of the domain.

## Editing content

- **Change a lab's question or controls:** edit its entry in the matching `src/labs-<subject>.js`, then run `node build.js`.
- **Add a subtopic:** add it to `src/curriculum.txt`, add a lab entry under the same topic in `src/labs-<subject>.js`, then rebuild. The build stops and lists any subtopic that has no lab.
- **Change the look:** edit `src/site.css`.

## Build-your-own labs and the heart (added Nov 2026)

- `src/builders.js` (engine `build`):
  - `circuit`: a breadboard circuit builder with cells, bulbs, resistors, switches, ammeters and voltmeters. It is solved by nodal analysis. Each cell has an internal resistance of 0.05 Ω, bulbs blow above about 2.2× their rated power, and short circuits are flagged.
  - `circle`: a circle-theorem builder with points, chords, radii and tangents. It measures every angle and names the theorem that applies.
- `src/heart.js` (engine `heart`) has these modes:
  - `pump`: a beating heart with timed valves and heart sounds.
  - `cycle`: the Wiggers diagram.
  - `output`: heart rate, stroke volume and cardiac output.
  - `ecg`: the conduction system and rhythms.
  - `cad`: coronary narrowing, using a simplified Poiseuille flow model.
  - `label`: label the parts of the heart.
- Every slider now has a box beside it for typing an exact value from a question paper.
- Lab canvases are tinted by subject colour (`TINT` in app.js).
- Simplifications: the heart pressures, volumes and timings are textbook-typical values for a resting adult. The coronary model is a teaching model, not a clinical one. Circuit bulbs are treated as fixed resistors, so their filament heating is ignored.

## Realism pass (Nov 2026)

- Heart (`src/heart.js`):
  - The inside view is an anatomical cut-away: one muscular heart wall with an apex and a thick left ventricle, ridged inner walls, papillary muscles, chordae tendineae, real leaflets and cusps, tube-shaded great vessels, and fat in the groove around the cut coronary arteries.
  - The outside view adds the coronary arteries, coronary veins, auricles and epicardial fat.
  - There is a "True colour" blood option.
- Shared materials live in `src/engines1.js` (exposed on `OB.H`):
  - `sphere`, `shadow`, `block`, `woodFill`, `floor`, `metalRect`, `coil`, `brass`, `liquid` (with a meniscus), `glass`, `beam`, `tone`.
  - Any `dot` of radius 4.5 or more is drawn as a shaded sphere, and any `line` 5 px or wider as a rounded rod. These upgrades apply to engines from `engines2.js` onwards; the math engines keep their flat style.
- Scenes are set per engine in `OB.make`:
  - mechanics, particles, fields, waves, atoms and cells use a lab backdrop (`lab`)
  - optics uses a dark breadboard bench with glowing rays (`optics`)
  - orbits use a starfield with a glowing sun and lit planets (`space`)
- The featured labs got real apparatus:
  - a brass pendulum bob on a steel clamp
  - a cannon outdoors with sky and grass
  - a real battery cell, a colour-banded resistor and a glass bulb
  - a glass burette and retort stand, a conical flask on a white tile, and phenolphthalein pink
  - a steel piston and cylinder
  - steel and brass gears

## Editing any value (Nov 2026)

- **On the diagram.** Double-click a number drawn on a lab (or double-tap it on a touchscreen) to type a new value.
  - The `txt()` helpers record where every label is drawn in `OB.H.rec`.
  - `matchCtl()` in `app.js` links the label to its setting by number and unit.
- **Readouts.** A readout that shows a setting is underlined, and clicking it lets you edit it. `matchRead()` requires the readout to share the setting's name as well as its value.
- **Typed values beyond the slider.** Typed numbers may go past the slider range, within the limits set by `hard()`:
  - Other numbers can go to about four times the slider maximum.
  - Angles stop at 90°, 180° or 360°, percentages at 100% and pH at 0-14; unitless 0-1 settings stay within 0-1 (friction up to 1.5).
  - A control can set its own limits as an 8th element, `[lo, hi]`.
  - Every setting on every lab is tested at both limits.
- **New settings in the heart labs:**
  - pump and cycle: systolic and diastolic pressure, end-diastolic and end-systolic volume
  - output: resting heart rate and stroke volume
  - ECG: heart rate and PR interval; the rhythm name follows the values
- **Circle builder.** You can type the exact angle of the selected point.

## Responsive layout (Nov 2026)

- Tested at 320, 375, 414, 768, 1024, 1440 and 1920 px, and on phones held sideways. Nothing is wider than the screen, and all 354 labs were swept at phone size with no errors.
- Below 900 px the subject links collapse behind a Menu button (inline toggle in `build.js`, so it works without app.js).
- Touch screens get 44 px tap targets, and form fields use 16 px text so iOS doesn't zoom in when you tap them.
- The lab diagram is sticky on desktop and stays at a usable height on phones held sideways. Large screens (1600 px and up) get wider content and a bigger diagram.
- Builder toolbars fall back to 3 rows on very narrow phones.

## Free use and legal pages (Dec 2026)

Open Bench Labs is free for everyone, with no accounts and no payments. It is aimed at students in schools that do not have access to a laboratory. The site has no pricing, checkout or refund pages.

- `terms.html`: Terms & Conditions for a free service
- `privacy.html`: Privacy Policy covering the contact form, hosting and Google Fonts
- Both are linked from the Legal column in every footer and from the phone menu.
