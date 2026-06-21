# Product

## Register

product

## Users

A multi-vendor e-commerce marketplace serving three audiences, each in a different mindset:

- **Shoppers** — browse stores and products, add to cart, and check out (with Stripe). Mostly mobile, often first-time visitors with no loyalty yet; they decide in seconds whether the place looks trustworthy enough to enter card details. The job: find something and buy it without friction or doubt.
- **Sellers (vendors)** — run a store from a dashboard: manage products, orders, and a customizable storefront (a craft.js page builder with template themes). They live here daily and need control without clutter. The job: operate a small business and make the storefront feel like *theirs*.
- **Admins** — moderate the platform: review seller applications, oversee vendors, keep the marketplace healthy. The job: act quickly and confidently on dense operational data.

Context spans desktop and mobile; shoppers skew mobile, sellers/admins skew desktop. Both light and dark themes are first-class (dark mode is a documented product feature).

## Product Purpose

A platform where independent sellers open storefronts and shoppers buy across all of them in one cart and one checkout. It exists to give small sellers a credible, low-friction storefront and shoppers a single trustworthy place to buy from many of them. Success looks like: a shopper completing checkout without hesitation, a seller proud to share their store link, and an admin clearing the queue without fighting the UI — all three feeling like one coherent product, not three bolted-together apps.

## Brand Personality

**Friendly, trustworthy, human.** Warm and approachable — the marketplace should feel like a welcoming local market, not a cold enterprise console — while never forgetting it handles real money. Voice is plain, encouraging, and low-jargon. The emotional goal is *confidence through warmth*: comfortable enough to explore, credible enough to pay.

## Anti-references

- **Not generic AI/template.** No default shadcn-on-pure-white, no gradient hero, no endless identical icon+heading+text card grids. It must not read as unstyled boilerplate.
- **Not childish or cartoonish.** Friendly is carried by warmth and roundness, never by neon, bubbles, or toy-like UI. This handles payments; it stays credible.
- **Not corporate or sterile.** Avoid cold gray enterprise-SaaS; warmth lives in color, type, and spacing, not in a tinted-white that pretends to be warm.
- **Not cluttered or dense.** Even on data-heavy seller/admin dashboards, hierarchy and whitespace do the work — never walls of bordered boxes.

## Design Principles

- **Warmth without whimsy.** Every friendly touch must survive the "would I trust this with my card?" test. Approachable, but always a credible place to spend money.
- **One system, every surface.** Shopper pages, dashboards, and admin draw from the same tokens and components — consistency *is* the brand. (Concretely: the same identity must hold in both light and dark, not vanish in one.)
- **Calm under data.** Dashboards and tables stay breathable; spacing and hierarchy carry structure, not borders and density.
- **Earn trust at the seams.** Checkout, payments, and account/auth flows get the most craft — clarity and reassurance wherever money or identity is on the line.
- **Show, don't shout.** Demo-ready means polished and confident, not loud. Restraint reads as quality.

## Accessibility & Inclusion

Target **WCAG AA**, in both light and dark themes:

- Body text ≥4.5:1 contrast; large/bold text ≥3:1; placeholders held to the same body standard (no faint-gray-on-tinted-white).
- Visible, on-brand focus rings on every interactive element; full keyboard navigability.
- State never communicated by color alone (icon/label/shape backup) — covers color-blind users.
- Every animation has a `prefers-reduced-motion: reduce` alternative (crossfade or instant).
