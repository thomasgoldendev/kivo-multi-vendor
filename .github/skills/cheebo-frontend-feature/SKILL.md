---
name: cheebo-frontend-feature
description: "Add a new frontend feature to the Cheebo React/Vite app. Use when creating new API modules, TanStack Query hooks, Zustand stores, pages, or components. Covers: axios API module pattern, React Query v5, Zustand v5, React Router v7 routes, shadcn/ui components, Tailwind CSS v4, react-hook-form + zod forms, TypeScript types."
argument-hint: "Describe the feature (e.g. 'review list page with ratings')"
---

# Cheebo Frontend Feature Skill

## Tech Stack
- **React 18** + **TypeScript** + **Vite**
- **axios** API client (`src/lib/axios.ts`) — base URL from `VITE_API_URL`, 401 → redirect `/login`
- **better-auth** for session management (`src/lib/auth-client.ts`) — `useSession`, `signIn`, `signOut`, `signUp`, `sendVerificationEmail`
- **@tanstack/react-query v5** for server state — global `staleTime: 1min`, `retry: 1`
- **zustand v5** for client state
- **react-router-dom v7** for routing
- **shadcn/ui** (Radix UI + Tailwind CSS v4) for UI components
- **react-hook-form** + **zod v4** for forms
- **sonner** for toast notifications

---

## What's Already Built

### Routes & Pages

| Route | Component | Access |
|---|---|---|
| `/` | `Home.tsx` | Public |
| `/stores` | `Stores.tsx` | Public |
| `/stores/:storeId` | `StorePage.tsx` | Public |
| `/products` | `ProductsPage.tsx` | Public |
| `/product/:productId` | `ProductPage.tsx` | Public |
| `/cart` | `CartPage.tsx` | Public |
| `/checkout` | `CheckoutPage.tsx` | Public |
| `/order-success` | `OrderSuccessPage.tsx` | Public |
| `/upgrade` | `UpgradePage.tsx` | Public |
| `/upgrade-success` | `UpgradeSuccessPage.tsx` | Public |
| `/login` | `Login.tsx` | Public |
| `/register` | `Register.tsx` | Public |
| `/email-verified` | `EmailVerified.tsx` | Public |
| `/dashboard` | `dashboard/admin/Dashboard.tsx` | `RoleRoute` (ADMIN \| SELLER) |

**Store Templates** (`pages/store-templates/`): `ClassicTemplate`, `DefaultTemplate`, `MinimalTemplate`, `ModernTemplate`

**Dashboard Panels** (`pages/dashboard/admin/panels/`): `AnalyticsPanel`, `CategoriesPanel`, `CustomizePanel`, `HomePagePanel`, `OrdersPanel`, `ProductTagsPanel`, `ProductVerificationPanel`, `ProductsPanel`, `SettingsPanel`, `StoreAnalyticsPanel`, `StoreStatusLogsPanel`, `StoreVerificationPanel`, `StoresPanel`, `SubCategoriesPanel`, `UsersPanel`, `VerificationPanel`

### Existing API Modules (`src/api/`)

Do not re-create these — extend them if needed:

| Export | Methods |
|---|---|
| `storeApi` | `getAll`, `getDashboard`, `search`, `getNames`, `getById`, `getPageData`, `create`, `update`, `changeStatus`, `remove`, `uploadLogo`, `uploadThumbnail` |
| `productApi` | `getAll`, `getDashboard`, `getByStore`, `getByStoreCards`, `getByCategories`, `getByCategory`, `getByCategoryAndSubcategory`, `getStoreCategories`, `getById`, `search`, `create`, `update`, `remove`, `ban`, `unban`, `verify`, `uploadImage` |
| `orderApi` | `getAll`, `getDashboard`, `getById`, `create`, `updateStatus`, `remove` |
| `userApi` | `getAll`, `getDisplay`, `getWithEmails`, `getById`, `create`, `update`, `remove`, `ban`, `unban`, `uploadAvatar`, `upgradePremium`, `getPremiumStatus` |
| `categoryApi` | `getAll`, `getNames`, `getNamesAndSubcategories`, `getById`, `create`, `update`, `remove` |
| `subCategoryApi` | `getAll`, `getById`, `create`, `update`, `remove` |
| `productTagApi` | `getAll`, `getById`, `create`, `update`, `remove` |
| `productImageApi` | `getAll`, `getById`, `create`, `update`, `remove` |
| `orderItemApi` | `getAll`, `getById`, `create`, `update`, `remove` |
| `storeStatusLogApi` | `getAll`, `getDashboard`, `getById`, `create`, `update`, `remove` |
| `homeApi` | `getFeatured`, `getFeaturedIds`, `setFeaturedProducts`, `setFeaturedStores` |
| `analyticsApi` | `getSummary` (admin), `getStoreSummary` (seller) |
| `notificationApi` | `getAll(page)`, `getUnreadCount`, `markRead(id)`, `markAllRead` |
| `chatApi` | `send(message, sessionId)` |
| `settingsApi` | `getSettings`, `uploadLogo`, `setPlatformName` |

