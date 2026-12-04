# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** TicketDesk Pro
**Generated:** 2026-10-11 23:54:34
**Category:** SaaS (General)

---

## Global Rules

### Color Palette

| Role | Hex | CSS Variable |
|------|-----|--------------|
| Primary | `#2563EB` | `--color-primary` |
| On Primary | `#FFFFFF` | `--color-on-primary` |
| Primary text (links) | `#1D4ED8` | `--color-primary-strong` |
| Secondary (outline button) | no fill — `#FFFFFF` surface, `#1E293B` text | `--color-secondary` removed |
| Action/CTA | `#C2410C` | `--color-action` |
| On Action/CTA | `#FFFFFF` | `--color-action-foreground` |
| Background | `#F8FAFC` | `--color-background` |
| Foreground | `#1E293B` | `--color-foreground` |
| Card | `#FFFFFF` | `--color-card` |
| Card Foreground | `#1E293B` | `--color-card-foreground` |
| Muted / raised surface | `#F1F5F9` | `--color-surface-raised` |
| Secondary text | `#475569` | `--color-text-secondary` |
| Muted text | `#5B6B80` | `--color-text-muted` |
| Border | `#7C8BA1` | `--color-border` |
| Divider (inside bounded tables only) | `#E2E8F0` | `--color-divider` |
| Destructive | `#B91C1C` | `--color-destructive` |
| On Destructive | `#FFFFFF` | `--color-on-destructive` |
| Ring | `#2563EB` | `--color-focus` |

**Color Notes:** Trust blue is the brand identity and `--color-primary` keeps `#2563EB` — never repoint it to the CTA. Orange lives in a separate `--color-action` token and is a view's primary action (at most one; zero on repeat-action lists), white text at 5.18:1. Blue *text* uses `#1D4ED8` (`--color-primary-strong`). Status colors only for status. Full contract: `DESIGN-CONTRACT.md` at the workspace root (normative).

### Typography

- **Heading Font:** Plus Jakarta Sans
- **Body Font:** Plus Jakarta Sans
- **Mood:** friendly, modern, saas, clean, approachable, professional
- **Google Fonts:** [Plus Jakarta Sans + Plus Jakarta Sans](https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap)

**CSS Import:**
```css
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
```

**Type scale:** 12 / 13 / 14 / 16 / 20 / 24 / 30 with weights 400·500·600·700 only. `tabular-nums` is mandatory on numeric columns, SLA timers, IDs and counters. Full table: `DESIGN-CONTRACT.md` §2.

### Spacing Variables

| Token | Value | Usage |
|-------|-------|-------|
| `--space-xs` | `4px` / `0.25rem` | Tight gaps |
| `--space-sm` | `8px` / `0.5rem` | Icon gaps, inline spacing |
| `--space-md` | `16px` / `1rem` | Standard padding |
| `--space-lg` | `24px` / `1.5rem` | Section padding |
| `--space-xl` | `32px` / `2rem` | Large gaps |
| `--space-2xl` | `48px` / `3rem` | Section margins |
| `--space-3xl` | `64px` / `4rem` | Hero padding |

### Shadow Depths

| Level | Value | Usage |
|-------|-------|-------|
| `--shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)` | Unused — replaced by 1px borders |
| `--shadow-md` | `0 4px 6px rgba(0,0,0,0.1)` | Unused — cards are border-first |
| `--shadow-lg` | `0 1px 2px rgba(15,23,42,.06), 0 8px 24px -8px rgba(15,23,42,.16)` | Overlays: popover, drawer, toast |
| `--shadow-xl` | `0 24px 64px -16px rgba(15,23,42,.28)` | Modal only |

> Cards, tables and sticky chrome use **no shadow**: a 1px `#7C8BA1` border is the separator. Elevation never substitutes for a boundary.

---

## Component Specs

### Buttons

