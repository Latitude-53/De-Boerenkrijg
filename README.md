# De Boerenkrijg (1900) — Digital Reconstruction & Computational History Lab

> **Цифровая реконструкция и вычислительно-историческая лаборатория нидерландской настольной игры 1900 года *«De Boerenkrijg. Nieuw interessant Kinderspel»***  
> *Author: M. Visser (Schagen) · Publisher: J. J. Grewer, Govert Flinckstraat 255, Amsterdam · Lithography: Breitkopf & Härtel, Leipzig (March 1900, price 10 cents)*

A trilingual (**RU / ENG / NL**) Digital Humanities web application combining a playable, mathematically exact `{8/3}` octagram reconstruction of the 1900 Dutch Boer War strategy game with a deterministic **Web Worker Monte Carlo Laboratory** for testing historical rule ambiguities.

---

## Historical Context & Archival Provenance

Published in Amsterdam in March 1900 during the Second Boer War, *De Boerenkrijg* ("The Boer War: A New Interesting Children's Game") models the asymmetric confrontation between **Transvalers (Boers)** starting inside the inner green fortress circle (`1, 2, 3, 4`) and **English (British)** forces besieging from the outer red circle (`A, B, C, D`).

- **Board Lithograph (1900):** Rijksmuseum Amsterdam, object [`RP-P-OB-201.503`](https://www.rijksmuseum.nl/nl/collectie/RP-P-OB-201.503) — Public Domain (`CC0 1.0`).
- **Museum Specimen & Catalog Record:** Vlaamse Spellenlab / Erasmushogeschool Brussel, [`Speldatabase #45072`](https://www.spellenlab.be/speldatabase/45072?name=Boer&sort=oudste-eerst&page=2).
- **Authorship Verification:** *Schager Courant*, 15 March 1900 (attributing the invention to M. Visser of Schagen at 10 cents).

---

## Mathematical Model & Game Engine

The playable board (`src/engine/graph.ts`, `src/engine/rules.ts`) is reconstructed **1:1 analytically** without paper distortion:

- **48 Vertices** on **4 Concentric Circles**:
  - `R0 = 1.00` (Red outer ring, `A, B, C, D` — British start)
  - `R1 = 0.78` (Blue ring)
  - `R2 = 0.58` (Orange ring)
  - `R3 = √2 − 1 ≈ 0.4142` (Green inner ring, `1, 2, 3, 4` — Boer start)
- **8 Straight Chords (`{8/3}` octagram)** splitting symmetrically into **16 Radial Corridors (*"Kopjes"*)** of 4 vertices each (one vertex per circle).
- **Deterministic Rules & Bots (`src/engine/bots.ts`):**
  - **No captures:** Jumping over an enemy piece on a circle leaves it intact (*"Geen der spelers verliest ooit een stuk"*).
  - **Victory:** First player to align all 4 pieces on any of the 16 radial corridors (or leave the opponent with no legal moves).
  - **3-Ply Alpha-Beta Minimax (`Tactical`)**, `Greedy`, and `Random` bots backed by a flat `Int8Array(48)` representation and `Mulberry32` PRNG (`seed_i = (baseSeed + i * 7919) >>> 0`).

---

## Application Structure (4 Halls)

1. **`01 Play` (`PlayHall.tsx` & `BoardSVG.tsx`)** — Interactive 16:9 viewport-fitted table supporting *Human vs Bot*, *2 Players*, and *Bot vs Bot* (`1× / 3× / 10×`), smooth SVG piece physics, arc leap animations, threat corridor (`3/4`) highlights, and switcher between **Clean** mathematical plate and **Historical (1900)** lithograph artwork.
2. **`02 Rules & Source` (`SourceHall.tsx`)** — Diplomatic transcription of the 1900 Dutch *Verklaring*, scientific translations (RU / ENG / NL), zoomable high-resolution archival plates, and bibliographic citations.
3. **`03 Laboratory` (`LabHall.tsx` & `LabCharts.tsx`)** — Background `Web Worker` (`src/worker/labWorker.ts`) executing four paired and single-arm Monte Carlo protocols (`Exp I–IV`) up to `n = 2000`, displaying:
   - Wilson 95% Confidence Intervals & `H₀: p₀ = 0.50` verdict
   - Paired Common-Random-Numbers comparisons (`Δ ± 1.96·s/√n`) testing first-turn bias and the historical rule fork (`free2` vs `enemyOnly2`)
   - Interactive Convergence Ribbon `p̂(k)`, Galton Duration-Outcome Chart, and 16-Kopjes distribution
   - JSON & CSV export/import with deduplicating run registry
4. **`04 Methodology` (`MethodologyHall.tsx`)** — Complete mathematical documentation (9 sections covering PRNG determinism, Wilson CI, paired deltas, and model boundaries).

---

## Local Development & Testing

**Prerequisites:** Node.js `>= 20` and npm.

```bash
# 1. Install dependencies
npm install

# 2. Run TypeScript check and deterministic engine/statistics unit tests
npm run lint
npm test

# 3. Start local dev server on http://localhost:3000
npm run dev

# 4. Build static production bundle into dist/
npm run build
```

---

## Deploying to GitHub Pages

This repository is pre-configured for zero-config **GitHub Pages** hosting:
- `vite.config.ts` sets `base: './'` and all archival image paths use `import.meta.env.BASE_URL`, so the built site works seamlessly under both root domains and repository subpaths (`https://<username>.github.io/<repo>/`).
- `.github/workflows/deploy.yml` runs `npm run lint`, `npm test`, `npm run build`, and deploys `dist/` automatically on every push to `main`.

**To enable GitHub Pages on your repository:**
1. Push this repository to GitHub (`main` branch).
2. Open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Wait ~1 minute for the **Deploy to GitHub Pages** workflow to finish — your live reconstruction will open cleanly at `https://<username>.github.io/<repo>/`.

---

## License

Code is released under the [MIT License](LICENSE). Archival lithograph scans of *De Boerenkrijg* (1900, Rijksmuseum `RP-P-OB-201.503`) are in the Public Domain (`CC0 1.0`).
