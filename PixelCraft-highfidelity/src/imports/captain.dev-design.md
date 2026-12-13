---
version: alpha
name: Captain
description: A sharp, high-contrast SaaS system built around vivid blue surfaces, minimal borders, and airy editorial typography.
colors:
  primary: "#0043CA"
  secondary: "#FFFFFF"
  tertiary: "#000F2E"
  neutral: "#E5E7EB"
  surface: "#FFFFFF"
  on-surface: "#000F2E"
  error: "#DC2626"
  primary-60: "#336AD6"
  primary-70: "#668FD8"
  primary-90: "#D9E4F6"
  neutral-40: "#E4E4E7"
  neutral-60: "#E5E7EB"
  neutral-90: "#F8FAFC"
typography:
  headline-display:
    fontFamily: Poppins
    fontSize: 80px
    fontWeight: 400
    lineHeight: 80px
    letterSpacing: -1.6px
  headline-lg:
    fontFamily: Poppins
    fontSize: 48px
    fontWeight: 400
    lineHeight: 52.8px
    letterSpacing: -0.96px
  headline-md:
    fontFamily: Poppins
    fontSize: 32px
    fontWeight: 400
    lineHeight: 35.2px
    letterSpacing: -0.64px
  headline-sm:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: Instrument Sans
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: Instrument Sans
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: Instrument Sans
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.08em
  overline:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: 500
    lineHeight: 12px
    letterSpacing: 0.12em
rounded:
  none: 0px
  sm: 4px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
spacing:
  xs: 8px
  sm: 20px
  md: 54px
  lg: 100px
  xl: 136px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.secondary}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.none}"
    padding: "13px 20px"
    height: "40px"
    width: "196px"
  button-primary-hover:
    backgroundColor: "{colors.primary-60}"
    textColor: "{colors.secondary}"
    rounded: "{rounded.none}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.none}"
    padding: "13px 20px"
    height: "40px"
    width: "196px"
  button-tertiary:
    backgroundColor: "transparent"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.none}"
    padding: "0px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: "16px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.none}"
    padding: "13px 16px"
  chip:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.secondary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.none}"
    padding: "4px 8px"
  navbar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    height: "48px"
  announcement-bar:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.secondary}"
    typography: "{typography.label-sm}"
    height: "36px"

# Captain

## Overview
Captain feels like a modern B2B product brand: confident, technical, and intentionally minimal. The experience uses a strong electric blue field, oversized editorial headlines, and crisp white navigation to communicate speed and precision rather than warmth or ornament. The overall tone is professional and high-energy, with generous spacing in the hero and a dense, information-forward structure in navigation and CTA zones.