### Existing Hooks (`src/hooks/`)

Do not re-create these:

| Hook file | Exports |
|---|---|
| `useAdminDashboard` | `useAdminProducts`, `useAdminStores`, `useAdminOrders`, `useAdminStoreStatusLogs`, `useAdminCategories`, `useAdminSubCategories`, `useAdminProductTags`, `useAdminUsers`, `useAdminStoreNames`, `useAdminUserEmails`, `useAdminCategoryNames`, `useAdminAllProductTags`, `useAdminAnalytics`, `useAdminSellerAnalytics` |
| `useAuthStoreSync` | Syncs better-auth session → Zustand `useAuthStore` |
| `useFeatured` | Featured products + stores for home page (5min stale) |
| `useIsPremium` | `{ isPremium, premiumExpiresAt, isLoading }` (5min stale) |
| `useNotifications` | `useUnreadCount` (30s poll), `useNotifications(page)`, `useMarkRead`, `useMarkAllRead`, `useNotificationStream` (SSE) |
| `usePlatformLogo` / `usePlatformSettings` | `{ logoUrl, platformName }` (10min stale) + mutations |
| `useProduct(id)` | Single product |
| `useProducts(params)` | Multi/single category filter |
| `useStorePage` | `useStorePageData`, `useStoreCategories`, `useStoreProducts` |
| `useStores(search)` | Paginated stores list |
| `useIsMobile` | `boolean` for `< 768px` |

### Existing Zustand Stores (`src/stores/`)

| Store | State |
|---|---|
| `useAuthStore` | `{ user: AuthUser\|null, isAuthenticated }` — `setUser`, `clearUser` |
| `useCartStore` | `{ items: CartItem[] }` — `addItem`, `removeItem`, `updateQuantity`, `clearCart` — persisted to `localStorage["cheebo-cart"]` |
| `useAdminStore` | `{ activeTab: AdminTab }` — 14 panel names — `setActiveTab` |
| `useCategoryStore` | `{ categories: CategoryWithSubs[], loaded }` — lazy `load()` deduped |

### Types (`src/types/index.ts`)

All models defined here as TypeScript interfaces. Key types:

```ts
type UserRole = 'CUSTOMER' | 'SELLER' | 'ADMIN'
type StoreStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'REJECTED'
type StoreTemplate = 'DEFAULT' | 'MINIMAL' | 'MODERN' | 'CLASSIC'
type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED'
type ProductStatus = 'AVAILABLE' | 'UNAVAILABLE'
type VerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED'
type StoreStatusReason = 'VIOLATION_OF_TERMS' | 'EMAIL_VERIFICATION' | 'LEGAL_DOCUMENTS' | 'PAYMENT_ISSUES' | 'SCAM_SUSPICION' | 'STORE_ACTIVATION' | 'OTHER'

interface PaginatedResult<T> { data: T[]; meta: { total: number; page: number; limit: number; totalPages: number } }
// Also: User, Store, Category, SubCategory, Product, ProductImage, ProductTag, Order, OrderItem, StoreStatusLog
```

### Constants (`src/constants/enums.ts`)

