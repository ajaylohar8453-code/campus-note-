---
name: Rapid Academic Exchange
colors:
  surface: '#f8f9fa'
  surface-dim: '#d9dadb'
  surface-bright: '#f8f9fa'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f4f5'
  surface-container: '#edeeef'
  surface-container-high: '#e7e8e9'
  surface-container-highest: '#e1e3e4'
  on-surface: '#191c1d'
  on-surface-variant: '#3c4a42'
  inverse-surface: '#2e3132'
  inverse-on-surface: '#f0f1f2'
  outline: '#6c7a72'
  outline-variant: '#bbcac0'
  surface-tint: '#006c4d'
  primary: '#006c4d'
  on-primary: '#ffffff'
  primary-container: '#12b886'
  on-primary-container: '#00412d'
  inverse-primary: '#50dea9'
  secondary: '#725c00'
  on-secondary: '#ffffff'
  secondary-container: '#fed33a'
  on-secondary-container: '#715b00'
  tertiary: '#565e74'
  on-tertiary: '#ffffff'
  tertiary-container: '#9aa2bb'
  on-tertiary-container: '#31384d'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#70fbc4'
  primary-fixed-dim: '#50dea9'
  on-primary-fixed: '#002115'
  on-primary-fixed-variant: '#005139'
  secondary-fixed: '#ffe082'
  secondary-fixed-dim: '#ecc228'
  on-secondary-fixed: '#231b00'
  on-secondary-fixed-variant: '#564500'
  tertiary-fixed: '#dae2fd'
  tertiary-fixed-dim: '#bec6e0'
  on-tertiary-fixed: '#131b2e'
  on-tertiary-fixed-variant: '#3f465c'
  background: '#f8f9fa'
  on-background: '#191c1d'
  surface-variant: '#e1e3e4'
typography:
  headline-xl:
    fontFamily: Hanken Grotesk
    fontSize: 48px
    fontWeight: '800'
    lineHeight: '1.1'
    letterSpacing: -0.04em
  headline-lg:
    fontFamily: Hanken Grotesk
    fontSize: 32px
    fontWeight: '800'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Hanken Grotesk
    fontSize: 24px
    fontWeight: '800'
    lineHeight: '1.2'
  title-md:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '700'
    lineHeight: '1.4'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '700'
    lineHeight: '1.0'
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  container-max: 1280px
  gutter: 16px
  margin-mobile: 16px
  margin-desktop: 32px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 32px
---

## Brand & Style
The design system is engineered for "Quick-Knowledge Commerce." It treats academic resources—notes, past papers, and study guides—as high-velocity goods. The brand personality is hyper-efficient, vibrant, and urgent, mimicking the high-energy aesthetic of rapid delivery services. 

The visual style is **High-Contrast / Bold**, utilizing a high-vis primary palette and stark typography to ensure maximum legibility during high-stress study sessions. It prioritizes "finding over browsing," using loud visual cues to direct students to their specific semester or subject with zero friction.

## Colors
The palette is built on "Hyper-Growth Green" as the primary driver, symbolizing progress and freshness. A "Cautionary Yellow" serves as the secondary accent for highlights and alerts, creating the high-contrast pairing typical of quick-commerce brands. 

The background remains a crisp, neutral off-white to allow the content cards to pop. We use a Deep Navy (Tertiary) for all text and structural borders to ensure WCAG AAA contrast ratios, maintaining clarity even on low-quality mobile screens in bright environments.

## Typography
The typography system uses **Hanken Grotesk** for headlines to provide a sharp, contemporary "tech-forward" feel. Headlines are intentionally oversized and tightly tracked to evoke a sense of urgency.

**Inter** is utilized for body text and functional labels due to its exceptional legibility at small sizes. We employ a rigorous hierarchy where "Label-SM" is frequently used for metadata (e.g., "PDF • 2.4MB") to keep the UI feeling organized and data-rich without cluttering the visual field.

## Layout & Spacing
The design system uses a **Fluid Grid** model with a heavy emphasis on vertical stacking. On mobile, we use a 2-column "Quick-Grid" for note cards to maximize information density. On desktop, this expands to a 4 or 6-column layout.

Spacing is tight (8px base increment) to maintain the "packed shelves" feel of a delivery app. Large margins are avoided in favor of "content-first" edge-to-edge layouts on mobile, ensuring the search bar and semester navigation are always within the primary thumb zone.

## Elevation & Depth
This design system avoids soft, blurred shadows in favor of **Low-contrast outlines** and **Tonal layers**. 

Physicality is achieved through 1px borders in a muted version of the secondary or tertiary colors. For active states, we use a "Hard Pop" shadow—a solid 2px or 4px offset shadow with 100% opacity—to make cards feel like physical buttons. This creates a tactile, responsive environment that feels fast and "clicky." Surface tiers are distinguished by subtle shifts in the neutral background hex rather than depth gradients.

## Shapes
A **Rounded** (Level 2) shape language is applied across the system. This softens the aggressive high-contrast colors and heavy typography, making the platform feel approachable and student-friendly. 

Cards and input fields use a 0.5rem (8px) radius. Buttons and "Semester Chips" use a fully pill-shaped (rounded-xl) geometry to distinguish them as interactive, touch-target elements.

## Components
### Search Bar
The central component of the experience. It must be oversized (64px height), featuring a prominent 2px border and a primary-color search icon. It should persist at the top of the viewport during scroll.

### Note Cards
Designed like product listings. They feature a thumbnail of the first page, a bold title, a "Quick-View" button, and a price tag (or "Free" badge) in the top right corner. Metadata like "Verified by Topper" should appear as small, high-contrast badges.

### Semester Navigation
Horizontal scrolling pill-shaped chips located directly below the search bar. Use the secondary yellow for the "active" semester to ensure it is the most visible element on the screen.

### Action Buttons
Primary buttons use the Hyper-Green background with Deep Navy text for maximum "Buy-Now" energy. Buttons should include a subtle haptic-style press state where the hard-shadow disappears, mimicking a physical button being pushed into the page.

### Lists
Lists are used for "Table of Contents" within notes, featuring heavy dividers and large touch targets (min 48px height) for easy navigation on the go.