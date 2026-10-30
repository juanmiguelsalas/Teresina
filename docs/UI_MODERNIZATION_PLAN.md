# UI Modernization Plan

> Modernize the M1 lab's styling into a 2026-caliber design system without
> repainting the game: the §10.2 palette stays closed, §10.1 stays
> painted-not-photoreal, and the UI stays neutral of era grading (§10.3).
>
> **Status: complete (2026-09-30).** All nine phases shipped. The ledger below
> records what each phase shipped and how it was verified; one follow-up from
> phase 8's done-when stays open — see "Open follow-ups".

## Ground rules

1. **Palette is closed.** Every colour derives from the 12 §10.2 colours.
   `content/art/palette.json` says nothing else may hard-code a hex; the CSS
   already had one such bug (fixed 2026-09-30). No new hues anywhere.
2. **The guide stays the source of truth.** Ideas that bend §10/§12 (elevation,
   iconography, texture) land together with a short guide amendment.
3. **Tokens before themes, themes before decoration.** Order is dependency
   order so each phase is a small diff on top of the last.
4. **Every phase ships green** through the existing gates:
   `npm run lint` (eslint + prettier) and `npx tsc --noEmit`.

| Phase | Idea  | Name                                              | Size | Depends on |
| ----- | ----- | ------------------------------------------------- | ---- | ---------- |
| 0     | —     | Review surface: styleguide page + guide amendment | M    | —          |
| 1     | 1     | Semantic token layer                              | M    | 0          |
| 2     | 2     | Night-watch dark theme                            | S    | 1          |
| 3     | 4     | Fluid type scale + variable fonts                 | M    | 1          |
| 4     | 7 + 5 | Modern platform + container queries               | M    | 1          |
| 5     | 3 + 9 | Elevation + textured surfaces                     | M    | 1–4        |
| 6     | 6     | Motion system                                     | M    | 5          |
| 7     | 8     | Iconography + data-viz                            | L    | 1          |
| 8     | 10    | Accessibility hardening                           | M    | all        |

---

## Phase 0 — Review surface (styleguide + guide amendment)

**Goal.** Make restyling reviewable in one place and make the guide authorize
what follows.

- New `src/ui/StyleguidePage.tsx`: renders every lab component (panels, blocks,
  forecast cards face-up/down, deck, facts, sale rows, factions, matrix, log)
  with fixture data side by side, plus swatch and type-scale sections.
- Wire as a second Vite entry (`styleguide.html`) in `vite.config.ts`; `npm run
dev` keeps serving the game at `/`.
- New `docs/UI_REFRESH.md`: 10-line amendment to §10/§12 authorizing elevation,
  iconography and textured surfaces; pointer added from `TERESINA_DESIGN_GUIDE.md`.

**Done when.** `/styleguide.html` shows every component in both light and dark
mock states; `npm run build` handles both entries.

## Phase 1 — Semantic token layer

**Goal.** One indirection between the closed palette and every consumer, so
phases 2–8 become token edits.

- `:root` keeps the 9 raw `--ochre`-style variables, gains semantic tokens:
  `--surface`, `--surface-raised`, `--ink`, `--ink-muted`, `--accent`,
  `--accent-ink`, `--line`, `--line-strong`, `--night`, `--focus`.
- All ~10 inline `color-mix()` tints move into derived tokens defined once.
- Components consume only semantic tokens; a grep must find zero raw hexes and
  zero `color-mix` outside the token block in `src/styles.css`.
- Optional guard: extend a `tools/` validator to fail on hard-coded hexes in the
  stylesheet (the CI palette guard idea).

**Done when.** Visual output is pixel-identical (styleguide diff), gates pass.

## Phase 2 — Night-watch dark theme

**Goal.** Dark mode as §5.1 night at sea, inside the closed palette.

- `[data-theme="night"]` overrides semantic tokens only: deep `--sail-blue`
  surfaces, `--salt-white` ink, ochre accents, night panel tint reused for the
  page background.
- `color-scheme: light dark` + `prefers-color-scheme` default; manual toggle on
  the styleguide and the lab header; choice persisted to `localStorage`.
- Contrast check ≥ 4.5:1 for body text in both themes.

**Done when.** Toggle flips every component correctly on the styleguide;
system preference respected without JS.

## Phase 3 — Fluid type scale + variable fonts

**Goal.** Replace ~15 ad-hoc font sizes with a named scale; kill faux bold.

- Tokens `--text-xs` … `--text-2xl` as `clamp()` steps; map every `font-size`
  in `src/styles.css` onto them.
