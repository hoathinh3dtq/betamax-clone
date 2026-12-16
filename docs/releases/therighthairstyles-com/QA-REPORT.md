# QA Report — therighthairstyles.com

Date: 2026-12-16. Method: A (mimic measures first, website-cloner builds).
Source: https://therighthairstyles.com/ · Clone: http://localhost:3100 (build d95bf95 + later commits).

## Scope actually built

4 representative routes out of **2,605** enumerated from the sitemap:

| Route | Layout family |
|---|---|
| `/` | homepage (AI hairstyle generator, FAQ, use-cases, blog grid) |
| `/10-best-jane-fonda-hairstyles/` | single article |
| `/category/celebrity-hairstyles/` | category archive |
| `/author/abby-burns/` | author archive |

The other 2,601 routes are template-driven content and are **out of scope** for this run.

## Feasibility (mimic `detect.js`) — OBSERVED

- WordPress custom theme `therighthairstyles` 1.3.89 + jQuery 2.2.4 + Slick; no React/Next/Webflow/Framer.
- No auth, CAPTCHA, paywall, canvas, WebGL, GSAP or Lenis. Ceiling: `dom_css = mirror`, `motion = mirror`, `threeD = n/a`, `access = open`.
- mimic's motion sampling was therefore not needed; its role was the measured baseline.

## Pixel-diff gate (`qa-diff.mjs`, live noise floor, threshold 0.005)

| Route | Viewport | signal | noise | delta | Status |
|---|---|---|---|---|---|
| `/` | 1440×900 | 0.1133 | 0.0315 | 0.0818 | FLAGGED |
| `/` | 390×844 | — | — | — | ERROR: screenshot timeout 30s |
| `/10-best-jane-fonda-hairstyles/` | 1440×900 | 0.2469 | 0.0282 | 0.2187 | FLAGGED |
| `/10-best-jane-fonda-hairstyles/` | 390×844 | 0.5054 | 0 | 0.5054 | FLAGGED |
| `/author/abby-burns/` | 1440×900 | 0.0056 | 0.0394 | 0 | **PASS** |
| `/author/abby-burns/` | 390×844 | 0 | 0 | 0 | **PASS** |
| `/category/celebrity-hairstyles/` | 1440×900 | 0.0356 | 0.0388 | 0 | **PASS** |
| `/category/celebrity-hairstyles/` | 390×844 | 0.111 | 0.0288 | 0.0822 | FLAGGED |

**Result: 3 of 8 checks pass. The gate is NOT green.** Tag is therefore `frontend/qa-partial-*`, not `frontend/qa-pass-*`.

## mimic baseline verification (`verify.mjs`)

62/70 checks passed. All typography, color and background probes passed at both viewports.
Failed: document/header/main/footer width (ref 1425, got 1440 — 15px scrollbar present when measured in the headed browser but absent in headless Playwright) and document height (desktop +561px, mobile +1127px — image-heavy sections resolve at different sizes).

## Named residuals

1. **Homepage desktop 8.18% delta / mobile timeout** — third-party photos are hotlinked (`i0.wp.com`, `wp-content/uploads`) and lazy-loaded; the clone cannot guarantee identical loaded variants. FAQ accordion and "Hairstyle Generator Use Cases" grid differ visibly in the diff image.
2. **Article route 21.9% desktop / 50.5% mobile** — very long, image-heavy page; full-page screenshots exceed the 30s Playwright timeout on some runs.
3. **Category mobile 8.22% delta** — lazy-loaded card images.
4. **Marketing popup removed** — `lepopup.js` raised a blocking alert on the clone; it was excluded from replay. Behavioural residual only.
5. **External JS not localized** — replayed theme scripts still point at the origin domain; the clone needs network access to that host. For a self-contained result, run `close-js-graph.mjs` / localize bundles.
6. **2,601 routes not built** — content pipeline would be required (per-slug HTML capture + content barrels).
7. **Licensing** — text, logos, and photographs of real people belong to the original owner. This is a local study clone only; do not republish.

## To reach a green gate

- Mirror images locally with `download-assets.mjs --referer https://therighthairstyles.com/` and rewrite `src`/`srcset` to local paths.
- Localize the theme JS graph, then replay in document order.
- Increase QA screenshot timeout or gate per-section instead of full-page for very tall routes.
- Re-run `qa-diff.mjs --routes /,/10-best-jane-fonda-hairstyles/,/category/celebrity-hairstyles/` after each fix; run the full `--manifest` gate only once at the end.