```css
/* Action Button — the ONE orange action per view; token --color-action (NOT --color-primary) */
.btn-action {
  background: #C2410C;
  color: #FFFFFF;
  padding: 0 16px;
  height: 40px;
  border-radius: 8px;
  font-weight: 600;
  transition: background-color 120ms ease-out;
  cursor: pointer;
}

.btn-action:hover {
  background: #9A3412;   /* 7.31:1 with white */
}

.btn-action:active {
  background: #7C2D12;   /* 9.37:1 with white */
}

.btn-action:focus-visible {
  outline: 2px solid #2563EB;
  outline-offset: 2px;   /* load-bearing: #2563EB and #C2410C have equal luminance */
}

/* Secondary Button — neutral outline; blue appears only on hover */
.btn-secondary {
  background: #FFFFFF;
  color: #1E293B;
  border: 1px solid #7C8BA1;
  padding: 0 16px;
  height: 40px;
  border-radius: 8px;
  font-weight: 600;
  transition: background-color 120ms ease-out, color 120ms ease-out, border-color 120ms ease-out;
  cursor: pointer;
}

.btn-secondary:hover {
  background: #EFF6FF;
  color: #1D4ED8;
  border-color: #1D4ED8;
}
```

> `--color-primary` remains the blue identity token (`#2563EB`). Do not rename the CTA to "primary" and do not alias the two: 29 existing `*-primary` utilities (selection, focus, logo, active-nav rule) depend on it staying blue, and links move to `--color-primary-strong`.

### Cards

```css
/* Card — border-first, never lifts, never clickable by default */
.card {
  background: #FFFFFF;
  border: 1px solid #7C8BA1;   /* the edge carries 3.46:1, not a shadow */
  border-radius: 12px;
  padding: 24px;
  box-shadow: none;
}
```

### Inputs

```css
.input {
  padding: 0 12px;
  height: 40px;
  background: #FFFFFF;
  border: 1px solid #7C8BA1;    /* 3.46:1 boundary */
  border-radius: 8px;
  font-size: 14px;
  line-height: 20px;
  transition: border-color 120ms ease-out;
}

.input:focus-visible {
  border-color: #1D4ED8;
  outline: 2px solid #2563EB;
  outline-offset: 2px;          /* never outline:none */
}
```

### Modals

```css
.modal-overlay {
  background: rgba(15, 23, 42, 0.48);  /* flat scrim — no backdrop-filter */
}

.modal {
  background: #FFFFFF;
  border: 1px solid #7C8BA1;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 24px 64px -16px rgba(15, 23, 42, 0.28);
  max-width: 520px;
  width: 90%;
}
```

---

## Style Guidelines

**Style:** Calm Ledger (enterprise operational UI)

**Keywords:** dense, quiet, border-first, monochrome chrome, one signal color, tabular data, left-aligned, no decoration

**Best For:** Authenticated ticket/ops consoles, admin tables, queue and SLA dashboards, audit logs — screens used for hours, not visited once.

**Key Effects:**
- **Border-first elevation.** Every container is a 1px `#7C8BA1` edge (3.46:1) on `#FFFFFF`. Shadows belong only to things that float (popover, drawer, modal). No shadow on cards, navbar or tables.
- **Monochrome chrome, one signal.** Sidebar, navbar, tables and toolbars are slate (`#1E293B` / `#475569` / `#5B6B80`). Blue `#2563EB` = identity: selection, focus ring, logo, active-nav rule (text uses `#1D4ED8`). Orange `#C2410C` (`--color-action`) = the view's primary action (at most one; zero on repeat-action lists like the queue), white text, 5.18:1. `--color-primary` stays blue.
- **Status color only for status.** Green resolved/ok, amber warning, red breached/destructive, blue info, slate inert. Never a button fill, never a section background, always paired with text.
- **Density.** 13px table text, 44–48px rows, 40px controls, 4px spacing grid, `tabular-nums` on every number column and SLA timer.
- **Motion confirms, never performs.** 120–200ms paint on hover/focus, 200–300ms overlays, `transform`/`opacity` only, one 180ms settle per surface, `prefers-reduced-motion` honoured.
- **No glass, no gradients, no purple.** Flat surfaces; modal overlay is a plain `rgba(15,23,42,0.48)` scrim.