```ts
PREMIUM_TEMPLATES = ['DEFAULT', 'MODERN']  // MINIMAL and CLASSIC are free
ADMIN_ONLY = ['ADMIN']
SELLER_ONLY = ['SELLER']
ADMIN_AND_SELLER = ['ADMIN', 'SELLER']
formatStoreStatusReason(reason)  // replaces _ with spaces
formatOrderStatus(status)        // title-cases
```

### Components (non-UI, `src/components/`)

`Navbar`, `AdminSidebar`, `AiChat`, `NotificationBell`, `PlatformHead` (SEO/title), `ProductCard`, `StoreCard`, `SearchBar`, `StoreFilterSidebar`

UI primitives live in `src/components/ui/` — ~55 shadcn/ui components (button, card, dialog, sheet, table, form, input, select, badge, skeleton, sidebar, chart, tooltip, dropdown-menu, tabs, separator, sonner, etc.)

---

## Procedure

### 1. Add types to `src/types/index.ts`

All shared model interfaces live in one file. Append new types here:

```ts
// Add to src/types/index.ts
export interface Review {
  id: number;
  productId: number;
  userId: string;
  rating: number;
  comment: string;
  createdAt: string;
  // relations
  user?: User;
  product?: Product;
}

// Paginated responses always use this generic wrapper
// PaginatedResult<T> is already defined — reuse it
```

Extended/summary types (e.g. `ReviewSummary`) belong **in the API file**, not `types/index.ts`.

### 2. Create the API module in `src/api/`

One file per domain, exporting a named object of arrow functions. All return `r.data` (unwrap axios response).

```ts
// src/api/review.api.ts
import { api } from '../lib/axios';
import type { PaginatedResult } from '../types';

export interface ReviewSummary {   // local extended type — stays in the api file
  id: number;
  rating: number;
  comment: string;
  user: { id: string; name: string };
}

export interface CreateReviewPayload {
  productId: number;
  rating: number;
  comment: string;
}

export const reviewApi = {
  getByProduct: (productId: number, page = 1, limit = 10) =>
    api.get<PaginatedResult<ReviewSummary>>(`/review/product/${productId}`, { params: { page, limit } }).then(r => r.data),

  create: (data: CreateReviewPayload) =>
    api.post<ReviewSummary>('/review', data).then(r => r.data),

  update: (id: number, data: Partial<CreateReviewPayload>) =>
    api.patch<ReviewSummary>(`/review/${id}`, data).then(r => r.data),

  remove: (id: number) =>
    api.delete<void>(`/review/${id}`).then(r => r.data),
};
```

3. **Export from the barrel** in `src/api/index.ts`:
```ts
export * from './review.api';
```

### 3. Create TanStack Query hooks in `src/hooks/`

One file per domain. Use `useQuery` for reads, `useMutation` for writes.

```ts
// src/hooks/useReviews.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reviewApi, type CreateReviewPayload } from '../api/review.api';
import { toast } from 'sonner';

// ── Queries ──────────────────────────────────────────────────────
export function useProductReviews(productId: number, page = 1) {
  return useQuery({
    queryKey: ['reviews', 'product', productId, page],
    queryFn: () => reviewApi.getByProduct(productId, page),
    staleTime: 1000 * 60,   // match global queryClient staleTime (1 min)
  });
}

// ── Mutations ─────────────────────────────────────────────────────
export function useCreateReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateReviewPayload) => reviewApi.create(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['reviews', 'product', variables.productId] });
      toast.success('Review submitted!');
    },
    onError: () => {
      toast.error('Failed to submit review.');
    },
  });
}
```

**Key rules:**
- `queryKey` arrays: `['entity', 'scope', id, ...params]` — keep consistent for invalidation
- `staleTime: 1000 * 60` (1 min) matches the global `queryClient` config
- `toast.success` / `toast.error` from `sonner` for user feedback on mutations
- `queryClient.invalidateQueries` on mutation success to refresh related lists

### 4. Zustand store (client state only)

Only create a Zustand store for **UI state** or **persisted client data** (cart, auth, preferences). Server data belongs in React Query.

