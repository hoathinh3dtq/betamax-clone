# Backend handoff — therighthairstyles.com UI clone

Source of truth: `docs/releases/therighthairstyles-com/QA-REPORT.md` (gate is PARTIAL, not green).
Frontend is frozen at tag `frontend/qa-partial-therighthairstyles-com`. Do not edit the frozen tree; create a new branch for integration.

## What the UI needs from a backend

Derived from the frozen routes — this is a handoff, **not** an agreed contract.

### Content entities

| Entity | Fields observed | Used by |
|---|---|---|
| `Post` | slug, title, excerpt, hero image, body HTML, author, category, publishedAt, ogImage | `/`, article, category, author |
| `Category` | slug, name, description, post list | `/category/*` |
| `Author` | slug, name, avatar, bio, post list | `/author/*` |
| `Plan` | name, price, features, CTA | homepage "Choose the Plan That Fits Your Needs" |
| `FAQ` | question, answer, order | homepage accordion (static today) |
| `UseCase` | title, image, copy | homepage grid |

### Actions / live-data surfaces

| Surface | Current state | Proposed endpoint |
|---|---|---|
| AI hairstyle try-on upload + preview | static marketing UI | `POST /api/hairstyle/try-on` (multipart image, job id, result URL) |
| Newsletter / email capture (if present in footer) | static form | `POST /api/newsletter` |
| Article/category/author listings | baked into `src/generated/routes/*.json` | `GET /api/posts?category=&author=&cursor=` |
| Admin management of posts/plans/FAQ | none | `GET/POST/PATCH/DELETE /api/admin/*` (auth required) |
| Plan purchase | static CTA | checkout session endpoint + webhook (Stripe or equivalent) |

### Auth & safety boundaries

- Public pages need no authentication. Admin routes require an authenticated role check.
- Try-on uploads: validate MIME + size, store outside web root, scan/limit; never trust the filename.
- Use httpOnly + Secure + SameSite cookies for sessions; parameterized DB queries; generic error messages; rate limit upload and newsletter endpoints.
- Secrets (DB URL, AI provider key, payment key) in environment variables only.

## Recommended next command

```text
/backend-handoff therighthairstyles-com
```

It will produce `docs/contracts/openapi.yaml` **first**, then implement DB → API → auth → business logic → admin → payment, then reconnect the typed client and re-run the QA gate.

## Legal note

This clone is for studying layout/structure only. The original site's text, logos, and photographs of real people remain their owners' property. Do not launch this as a public site or commercial product without permission.