**What this style rejects:** glassmorphism, translucency, backdrop blur, gradient surfaces, hero sections inside the app, purple/violet accents, pill-shaped primary buttons, floating action buttons, drop-shadow stacks, animated counters, icon-only toolbars without labels, color-only status.

### Page Pattern

> **Not applicable to the product UI.** TicketDesk Pro is a post-login app shell (Navbar + Sidebar + main). The pattern below is **marketing-only** and must not be applied to any authenticated route or auth screen. Do not add hero/feature/footer sections inside the app.

**Pattern Name:** Hero + Features + CTA (marketing pages only)

- **Conversion Strategy:** Deep CTA placement. For CTA label text, verify at least 4.5:1 against the button fill; use 7:1 only when the product explicitly targets AAA normal-text contrast. Keep focus and component boundaries independently visible. Disable hero parallax under reduced motion and render its static final state.
- **CTA Placement:** Hero (sticky) + Bottom
- **Section Order:** Hero with headline/image > Value prop > Key features (3-5) > CTA section > Footer

---

## Anti-Patterns (Do NOT Use)

- ❌ Excessive animation
- ❌ Dark mode by default

### Additional Forbidden Patterns

- ❌ **Emojis as icons** — Use Lucide SVG icons only
- ❌ **Missing cursor:pointer** — All clickable elements must have cursor:pointer
- ❌ **Layout-shifting hovers** — Avoid scale transforms that shift layout
- ❌ **Low contrast text** — Maintain 4.5:1 minimum contrast ratio
- ❌ **Instant state changes** — Always use transitions (120-300ms)
- ❌ **Invisible focus states** — Focus states must be visible for a11y

### Enterprise Additions (see `DESIGN-CONTRACT.md` §6)

- ❌ **Black-on-orange CTA** — Primary action is white `#FFFFFF` on `#C2410C` (5.18:1)
- ❌ **Repointing `--color-primary` to orange** — blue is the identity token; the CTA is `--color-action`
- ❌ **Orange anywhere but the primary action** — no orange badges, charts, icons, count bubbles
- ❌ **Purple / violet / indigo / fuchsia** — including chart series and visited links
- ❌ **Glassmorphism, translucency, `backdrop-filter`** — flat scrim for modal overlays
- ❌ **Gradients on surfaces** — auth background included
- ❌ **Colored section bands per module** — separate with headings + borders
- ❌ **Color-only status** — every status/priority/SLA/chart category carries text
- ❌ **Shadows on cards, tables or sticky chrome** — 1px border is the separator
- ❌ **Hover lift / scale on cards and rows** — `translateY`, shadow change and `scale` are banned outside buttons
- ❌ **`transition-all` and animated geometry** — animate `transform`/`opacity` only
- ❌ **Text below 12px** — no `text-[10px]` / `text-[11px]`
- ❌ **Proportional digits in numeric columns** — `tabular-nums` is mandatory
- ❌ **Icon-only controls without an accessible name** — always `aria-label`
- ❌ **Destructive action without confirmation** — dialog required, no first-click delete
- ❌ **Placeholder as the only label**

---

## Pre-Delivery Checklist

Before delivering any UI code, verify:

- [ ] No emojis used as icons (use SVG instead)
- [ ] All icons from Lucide (16/20/24px, stroke 2)
- [ ] At most one orange action per view (zero on repeat-action lists like the queue), white text on `#C2410C`
- [ ] No purple/violet, no gradients, no glass/backdrop blur
- [ ] Text ≥4.5:1 on its real background (tints included); boundaries ≥3:1
- [ ] `tabular-nums` on every numeric column and SLA timer
- [ ] `cursor-pointer` on all clickable elements
- [ ] Hover states with smooth transitions (150-300ms)
- [ ] Light mode: text contrast 4.5:1 minimum
- [ ] Focus states visible for keyboard navigation
- [ ] `prefers-reduced-motion` respected
- [ ] Responsive: 375px, 768px, 1024px, 1440px
- [ ] No content hidden behind fixed navbars
- [ ] No horizontal scroll on mobile