## Colors
- **Primary (#0043CA):** A saturated electric blue used for hero backgrounds, key buttons, and prominent brand moments. It establishes the site’s energetic, performance-focused identity.
- **Secondary (#FFFFFF):** Clean white used for text on blue, navigation surfaces, and button backgrounds where contrast needs to feel sharp and immediate.
- **Tertiary (#000F2E):** A deep ink tone used for body copy, nav text, and dark text-on-light applications. It keeps the UI readable and grounded.
- **Neutral (#E5E7EB):** A light border gray used for subtle dividers and low-emphasis structure without adding visual weight.
- **Surface (#FFFFFF):** The default page and card surface color, creating a bright, uncluttered canvas around the blue hero.
- **On-surface (#000F2E):** The primary reading color for content on white backgrounds, supporting a crisp, editorial look.
- **Error (#DC2626):** Reserved for validation or destructive states; it should remain rare so the brand’s blue-first identity stays dominant.
- **Primary scale (#336AD6, #668FD8, #D9E4F6):** Softer blue variants for hover states, selected states, or subtle contextual emphasis when the full-strength primary would be too strong.
- **Neutral scale (#E4E4E7, #F8FAFC):** Supporting neutrals for borders and very light surfaces when the interface needs separation without visible decoration.

## Typography
Headlines use Poppins with a light, modern posture and negative tracking for a sleek, engineered feel. The display headline is large and spacious, while the medium and small heading levels preserve the same geometric character for hierarchy consistency. Body content uses Instrument Sans for the main reading voice, while Inter appears in smaller UI and label contexts where clarity and utility matter most.

Use `headline-display`, `headline-lg`, and `headline-md` for marketing messaging and section intros. Use `body-md` and `body-lg` for paragraphs, with `body-sm` for secondary copy, metadata, and compact interface text. Labels and UI affordances should stay slightly more functional: `label-lg` for primary buttons, `label-md` for navigation and utility text, and `label-sm` or `overline` for pill-like status text and bracketed microcopy. Uppercase and widened letter-spacing work best in small contextual chips and announcement text, not in long-form body copy.

## Layout & Spacing
The layout is built around a wide desktop canvas with a centered content column and strong left/right alignment in the hero. The top announcement bar and navigation are compact, but the hero itself uses large breathing room, allowing the headline and CTA block to sit apart with clear visual tension. Spacing follows a noticeable jump-based rhythm: tight spacing for utility rows, medium spacing for content blocks, and very large spacing for major section transitions.

Use `xs` for small inline gaps, `sm` for compact component spacing, `md` for large sectional separation, and `lg` to `xl` for dramatic whitespace in marketing sections. Cards and controls should remain compact and precise rather than padded extravagantly. Section padding should feel generous on desktop, but content widths should stay controlled so headlines and CTAs don’t sprawl too far.

## Elevation & Depth
The interface is intentionally flat. Instead of shadows, hierarchy comes from contrast, color blocking, and thin borders. The blue hero surface acts as the main depth layer, while white navigation and page sections provide clear tonal breaks beneath it.

Cards use a subtle 1px neutral border with no shadow, reinforcing a calm, product-led presentation. Buttons rely on solid fill and edge contrast rather than elevation, so interaction states should come from color change, not shadow stacks. Avoid decorative glows, blur, or heavy depth cues.

## Shapes
The shape language is architectural and restrained. Most interactive elements are square or nearly square, with `rounded.none` or very minimal radius on core buttons and navigation controls. Cards are the softest element in the system, using `rounded.md` for just enough separation without losing the crisp technical feel.

This creates a UI that feels precise and engineered rather than friendly or playful. Keep corners sharp for buttons, tabs, and pills unless a component specifically needs a softer container.

## Components
Buttons are the primary visual action in the system. `button-primary` uses solid `colors.primary` with white text, a fixed `40px` height, `13px 20px` padding, and a `196px` minimum width for a stable, confident CTA block. `button-secondary` matches the primary sizing but can be used as a paired alternative on light surfaces. `button-tertiary` should remain text-like, with no fill and no padding beyond what is needed for tap targets. Hover states should stay simple: brighten the blue slightly, keep the radius square, and avoid animation-heavy treatments.

Cards should use the `card` token: white surface, `1px` neutral border, `rounded.md`, and `16px` padding. They should feel like quiet containers rather than lifted panels. Inputs should follow the same visual restraint as cards: white background, dark text, square corners, and compact padding. Focus states should be obvious through border or outline color rather than shadow.

Chips and small status labels should use `chip` or `overline` styling: compact, uppercase-leaning text with tight padding and high contrast. Navigation should remain slim and utility-first, using `navbar` for a white header strip with dark text and low vertical height. Announcement bars should use `announcement-bar` with reversed white-on-blue contrast to signal urgency and updates without overwhelming the page.

## Do's and Don'ts
- Do keep the blue primary color as the dominant brand accent in headers, CTAs, and key marketing moments.
- Do preserve the flat, border-led visual language instead of adding shadows or gradients.
- Do use Poppins for large headlines and Instrument Sans for body copy to maintain the editorial-technical balance.
- Do keep buttons square and compact, with clear contrast rather than decorative elevation.
- Don't introduce rounded-pill buttons or overly soft card corners that weaken the brand’s precision.
- Don't use dense text blocks with small line-height in hero areas; allow the oversized headline to breathe.
- Don't rely on multiple accent colors; the system should remain blue, white, and deep ink first.
- Don't make navigation or utility text heavier than necessary; the interface should stay light and crisp.
