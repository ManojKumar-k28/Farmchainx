---
description: How to integrate dynamic data and processes into the FarmChainX frontend
---
# Dynamic Process Integration Workflow

This workflow outlines the steps to connect static UI components to real-time data signals and localized content.

### 1. Translation Mapping (`i18n`)
- All UI labels must use the `t('key')` method from the component.
- Ensure keys exist in `language.service.ts` for all 4 supported languages (EN, HI, TA, TE).
- Use `currentLang()` signal to track active language for UI highlighting.

### 2. Data Signals
- Replace static mock data with signals:
  - `crops()`: For marketplace and marquee displays.
  - `location()`: For coordinate-based hero badges.
  - `isMenuOpen()`: For mobile UI state.
  - `scrolled()`: For scroll-based header transitions.

### 3. Visual Feedback (Glow & Light Effects)
- Use standard CSS variables for emerald-glow: `shadow-[0_0_20px_rgba(16,185,129,0.3)]`.
- Icons should be wrapped in `glass-effect` containers with `backdrop-blur`.
- Animated gradients should be applied sparingly to CTA backgrounds for a "premium" feel.

### 4. Search & Filter
- Connect search inputs to the `onSearchChange($event)` handler.
- Verify that filtered results update the `crops()` signal immediately via the `InventoryService`.
