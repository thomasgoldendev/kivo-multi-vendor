# Design

Visual system for Kivo, the multi-vendor marketplace. The source of truth is
[`frontend/src/index.css`](frontend/src/index.css) (Tailwind v4 `@theme` + shadcn
tokens). This file documents intent; the CSS is canonical. Every value here is
verified against WCAG AA in both light and dark.

## Theme

**Warm Coral (light) + Twitter "Dim" (dark).** In light mode the brand hue
(≈36, warm coral/persimmon) is the only saturated color — primary actions,
selection, focus, state, never decoration (Restrained strategy). Light neutrals
carry a whisper of that warmth (chroma ≤ 0.025), so the surface reads as a true
off-white, not cream. **Dark mode uses Twitter "Dim"** — blue-gray surfaces with
a blue accent — by explicit choice; so the brand accent is coral in light and
blue in dark. Light is the primary brand surface; dark optimizes for the
familiar Twitter-Dim reading comfort.

Mood: a welcoming local market that you'd still trust with your card.

## Color

All tokens are OKLCH. Roles map 1:1 to shadcn semantic tokens.

### Light

| Role | Token | OKLCH |
|---|---|---|
| Background | `--background` | `0.985 0.004 60` (true off-white, faint warmth) |
| Foreground / ink | `--foreground` | `0.225 0.012 45` |
| Card / popover | `--card` | `1 0 0` (white, elevated over the warm bg) |
| **Primary (coral)** | `--primary` | `0.565 0.172 36` |
| Primary text | `--primary-foreground` | `0.99 0.008 60` (white) |
| Secondary | `--secondary` | `0.955 0.008 55` |
| Muted | `--muted` | `0.965 0.006 55` |
| Muted text | `--muted-foreground` | `0.505 0.022 47` |
| Accent (hover wash) | `--accent` | `0.945 0.025 45` |
| Destructive | `--destructive` | `0.545 0.215 25` |
| Border / input | `--border` / `--input` | `0.905 0.008 55` / `0.892 0.009 55` |
| Ring (focus) | `--ring` | coral `0.565 0.172 36` |
| Sidebar | `--sidebar` | `0.975 0.006 58` (warmer second layer) |

### Dark (Twitter "Dim")

| Role | Token | OKLCH |
|---|---|---|
| Background | `--background` | `0.24 0.024 256` (blue-gray) |
| Foreground | `--foreground` | `0.96 0.006 247` |
| Card / popover | `--card` | `0.28 0.026 256` |
| **Primary (blue)** | `--primary` | `0.66 0.144 245` |
| Primary text | `--primary-foreground` | `0.98 0.01 240` (white on blue) |
| Muted text | `--muted-foreground` | `0.72 0.025 248` |
| Accent | `--accent` | `0.36 0.03 254` |
| Destructive | `--destructive` | `0.70 0.19 22.2` |
| Border / input | `--border` / `--input` | `0.4 0.022 252` / `0.43 0.024 252` |
| Sidebar | `--sidebar` | `0.27 0.026 257` |

### Charts

Coral-anchored, friendly spread: coral → amber → teal → violet → green
(`--chart-1..5`), tuned per theme for legibility on light vs. dark surfaces.

### Contrast

**Light (Warm Coral) — WCAG AA throughout:**
- Body & muted text ≥ 4.5:1 on background and card.
- Primary as button bg (white text 4.78:1) and as link text (4.72:1).
- Destructive button (white text) 5.37:1.

**Dark (Twitter Dim) — AA on all text; two known button exceptions:**
- Body text 14.6:1, muted text ≥ 5.9:1, blue link text ≥ 4.7:1 — all pass.
- The blue **primary button** (white-on-blue 2.9:1) and **destructive button**
  (white-on-red 2.8:1) fall below AA — inherent to Twitter Dim's bright-accent +
  white-text treatment, kept by choice. An AA-passing dark variant (darken
  `--primary` to ~L0.52 and `--destructive` to ~L0.55, or switch button text to
  a dark ink) is available on request.
- Hairline borders are intentionally sub-3:1 (decorative dividers, exempt under
  WCAG 1.4.11); the focus ring carries the visible affordance.

## Typography

One family carries the product UI: **Inter** (`--font-sans`), applied on `body`.
Inter was already loaded but never applied — the app rendered in system-ui until
now. **Lora** (`--font-serif`) and **Playfair Display** (`--font-display`) remain
available for storefront and editorial surfaces that opt in; they are not used in
app chrome (no display fonts in UI labels/buttons/data).

- Fixed rem type scale (not fluid) — product UI is viewed at consistent DPI.
- Body rendered with antialiasing + `optimizeLegibility`.
- Prose capped ~65–75ch; tables may run denser.

## Radius

`--radius: 0.7rem`, cascading to the shadcn `--radius-sm…4xl` ramp. Rounded
enough to feel friendly, restrained enough to stay credible.

## Components

shadcn (new-york), 57 primitives in `frontend/src/components/ui`, lucide icons.
All consume the tokens above, so the palette change propagates app-wide with no
per-component edits. Each interactive component should expose the full state set
(default / hover / focus / active / disabled / loading / error); skeletons for
loading, teaching empty states over "nothing here."

## Motion

150–250 ms on most transitions; motion conveys state (feedback, loading, reveal),
not decoration. No orchestrated page-load sequences in app surfaces. Every
animation needs a `prefers-reduced-motion: reduce` alternative.

## Micro-details

- Branded text selection: a soft coral wash (`::selection`).
- Focus ring is coral in both themes — on-brand, always visible.

## Anti-patterns (do not ship)

Stock shadcn-on-pure-white, gradient hero, identical icon+heading+text card
grids, side-stripe borders, gradient text, decorative glassmorphism, cream/sand
body backgrounds, display fonts in UI controls.
