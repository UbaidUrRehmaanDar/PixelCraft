# Plan: Apply "Captain" Design System Theme

## Context
The user attached a Make Kit theme file called **Captain** — a sharp, high-contrast SaaS design system. The project is a blank React + Vite + Tailwind CSS v4 app (`App.tsx` renders an empty div). The user wants the theme understood and applied as the foundation for building with it.

The attachment (`e280e42c...`) resolved to a YAML + prose guidelines document defining:
- Color tokens (electric blue primary `#0043CA`, white secondary, deep ink tertiary `#000F2E`)
- Typography scale (Poppins for headlines, Instrument Sans for body, Inter for UI/labels)
- Spacing, radius, and component tokens
- Flat, border-led visual language — no shadows or gradients

## What to Build
Wire the Captain design system into the project and build a representative demo page that exercises the system's components — announcement bar, navbar, hero section with a large Poppins headline + CTA buttons, and a card grid. This proves the theme is correctly wired and gives the user a working starting point.

## Implementation Plan

### 1. Wire fonts in `src/index.css`
Add Google Fonts CSS2 `@import` for Poppins, Instrument Sans, and Inter **before** the Tailwind import:
```css
@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500&family=Instrument+Sans:wght@400;500&family=Inter:wght@400;500&display=swap');
@import 'tailwindcss';
```

### 2. Define CSS custom properties (design tokens) in `src/index.css`
Under `:root`, add all Captain color, typography, spacing, and radius tokens as CSS variables:
```css
:root {
  --color-primary: #0043CA;
  --color-secondary: #FFFFFF;
  --color-tertiary: #000F2E;
  --color-neutral: #E5E7EB;
  --color-surface: #FFFFFF;
  --color-on-surface: #000F2E;
  --color-error: #DC2626;
  --color-primary-60: #336AD6;
  --color-primary-70: #668FD8;
  --color-primary-90: #D9E4F6;
  --color-neutral-40: #E4E4E7;
  --color-neutral-60: #E5E7EB;
  --color-neutral-90: #F8FAFC;

  --font-headline: 'Poppins', sans-serif;
  --font-body: 'Instrument Sans', sans-serif;
  --font-ui: 'Inter', sans-serif;

  --radius-none: 0px;
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;
  --radius-full: 9999px;
}
```

### 3. Add Tailwind v4 theme extension in `src/index.css`
Use `@theme` block to expose tokens as Tailwind utilities:
```css
@theme {
  --color-captain-primary: #0043CA;
  --color-captain-secondary: #FFFFFF;
  --color-captain-tertiary: #000F2E;
  /* etc. */
  --font-poppins: 'Poppins', sans-serif;
  --font-instrument: 'Instrument Sans', sans-serif;
  --font-inter: 'Inter', sans-serif;
}
```

### 4. Build demo app in `src/App.tsx`
Implement a single-page demo using the Captain system components:

**AnnouncementBar** — 36px tall, blue bg, white text, `overline` style, uppercase  
**Navbar** — 48px, white bg, dark text, logo left + nav links + CTA button right  
**Hero** — full-width blue section, oversized Poppins headline (80px display), subhead, two CTA buttons (primary white + secondary transparent), generous vertical spacing (`lg`/`xl`)  
**Cards section** — white bg, 3-column card grid using `card` token (8px radius, 1px neutral border, 16px padding), with representative content  

### 5. No extra files
All styling stays in `src/index.css` (tokens + fonts). All UI stays in `src/App.tsx`. No new components files unless the file becomes unmanageable.

## Critical Files
- `src/index.css` — font imports + CSS token variables + Tailwind `@theme` block
- `src/App.tsx` — entire demo UI

## Verification
- Preview panel should show the Captain demo page with electric blue hero, white navbar, and card grid
- Fonts should render: large geometric Poppins headlines, Instrument Sans body text
- Buttons should be square (no border radius), high contrast
- No shadows anywhere — borders only for card separation