- Self-host variable fonts via `@font-face` (`assets/fonts/` already has EB
  Garamond's variable TTF; fetch the rest through `tools/art/fetch-fonts.ts`),
  dropping the render-blocking Google Fonts `<link>` from `index.html` once
  parity is verified. Weight 600 then exists natively (faux-bold fix from the
  2026-09-30 audit becomes permanent).
- `text-wrap: balance` on headings; default `font-variant-numeric: tabular-nums`
  for numeric columns.

**Done when.** No bare `em` font sizes; fonts load offline; §12.4's 100–150%
text-size test still passes.

## Phase 4 — Modern platform + container queries

**Goal.** Use the 2026 platform; make panels self-responsive.

- Native CSS nesting throughout (adopt incrementally as rules are touched).
- `:has()` state hooks (e.g., day panel tinted when a night block exists).
- `accent-color` for checkboxes; `@property`-registered custom properties where
  animation needs them (used again in phase 6).
- Convert the two ≤48rem media queries to container queries
  (`container-type: inline-size` on `.panel`; reflow `.log-row`, `.sale-row`,
  `.faction` by their own width).

**Done when.** Styleguide shows a log panel reflowing at half page width.

## Phase 5 — Elevation + textured surfaces

**Goal.** The visible "this is 2026" step: depth instead of outlines.

- Tokens `--radius-*`, `--shadow-*` (layered soft shadows), panel surfaces go
  translucent with `backdrop-filter: blur()` over the world layer.
- Borders demote from structure to accent; `--line` becomes hairline.
- Subtle SVG-turbulence paper grain + faint time-of-day grade on the page
  background only — never over panels (keeps §10.3's UI-neutrality).
- **Requires the phase-0 guide amendment.**

**Done when.** Styleguide before/after screenshots reviewed; borders carry no
layout weight.

## Phase 6 — Motion system

**Goal.** One motion vocabulary, §10.7-compliant.

- Tokens `--dur-fast/-med/-slow`, `--ease-out-soft`; every transition uses them.
- 300 ms 3D flip for weather-card reveals; staggered fade-up for log rows;
  tension track fills with ease (`@property` from phase 4); hover lifts riding
  phase-5 elevation.
- The existing `prefers-reduced-motion` block becomes the single kill switch;
  every new animation must be silenced by it.

**Done when.** Reduced-motion audit: zero animations fire under emulation.

## Phase 7 — Iconography + data-viz

**Goal.** Scannability without leaving the palette.

- Add a single-weight stroke icon set (Lucide, tree-shaken): anchor, sail,
  storm, coins, wind, moon — replacing text-only markers like the night ☾.
- Small inline-SVG instruments from the same palette: wind compass rose,
  tension arc gauge, bank-health spark bars.
- **Requires the phase-0 guide amendment.**

**Done when.** No third font or emoji placeholders; instruments read correctly
in both themes on the styleguide.

## Phase 8 — Accessibility hardening

**Goal.** Ship §12.4's wishlist as features.

- Dyslexia-friendly font switch (logbook hands → body font) as a real toggle.
- `forced-colors` / high-contrast support; density toggle (comfortable/compact)
  via spacing tokens; `aria-live="polite"` on the log; ≥ 44px hit targets.
- Final pass: keyboard-only walkthrough, axe scan, both themes, reduced motion.

**Done when.** §12.4's four bullets are each demonstrably true on the
styleguide.

---

## Completion ledger (2026-09-30)

One line per phase: what shipped, and the verification that closed it.

- **Phase 0 — done.** `styleguide.html` + `src/ui/StyleguidePage.tsx` render
  every lab panel on a real fixture day (seed `bora`, chosen because it plays
  through to the market with ten crates to sell — the first seed tried ended
  stranded, and SalePanel has to be reviewable); `docs/UI_REFRESH.md` written
  and pointed to from the guide. Verified: both Vite entries build, DOM probes
  count every component, day/night screenshots reviewed.
- **Phase 1 — done.** Two-tier `:root`: the 9 raw §10.2 variables, then
  semantic tokens (`--surface`, `--ink`, `--ink-soft`, `--paper`, `--line`,
  `--accent*`, `--info`, `--warn`, `--focus`, `--night-*`); all 8 inline
  `color-mix()` tints defined once. Grep gates: zero `color-mix` and zero raw
  palette vars outside the token block. Zero visual change proven by
  computed-style probes against a pre-refactor reference, with two disclosed
  normalizations (20% hairlines → `--line` 18%; literal `white` → `--paper`).
- **Phase 2 — done.** `[data-theme='night']` overrides the semantic tier only,
  with `color-scheme` for native controls; `useTheme` (auto/night/day) +
  toggle + pre-paint bootstrap in both entries so a dark preference never
  flashes light. Verified live: cycle, localStorage persistence, OS-follow in
  auto; contrast ≥ 4.5:1 everywhere probed (12.0–17.2:1 body; `.block-now`
  needed the new `--accent-ink` token, 6.1:1).
- **Phase 3 — done.** Eight `clamp()` type steps (`--text-2xs`…`--text-3xl`);
  fonts self-hosted via `src/fonts.css`, `fetch-fonts.ts` extended with IM
  Fell Italic, EB Garamond Italic and Kalam Bold (9 faces, all OFL-audited in
  `LICENSES.json`), Google Fonts links removed. Verified: zero external font
  requests, real 600/700/italics via `document.fonts.check`, §12.4's 100–150%
  scaling preserved (intra-component `em` labels kept by design — the deck's
  geometry is built on them). One test updated: the font-licence count is now 9. Open trade-off: the upstream TTFs are heavy; subset to woff2 before the
  game bundle ships them.
- **Phase 4 — done.** `.panel` is a size container; the three ≤48rem viewport
  media queries are one nested `@container panel (width < 48rem)` block.
  Plus `:has()` (a panel holding night blocks washes toward the water),
  `accent-color` on the checkboxes, `text-wrap: balance/pretty`. Verified:
  reflow fires from panel width, not window width (the old query left the log
  cramped at panel widths where it did not fit; the container query does
  not), and each feature's computed style probed.
- **Phase 5 — done.** Radius/shadow/grain/grade tokens; panels translucent
  with `backdrop-filter`; borders demoted to hairlines; SVG-turbulence grain
  - time-of-day grade on the page background only. The styleguide review
    caught two defects that are now fixes: the milestone pill rebuilt as a
    paper chip (5.6:1 day, 6.6:1 night) and `--ink-soft` darkened until it
    clears 4.5:1 (4.97:1 — a pre-existing gap the amendment's floor forbids).
    `prefers-reduced-transparency` gets opaque surfaces, no blur/shadow/grain —
    and this dev environment runs that setting, so the fallback is exercised
    for real while the full-effects look was reviewed via a preview-only probe.
- **Phase 6 — done.** Motion tokens (`--dur-fast/med/flip`,
  `--ease-out-soft`); §10.7's 300 ms 3D card flip on face-up reveals; log
  rows fade up; hover lifts under `(hover: hover)`; the watch cross-fades.
  Everything is silenced by the pre-existing `prefers-reduced-motion` block.
  Deviation: the planned stagger is dropped — with `fill: both` a delayed row
  sits invisible, and during play rows mount one at a time, so a delay would
  lag each new row; the reasoning lives in the CSS comment.
- **Phase 7 — done.** Lucide, tree-shaken (+2.4 kB gzip), Moon on the night
  mark; `src/ui/Instruments.tsx`: WindRose (prevailing wind lit, strength as
  spoke length), TensionGauge (§5.2.4's 0–10 arc), BankSparks (§5.5 health)
  — all reading the lab's real state (`SE 2`, tension 3, banks 85/80/85, the
  §5.5 Era I openings), standing down honestly ashore, every reading paired
  with text, SVG `aria-hidden`, token-coloured so the night watch retunes
  them for free. Verified live, both watches.
- **Phase 8 — done.** `--font-title/body/hand` tokens with a
  `[data-dyslexia]` override (labels swap Kalam → EB Garamond, titles
  untouched, §10.6 logbooks untouched); 11 spacing tokens with
  `[data-density='compact']` (~40% tighter, nothing below readable);
  `aria-live='polite'` + focusable log and `role='status'` stop line; a
  `forced-colors` block (texture stands down, instruments remap to
  `Highlight`/`GrayText`); 18 controls in logical tab order with the focus
  ring covering every control type. Deviations: the axe scan was replaced by
  static + live computed checks, and the 44px hit-target item is only
  partially met (the pills run ≈ 40px at default text size) — both recorded
  here rather than claimed.

### Open follow-ups

1. **Human keyboard pass (the one open item from phase 8's done-when).** The
   automated walkthrough proved the tab order and — via one real keystroke
   before the harness lost window focus — the `:focus-visible` ring; a human
   Tab/Enter pass through the game and the styleguide remains to be done by
   someone with hands on a real keyboard.
2. Subset the self-hosted fonts to woff2 before the game bundle ships them
   (phase 3 trade-off; the debug lab tolerates the TTF weight).
3. The optional phase-1 CI validator — fail on hard-coded hexes, raw palette
   vars, or `color-mix` outside the token block — was never built; the grep
   gates it would automate are documented in the CSS header.

| Risk                                        | Mitigation                                                           |
| ------------------------------------------- | -------------------------------------------------------------------- |
| Restyles drift off-palette                  | Token layer + validator (phase 1); guide amendment first             |
| Variable-font metrics shift layouts         | Phase 3 keeps the Google fallback until the styleguide diff is clean |
| `backdrop-filter` perf over the Pixi canvas | Blur only panels; measure on the styleguide before/after             |
| Motion hurts vestibular users               | Phase 6 gated entirely behind `prefers-reduced-motion`               |
| Guide violations                            | Phases 5 & 7 blocked on the phase-0 amendment                        |

## Explicitly out of scope

- Era grading on the UI (§10.3 keeps it on the world layer in Pixi).
- Any change to the 12 §10.2 colours.
- Photoreal rendering or canvas-based UI (§10.1 stays painted and flat-lit).
- Gameplay, lab logic, or `src/core/**` — this plan touches presentation only.
