# Improvement Findings

A running log of notable issues found and fixes made during the phased
quality & security sweep (tracker: issue #2). Newest phase on top.

## Phase 5 — Infra / deploy hardening (done)

Issue #11, sliced into #12–#15. Config-level hardening of the Docker / Caddy /
nginx / CI / Terraform deploy path. Verified at the parse / build / dry-run bar
(no live deploy): `caddy validate` + `caddy adapt`, `hadolint`, `actionlint`,
and — once a local Docker daemon was available — real image builds plus a
`prisma migrate deploy` smoke test against `mariadb:11`.

### Fixed

- **Edge security headers (#12).** Caddy now sets HSTS
  (`max-age=31536000; includeSubDomains`), `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: SAMEORIGIN`, and `Referrer-Policy`, and stops advertising the
  server software. Conservative baseline (no CSP) so the SPA, `/api`, the SSE
  stream, and Stripe checkout are unaffected.
- **Non-root containers (#13).** Backend drops to the built-in `node` user (only
  `uploads/` is chowned writable); frontend moves to `nginxinc/nginx-unprivileged`
  (uid 101, listens on 8080), with `nginx.conf` and the Caddy upstream updated to
  8080. Build-verified: backend `whoami=node`, frontend `uid=101`, SPA serves and
  the runtime `VITE_*` placeholder swap still works as non-root. *(An uploads
  volume created under the old root image is root-owned and needs a one-time
  chown to uid 1000.)*
- **CI quality gates (#14).** Both CI jobs now run lint + build before tests, so
  the image-build / deploy jobs are gated on them (catches the class of type
  error `tsc` finds but the test transform skips). Added a check-only backend
  `lint:ci` script (the existing `lint` uses `--fix`). Pinned CI Node to 20 to
  match the Docker images. Removed a dead always-true `if` on the deploy job that
  referenced a non-existent workflow input; `actionlint` is now clean.
- **Prod-image hygiene (#15).** Backend runtime image ships production deps only
  (`pnpm prune --prod`); the prisma CLI moved to `dependencies` because
  `migrate deploy` runs at container start (a real runtime need). Pinned pnpm to
  `10.34.3` in both Dockerfiles — `pnpm@latest` had rolled to 11.x (requires
  Node ≥ 22) and was breaking the Node 20 build. Removed the stale `order-items`
  token from the nginx proxy regex (module deleted in Phase 2).

### Out of scope by decision (owner)

- **`.env.production` / `frontend/.env` tracked in git.** Surfaced as a critical
  finding (real `BETTER_AUTH_SECRET`, DB/admin passwords, SMTP, n8n secret,
  name.com token committed since `d7f205a`). The owner keeps these intentionally
  as a private-repo copy of the variables, so no change was made. *(If the repo
  ever goes public, rotate every value and scrub history.)*
- **n8n exposed publicly on `:5678` over HTTP** (no auth, `N8N_SECURE_COOKIE`
  off). Kept intentionally so the owner can test the workflows. The app itself
  reaches n8n only on the internal network.

## Phase 4 — Frontend quality (done)

Issue #10. Behaviour-level test coverage for the frontend's previously-untested
logic, working from the most logic-dense units outward (pure libs → stores →
hooks → components). Coverage stops where tests would assert shape rather than
behaviour (thin passthrough hooks, the `useNotifications` SSE/mutation wiring,
purely-presentational components).

- `getApiError` (error-message extraction used across the UI).
- `customization` premium-gating `limits` (`isPaletteColor`) and `hydrate`
  (DEFAULT fill, version pinning, partial-section merge, removed-field strip).
- Zustand stores: `auth` (setUser/clearUser), `category` (load fetch +
  already-loaded guard + error swallow), `admin` (tab switching).
- `customization.editor` store — the logic-heaviest store (undo/redo editor):
  `init`/`setSection`/`replaceAll`/`applyPreset`, the undo/redo stacks and their
  no-op guards, `reset`, the `isDirty` dirty-check, `canUndo`/`canRedo`, and the
  50-entry history cap.
- Premium hooks: `useCustomizationUnlocked` (the unlock rule — session OR
  `/user/premium-status` API) and `useIsPremium` (query disabled when signed
  out, surfaces status when signed in, non-premium fallbacks). Establishes the
  hook-testing seam: `renderHook` + a `QueryClientProvider` wrapper with mocked
  auth store and `userApi`.
- Data hooks with real decision logic: `useProducts` (routes to the right
  `productApi` method across the multi-select vs legacy single-select paths),
  `useStores` (search-vs-getAll branch + `getNextPageParam` pagination on the
  infinite query), `useAuthStoreSync` (mirrors the better-auth session into the
  auth store — field mapping, `isPremium` default, pending no-op, clear-on-empty),
  and `usePlatformSettings` (the `"Cheebo"`/null fallbacks).
- `StoreCard` component (props-driven, no new seam — render + `MemoryRouter`,
  like `ProductCard`): the `isSaleActive` rule (enabled AND positive discount
  AND not expired), `resolveUrl` (absolute http passes through vs bare/nested
  filenames rewritten under `/uploads/stores`), the banner fallback chain
  (thumbnail → logo → placeholder), custom-vs-default sale label, the `_count`
  item-count badge, and the slug link.
- `NotificationBell` component: the unread-badge cap (hidden at 0, exact count,
  `"99+"` past 99), the loading / empty / list states, mark-read-only-when-unread
  on click, and the bulk "Mark all read" action (shown only when unread). The
  Radix Popover/ScrollArea primitives are stubbed inline (same convention the
  `CheckoutPage` test uses for Stripe `Elements`) so the test targets the
  component's branching, not Radix's portal/open mechanics.
- Frontend suite 21 → 108 tests; lint + `tsc -b` clean. (`tsc` caught a
  `SortOption` literal typo the Vitest/esbuild transform did not — run both.)

Deliberately out of scope for #10 (would assert shape, not behaviour): the thin
passthrough hooks (`useFeatured`/`useMyOrders`/`useProduct`/etc. — query wraps
api + `enabled` guard), the `useNotifications` SSE/mutation wiring, and
presentational-only components/pages.

## Phase 3 — Tests (done)

Issue #9. Raised backend coverage from **63% → 83% statements** (lines 62% →
82%), past the 80% target. 335 tests passing, lint clean.

- Added characterization specs for the previously thin service layer: the four
  taxonomy services, `store.service` and `product.service` (query / mutation /
  recommendation paths), `user.service`, `settings`, `product-image`, `stripe`,
  `chat`, and `analytics`.
- Added specs for the security-relevant pure utilities `validate-env` and
  `database-url`.
- Tests assert external behaviour (HTTP/return shape, which collaborator was
  called) via `toHaveBeenCalledWith`/`objectContaining`, not internals, so they
  survive refactors.

## Phase 2 — Backend correctness & consistency (done)

Issue #8. Targeted, high-value fixes; the fuzzier items were investigated and
either fixed or consciously deferred.

### Fixed

- **Role denials now return `403`, not `401`** (guard throws `ForbiddenException`
  for an authenticated user lacking the required role). `401` stays reserved for
  missing/invalid sessions. This also fixes a UX bug: the frontend redirects to
  `/login` on `401`, which was wrong for a logged-in user hitting an admin route.
  *(Resolves Phase 1 carry-forward item.)*
- **Misspelled route fixed.** `category/category-names-and-subcategories-names`
  is now the canonical path; the old `categoy-...` spelling is kept as a
  deprecated alias (same handler) so nothing breaks. Frontend client updated to
  the correct path. *(Resolves Phase 1 carry-forward item.)*
- **Removed the dead `order-items` CRUD module** (backend controller/module/DTOs
  + frontend API client). It was admin-only and unused — order items are created
  transactionally during checkout. The `OrderItem` type is retained.

### Investigated, deferred (not a defect now)

- **User-endpoint over-fetching.** `userService.findAll()`/`findOne()` eagerly
  `include`d all stores + orders on every call. **Resolved** (post-sweep
  follow-up): confirmed no consumer reads the relations — the methods are typed
  `Promise<User>` (scalar-only), the admin UI uses the projected `/user/display`
  and `/user/users-with-emails` endpoints, and `getAll`/`getById` are never
  called from the frontend — then removed both `include`s. The remaining callers
  (display/with-emails projections, existence checks in update/ban/delete) are
  unchanged. Two specs lock in the trimmed queries.
- **Error handling.** Spot-check found services already use appropriate Nest
  exceptions (`NotFound`/`Conflict`/`Forbidden`); no concrete inconsistency to
  fix.

## Phase 1 — Security / access control (done)

Issues #3–#7. The backend moved from **opt-in** route guards to
**deny-by-default**: `AuthGuard` is now a global guard, every route requires a
session unless marked `@Public()`, and role-restricted routes declare
`@Roles(...)`. Net result after the phase: 36 public routes, 42 role-locked
routes, 0 silently-public mutations.

### Fixed

- **Whole `user` controller was unauthenticated** — anyone could list every
  user *with emails*, and create/update/delete/get any account. Now admin-only.
- **`user` ban/unban had `AuthGuard` but no role check** — any signed-in user
  could ban anyone, despite the "Admin only" label. Now `@Roles('ADMIN')`.
- **`category` / `sub-category` / `product-tag` mutations were fully open** —
  anyone could create/edit/delete the catalogue taxonomy. Now admin-only.
- **`home` featured PUTs were open** — anyone could rewrite the home page's
  featured products/stores. Now admin-only.
- **`store-status-log` create/update/delete + non-scoped reads were open.**
  Now admin-only; the seller-scoped dashboard read stays for authenticated
  sellers.
- **`product-image` direct CRUD was open.** Reads public, mutations admin-only.
- Removed redundant per-route `@UseGuards(AuthGuard)` across all controllers
  (now covered by the global guard); guard usage is uniform.
- AI-review endpoints (`product`/`store`) are `@Public` + `ApiKeyGuard`, so the
  global session guard is skipped and the API key (n8n) governs access.

### Carried forward to later phases

- **Role-mismatch returns `401`, not `403`.** The guard throws
  `UnauthorizedException` for insufficient permissions. `403 Forbidden` is the
  correct status for an authenticated-but-not-allowed caller, and it also
  matters for UX: the frontend axios interceptor redirects to `/login` on
  `401`, which is wrong for a logged-in user hitting an admin route.
  *(Phase 2 — change to `ForbiddenException`.)*
- **`GET /product/recommended` can't personalise.** It is public, so
  `request.user` is never populated and the handler always falls back to
  best-sellers — even for logged-in users. This pre-dates the sweep (no guard
  ran before either). *(Phase 2 — decide whether optional-auth personalisation
  is wanted.)*
- **Misspelled route** `category/categoy-names-and-subcategories-names`.
  *(Phase 2 — rename with a backward-compatible alias + frontend update.)*
- **Possibly-redundant endpoints** to confirm/remove: `user` `POST /`
  (registration flows through better-auth), the `order-items` CRUD controller
  (items are created transactionally during checkout), and `product-image`
  direct CRUD (vs `POST /product/:id/image`). *(Phase 2.)*
- **Pre-existing eslint warning** in `auth.ts:11` (`no-unsafe-argument` on
  `new PrismaClient({ adapter } as any)`). *(Phase 2 cleanup.)*

### Testing notes

- New seam: a shared Reflector-aware `TestAuthGuard` (`backend/test/`)
  registered as the global guard in controller specs, honouring `@Public` and
  `@Roles`. Controller specs assert the authorization *decision* (allowed vs
  blocked, service called or not); a blocked request surfaces as `403` via the
  test guard.
- New full-app HTTP smoke (`src/global-guard.spec.ts`) boots the whole
  `AppModule` and exercises the **real** guard wiring — this is the source of
  truth for production status codes (`401` for unauthenticated/forbidden).
- Suite: 212 tests passing; lint clean (0 errors).