```ts
// src/stores/review.store.ts
import { create } from 'zustand';

interface ReviewState {
  selectedRating: number | null;
  setSelectedRating: (rating: number | null) => void;
}

export const useReviewStore = create<ReviewState>((set) => ({
  selectedRating: null,
  setSelectedRating: (rating) => set({ selectedRating: rating }),
}));
```

For **persisted** stores (like cart), add the `persist` middleware:
```ts
import { persist } from 'zustand/middleware';
export const useReviewStore = create<ReviewState>()(
  persist((set) => ({ ... }), { name: 'cheebo-reviews' })
);
```

### 5. Create a page in `src/pages/`

Pages are default-exported function components. They **manually render `<Navbar />`** — no layout wrapper component.

```tsx
// src/pages/ReviewsPage.tsx
import { useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useProductReviews } from '../hooks/useReviews';
import { Skeleton } from '../components/ui/skeleton';

export default function ReviewsPage() {
  const { productId } = useParams<{ productId: string }>();
  const { data, isLoading } = useProductReviews(Number(productId));

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        {isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <ul className="space-y-4">
            {data?.data.map((review) => (
              <li key={review.id} className="p-4 border rounded-lg">
                <p className="font-semibold">{review.user.name}</p>
                <p className="text-sm text-muted-foreground">{review.comment}</p>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
```

### 6. Add the route in `src/routes/index.tsx`

```tsx
import ReviewsPage from '../pages/ReviewsPage';

// Inside the <Routes> block:

// Public route — add directly
<Route path="/product/:productId/reviews" element={<ReviewsPage />} />

// Protected route — wrap in RoleRoute
<Route element={<RoleRoute allowedRoles={ADMIN_AND_SELLER} redirectTo="/" />}>
  <Route path="/my-reviews" element={<MyReviewsPage />} />
</Route>
```

Role constants are defined in `src/constants/enums.ts`:
- `ADMIN_ONLY` — `['ADMIN']`
- `SELLER_ONLY` — `['SELLER']`
- `ADMIN_AND_SELLER` — `['ADMIN', 'SELLER']`

### 7. Forms with react-hook-form + zod

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '../components/ui/form';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';

const reviewSchema = z.object({
  rating: z.number().min(1).max(5),
  comment: z.string().min(10, 'Comment must be at least 10 characters'),
});
type ReviewForm = z.infer<typeof reviewSchema>;

function ReviewForm({ productId }: { productId: number }) {
  const form = useForm<ReviewForm>({ resolver: zodResolver(reviewSchema) });
  const { mutate, isPending } = useCreateReview();

  const onSubmit = (data: ReviewForm) => mutate({ productId, ...data });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="comment" render={({ field }) => (
          <FormItem>
            <FormLabel>Comment</FormLabel>
            <FormControl><Input {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
        <Button type="submit" disabled={isPending}>Submit</Button>
      </form>
    </Form>
  );
}
```

### 8. UI Components

Use **shadcn/ui** components from `src/components/ui/`. Available: `button`, `card`, `dialog`, `sheet`, `table`, `input`, `select`, `badge`, `skeleton`, `sidebar`, `sonner`, `chart` (recharts), `form`, `tooltip`, `dropdown-menu`, `tabs`, `separator`, etc.

Styling with **Tailwind CSS v4** — use utility classes directly. Use `cn()` from `src/lib/utils.ts` for conditional class merging:
```ts
import { cn } from '../lib/utils';
<div className={cn('base-class', isActive && 'active-class')} />
```

---

## Checklist

- [ ] New types added to `src/types/index.ts` (shared models) or kept in the API file (local/summary types)
- [ ] API module exports a named `xxxApi` object; all methods return `.then(r => r.data)`
- [ ] New API module re-exported from `src/api/index.ts`
- [ ] Hooks use `useQuery` for reads, `useMutation` for writes
- [ ] Mutation hooks call `queryClient.invalidateQueries` + `toast.success/error`
- [ ] Page renders `<Navbar />` directly — no layout wrapper
- [ ] Route added to `src/routes/index.tsx` (protected via `<RoleRoute>` if needed)
- [ ] Forms use `react-hook-form` + `zod` + shadcn `<Form>` components
- [ ] No direct `api` calls inside components — always go through hooks
