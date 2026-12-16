# Home spec — therighthairstyles.com

Source: https://therighthairstyles.com/ (captured 2026-12-16, hydrated DOM 913,804 chars).

## Feasibility (mimic detect.js) — OBSERVED

- Stack: WordPress custom theme `therighthairstyles` v1.3.89, jQuery 2.2.4, Slick carousel, FluentForm, popup plugin. No React/Next/Webflow/Framer.
- Access walls: none. No login/password field, no CAPTCHA text, no paywall string.
- Canvas/WebGL: none. Scroll libs (GSAP/Lenis/Framer): none detected.
- Fonts loaded: DM Serif Display 400 (normal + italic), Roboto 400/500/700. Swiper/popup icon fonts present.
- Ceiling: `dom_css = mirror`, `motion = mirror`, `threeD = n/a`, `access = open`.
- Strategy: **markup-port** with the real compiled CSS. No motion sampling required; mimic's role is the measured baseline in `reference.baseline.json`.

## Measured desktop 1440×900 — OBSERVED

- Document: 1425×11805. Header 1425×100 at y=0, bg `rgb(246,238,226)`.
- main: 1425×11157 at y=100. Footer 1425×478 at y=11327.
- h1: 525×94 at (153,235), `DM Serif Display` 36px/46.8px, color `rgb(34,25,12)`.
- h2: 720×111 at (353,850), `DM Serif Display` 48px/55.68px.
- h3: 304×32 at (177,1141), `DM Serif Display` 24px/31.92px.
- body text `rgb(34,34,33)` on white; heading color `rgb(34,25,12)`.

## Measured mobile 390×844 — OBSERVED

- Document: 390×14852. Header 390×80, main 390×13932, footer 390×840.
- h1: 358×94 at (16,453), same 36px. h2: 358×85, font-size 32px (down from 48px). h3: 310×32.
- Responsive shift happens in the theme's compiled CSS; do not hand-author breakpoints.

## Assets / licensing — INFERRED + boundary

- Theme CSS: `main.min.css?ver=1.3.89`, slick.css, font-theme.css, 2 head inline blocks; Google Fonts Inter.
- Media: large number of third-party photographs of real people plus the site logo (`.svg`).
- Per mimic's legal boundary and website-cloner's terms: local study clone only. Do not republish the brand, logos, or people's photographs; keep/replace decision is a separate later step. Licensed-asset areas are expected named residuals in QA.

## Build input

- CSS: concatenation of `docs/research/css/manifest.json` order → `src/app/globals.css`.
- Markup: `docs/research/raw-html/*.html` sliced by `slice-routes.mjs`.
- Routes in scope: `/`, `/10-best-jane-fonda-hairstyles/`, `/category/celebrity-hairstyles/`, `/author/abby-burns/`.
- Out of scope: remaining 2,601 routes from sitemap (template-driven content; document as residual).
