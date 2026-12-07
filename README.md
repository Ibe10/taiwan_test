# Boutique Store: mobile-first shopping cart

A React + TypeScript rebuild of the original single-file product page (kept at
[`legacy/index.original.html`](legacy/index.original.html)). It adds the five
requested cart features and is built from reusable components. It is covered
by unit tests and by end-to-end tests on phone and desktop browsers.

**Scope:** browsing, search, cart and checkout confirmation. **There is no
payment step.** "Place order" ends the flow with an order number.

This file is the project's only documentation.

---

## Contents

1. [Quick start](#quick-start)
2. [Requested features](#requested-features)
3. [Lazy loading](#lazy-loading)
4. [Rate limiting](#rate-limiting)
5. [Project structure](#project-structure)
6. [Component catalogue](#component-catalogue)
7. [Cart state](#cart-state)
8. [Testing](#testing)
9. [Accessibility and mobile](#accessibility-and-mobile)
10. [Configuration](#configuration)
11. [Known limitations](#known-limitations)

---

## Quick start

Requirements: Node.js 20.19+ (developed on Node 26).

```bash
npm install
npm run dev            # http://localhost:5173
```

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server with hot reload |
| `npm run build` | Type-check (`tsc -b`) and build into `dist/` |
| `npm run preview` | Serve the production build on port 4173 |
| `npm run typecheck` | TypeScript only |
| `npm run lint` | ESLint (typescript-eslint + react-hooks) |
| `npm test` | Unit and component tests (Vitest + Testing Library) |
| `npm run e2e` | End-to-end tests (Playwright); builds and serves the app itself |
| `npm run check` | All of the above, in order |

The first e2e run needs the browsers:

```bash
npx playwright install chromium webkit
```

---

## Requested features

### 1. Confirmation dialog for checkout and remove

One reusable `ConfirmDialog` is used in three places:

| Trigger | Dialog |
|---|---|
| Trash button on a cart line | "Remove *Wireless Mouse* (2×) from your cart?" (danger style; Cancel is focused first) |
| "−" when the quantity is already 1 | The same remove dialog. The item is never deleted silently. |
| Checkout button | "You are ordering **3 items** for a total of **NT$18,897**." → **Place order** |

While an order is being placed, the confirm button shows a spinner and the
dialog cannot be dismissed. On success the cart empties and the drawer shows
an order confirmation with an order number. Checkout is disabled when the
cart is empty, which replaces the original `alert()`.

A dialog closes on **Cancel**, **×**, **Esc**, or a tap on the backdrop.

### 2. Notification when an item is added

Each add shows a toast, for example "Added to cart — 3 × Smart Watch", with a
**View cart** action. Toasts stack (at most three), disappear after 3 seconds,
and are announced by screen readers through a polite live region. Warnings
use the same component:

- **Limit reached**: the item is already at the maximum of 99.
- **Slow down**: too many adds in a short time (see [Rate limiting](#rate-limiting)).

### 3. Total quantity in the cart

`totalQuantity` is the sum of quantities, not the number of lines: 3 mice + 2
keyboards = **5**. It drives three places:

- the badge on the header's cart button;
- the drawer title, "Your cart (5)";
- the checkout summary.

The cart button's accessible name includes the count ("Open cart, 5 items").

### 4. Search box

The search box sits in the sticky header and stays reachable while scrolling.
Matching is case-insensitive and finds the text anywhere in the product name
("SPEAKER" finds *Desktop Speaker* and *Bluetooth Speaker*).

- Typing is debounced (250 ms), so the catalogue is queried once per pause instead of once per keystroke.
- A search with no results shows an empty state with a **Clear search** button.
- Search goes through the same paginated product API as the main list.

### 5. Quantity could not be updated more than once

**Root cause in the original page.** The `+` and `−` buttons called
`updateCartDisplay()`, which replaced the cart's `innerHTML`. The button that
was clicked was therefore removed from the DOM before the click reached the
page-wide "click outside closes the cart" listener. In that listener,
`e.target.closest('.cart-sidebar')` returned `null` for the detached button,
so the cart **closed after every single click**. Changing a quantity by 3
meant reopening the cart three times.

**Fix:**

- There is no document-level "click outside" listener any more. The drawer is a native `<dialog>` and closes only when **both** the press and the release land on its backdrop, or on Esc or the × button.
- React updates the cart rows in place instead of rebuilding them as HTML strings.

**Also added:**

- **The quantity can be typed.** It is committed on Enter or blur and limited to 1–99; text that is not a number reverts to the previous value. Arrow keys step the value up and down.
- **The same `QuantityStepper` is on every product card**, so you can choose 3 and add 3 in one tap.
- **Adds of the same product merge.** The total is capped at 99.

The e2e suite includes a regression test: three `+` taps in a row leave the
drawer open and the quantity at 4.

---

## Lazy loading

### Code splitting

The cart drawer, the confirmation dialog and the order-success view are
separate chunks (`React.lazy` + `Suspense`). The first page load downloads
none of them:

```
dist/assets/index-*.js            ~240 kB   app shell, product list
dist/assets/CartDrawer-*.js        ~6 kB    loaded when the cart is opened
dist/assets/ConfirmDialog-*.js     ~1 kB    loaded when a dialog is needed
dist/assets/CheckoutSuccess-*.js   ~1 kB
```

The drawer chunk is prefetched as soon as the pointer or keyboard focus
reaches the cart button, so it is usually ready before the tap lands. The
dialog and success chunks are prefetched shortly after the drawer opens.

### Images

`LazyImage` waits until its frame is within 200 px of the viewport before it
requests the image. It uses an `IntersectionObserver`, with native
`loading="lazy"` as a second layer. While waiting it shows a shimmer
skeleton, then fades the image in. A broken image falls back to a
placeholder. The frame has a fixed aspect ratio, so nothing shifts as images
arrive. All product images are local SVGs in `public/products/`.

### Infinite scroll

The catalogue has 24 products, served 8 per page. A sentinel element below
the grid loads the next page when it scrolls near the viewport
(`useInfiniteScroll`). If the sentinel is still visible after a page loads,
the next page loads as well. A **Load more** button is kept as a fallback.

---

## Rate limiting

There is no backend, so the limits are enforced inside the mock API modules.
They use the same contract a real server would: the call throws
`RateLimitError` (`status: 429`, `retryAfterMs`). The UI therefore already
handles a real 429.

The limiter (`src/lib/rateLimiter.ts`) is a **sliding-window log**. It keeps
the timestamps of accepted calls and allows a new call while fewer than
`limit` fall inside the window. Rejected calls are not recorded, so pressing
the button again does not extend the wait.

| Action | Limit | What the user sees |
|---|---|---|
| Product list / search | 10 requests / 10 s | "Too many searches — retrying automatically in Ns…"; the request is retried when allowed |
| Add to cart | 8 adds / 5 s | "Slow down" warning toast with the wait time; the cart does not change |
| Checkout | 3 attempts / 60 s | The dialog shows "Try again in Ns" and disables **Place order** until the countdown ends |

The debounce keeps normal typing far below the search limit. Checkout also
has an in-flight guard: a second tap while an order is being placed receives
the same pending order, so a double tap never creates two orders.

All limits are defined in [`src/config/limits.ts`](src/config/limits.ts).

---

## Project structure

```
index.html                    Vite entry
legacy/index.original.html    the original page, unchanged
public/products/*.svg         product images (generated, local)
src/
  main.tsx, App.tsx           bootstrapping; header, search, cart button, drawer mount
  config/limits.ts            every tunable number
  styles/                     design tokens + global/mobile layout
  components/ui/              generic, reusable, no shop knowledge
  features/products/          catalogue, mock API, list hook, card, grid
  features/cart/              reducer, selectors, context, drawer, order API
  lib/                        rate limiter, hooks (debounce, countdown, infinite scroll), formatting
  test/setup.ts               Vitest setup
e2e/
  fixtures.ts                 ShopPage page object (all specs use it)
  shop.spec.ts                end-to-end scenarios
```

Rules followed:

- `components/ui/` knows nothing about products or carts. Feature code composes those components and passes data and callbacks in.
- Each component imports its own CSS. Components are imported from their own files; there is no barrel `index.ts`, because a barrel's CSS side effects would pull the lazy chunks back into the main bundle.
- Product names are rendered as text, never through `innerHTML`.

---

## Component catalogue

All components are in `src/components/ui/`.

### `Button`

| Prop | Type | Default | Notes |
|---|---|---|---|
| `variant` | `'primary' \| 'secondary' \| 'danger' \| 'ghost'` | `'primary'` | |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | `md` is 44 px tall (touch target) |
| `loading` | `boolean` | `false` | Shows a spinner, sets `aria-busy`, blocks clicks |
| `block` | `boolean` | `false` | Full width |
| `icon` | `ReactNode` | | Shown before the label |
| …rest | `ButtonHTMLAttributes` | | `type` defaults to `button` |

### `IconButton`

`icon: IconName` and `aria-label: string` are **required**, because an icon
alone has no accessible name. Optional: `variant` (`ghost`/`filled`), `size` (`sm`/`md`).

### `Icon`

`<Icon name="cart" size={20} />`. Outline icons come from one registry in
`Icon.tsx` (`cart`, `close`, `search`, `plus`, `minus`, `trash`, `check`,
`alert`, `info`). Add new icons there, not inline in views.

### `Badge`

`count`, `max` (default 99, shown as "99+" above it), `hideZero` (default
true). It is decorative (`aria-hidden`); put the count in the owning
control's label.

### `Dialog`

Modal built on the native `<dialog>` and `showModal()`. The browser provides
the top layer, focus containment, an inert background and Esc.

| Prop | Type | Notes |
|---|---|---|
| `open` | `boolean` | The parent owns visibility |
| `onClose` | `() => void` | Called for Esc, ×, or a backdrop tap |
| `title` | `ReactNode` | Becomes the accessible name |
| `footer` | `ReactNode` | Sticky action area |
| `placement` | `'center' \| 'right'` | `center` is a bottom sheet on phones and a card on wider screens; `right` is a drawer |
| `dismissible` | `boolean` | `false` ignores Esc, the backdrop and × (e.g. while saving) |
| `showCloseButton`, `role`, `data-testid` | | `data-testid` also derives `${id}-close` |

Focus returns to the element that opened the dialog. A `close` event caused
by the component's own cleanup (unmount, StrictMode remount) is ignored; only
real close requests reach `onClose`. The page behind does not
scroll while a dialog is open.

### `ConfirmDialog`

`open`, `title`, `message`, `onConfirm`, `onCancel`, `confirmLabel`,
`cancelLabel`, `tone` (`default`/`danger`), `busy`, `confirmDisabled`,
`notice` (inline alert above the buttons), `data-testid` (derives `-confirm`,
`-cancel`, `-notice`).

### `Drawer`

`Dialog` with `placement="right"`. It is 420 px wide and full screen below 480 px.

### `ToastProvider` / `useToast`

```tsx
const { show, dismiss } = useToast();
show({ title: 'Added to cart', message: '2 × Smart Watch', tone: 'success',
       action: { label: 'View cart', onClick: openCart }, durationMs: 3000 });
```

`tone` is one of `success`, `warning`, `error`, `info`. `ToastProvider`
accepts `max` (default 3).

### `SearchInput`

A controlled component: `value` and `onChange` (raw text), plus `onSearch`,
which receives the trimmed text after `delayMs` (default 250). The clear
button searches immediately. Enter closes the on-screen keyboard.

### `QuantityStepper`

| Prop | Notes |
|---|---|
| `value`, `onChange` | Controlled |
| `min`, `max` | Default 1–99 |
| `label` | Accessible group name, e.g. "Quantity of Smart Watch" |
| `onDecrementBelowMin` | If given, "−" stays enabled at `min` and calls this (the cart opens the remove dialog); otherwise "−" is disabled at `min` |
| `size`, `disabled`, `data-testid` | `data-testid` derives `-decrement`, `-input`, `-increment` |

### `LazyImage`

`src`, `alt`, `fallbackSrc`, `aspectRatio` (default `4 / 3`), `rootMargin`
(default `200px`), `className`.

### `EmptyState`, `Spinner`

`EmptyState` takes `icon`, `title`, `description`, `action` and `tone`
(`neutral`/`warning`). `Spinner` takes `size` and `label`; pass `null` when
the parent already announces the loading.

### Hooks and utilities (`src/lib/`)

| Name | Purpose |
|---|---|
| `createRateLimiter`, `RateLimitError`, `assertWithinLimit` | Sliding-window limiter and the 429-style error |
| `useDebounce(value, ms)` | Debounced value |
| `useCountdown()` | `{ seconds, active, start(ms), cancel() }` for retry countdowns |
| `useInfiniteScroll(onLoadMore, { enabled })` | Returns a ref for the sentinel element |
| `formatPrice(n)` | `2999` → `NT$2,999` |
| `sleep(ms, signal)` | Abortable delay used by the mock APIs |

---

## Cart state

`features/cart/cartReducer.ts` is a pure reducer:

| Action | Effect |
|---|---|
| `add { product, quantity }` | New line, or merge into the existing one; capped at 99 |
| `setQuantity { productId, quantity }` | Clamped to 1–99. It never deletes the line |
| `remove { productId }` | Deletes the line (only after confirmation in the UI) |
| `clear` | Empties the cart (after a successful order) |

`CartProvider` exposes `lines`, `totalQuantity`, `totalPrice`,
`addItem(product, qty)`, `setQuantity`, `removeItem` and `clear` through
`useCart()`.

`addItem` returns one of:

- `{ status: 'added', quantity, capped }`
- `{ status: 'at-max' }`
- `{ status: 'rate-limited', retryAfterMs }`

The caller picks the right toast from that result. `addItem` keeps the same
identity across renders, so memoised product cards do not re-render when the
cart changes.

Derived numbers live in `selectors.ts` (`totalQuantity`, `totalPrice`,
`lineTotal`).

---

## Testing

### Unit and component tests (`npm test`)

64 tests in `src/**/*.test.ts(x)` cover:

- **rate limiter**: window boundaries, `retryAfterMs`, rejected calls not recorded;
- **cart reducer and selectors**: merging, capping, clamping, immutability;
- **mock product API**: filtering, pagination, 429, abort;
- **order API**: double-submit guard, 429;
- **CartProvider**: capping and the add rate limit;
- **UI components**: `QuantityStepper` (repeated increments, typing, clamping, reverting), `ConfirmDialog` (Esc, backdrop vs inside click, busy), `Toast` (live region, auto-dismiss, action, max), `SearchInput` (debounce, clear).

### End-to-end tests (`npm run e2e`)

Playwright runs `e2e/shop.spec.ts` on four projects:

- **mobile-chrome** (Pixel 7), against the production build
- **mobile-safari** (iPhone 14, WebKit), against the production build
- **desktop-chrome**, against the production build
- **dev-strictmode** (Pixel 7), against the Vite dev server on port 5174

That is 16 scenarios × 3 + 14 = 62 tests. The dev project skips the two
lazy-loading checks, because chunk file names only exist in the build.

The dev project exists because React `StrictMode` (dev only) mounts, unmounts
and remounts every component. An early version of `Dialog` called
`dialog.close()` in its cleanup, and the browser's asynchronous `close` event
was then taken as "the user closed it", so **the cart would not open under
`npm run dev`** while every test on the build passed. jsdom does not
reproduce that event timing, so only a real browser on the dev server catches
it. All of them talk to the page through the
`ShopPage` page object in `e2e/fixtures.ts`.

| Area | Scenarios |
|---|---|
| Product list | loading state → first page; infinite scroll to all 24 |
| Search | case-insensitive filter; empty state + clear |
| Add / count | toast text, badge and drawer totals; "View cart" action |
| Quantity (bug 5) | `+` ×3 keeps the drawer open → 4; typing 10 updates line and cart totals |
| Dialogs | "−" at 1 → cancel keeps / confirm removes; trash; checkout → busy → success; Esc and disabled checkout |
| Lazy loading | no `CartDrawer` chunk request before the cart opens; off-screen images not requested until scrolled into view |
| Rate limiting | 9 rapid adds → "Slow down" and a badge of 8; 4th checkout → countdown and disabled button |

Run a single project with `npx playwright test --project=mobile-safari`, or
debug interactively with `npm run e2e:ui`. The three build projects passed
three repeated runs (`--repeat-each=3`, 144/144).

---

## Accessibility and mobile

- **Layout.** Mobile-first: the grid has 1 column on phones, then 2, 3 and 4 columns at 480, 768 and 1024 px. The original fixed `width: 1200px` is gone. On phones, dialogs are bottom sheets and the cart is full screen. Safe-area insets are respected.
- **Touch and input.** Touch targets are at least 44 px. Inputs use a 16 px font so iOS does not zoom on focus. The quantity field uses `inputMode="numeric"`, which opens the number pad.
- **Semantics.**
  - Native `<dialog>` handles focus trapping and Esc, and the dialog title is its accessible name.
  - Confirmations use `alertdialog`.
  - Toasts sit in an `aria-live="polite"` region.
  - The search sits in a `role="search"` landmark with a label.
  - Icon-only buttons have labels.
- **Reduced motion.** Animations are switched off under `prefers-reduced-motion`.

---

## Configuration

`src/config/limits.ts`:

```ts
QUANTITY = { min: 1, max: 99 }
PAGE_SIZE = 8
SEARCH_DEBOUNCE_MS = 250
TOAST_DURATION_MS = 3000
RATE_LIMITS = { products: 10 / 10 s, addToCart: 8 / 5 s, checkout: 3 / 60 s }
LATENCY_MS = { products: 600, checkout: 1000 }   // simulated network delay
```

---

## Known limitations

- **The APIs are mocks.** `productApi.ts` and `orderApi.ts` simulate latency in the browser. To connect a backend, replace their bodies with `fetch` calls; the rest of the app depends only on their signatures and on `RateLimitError`.
- **Client-side rate limits are a UX guard, not security.** Anyone can bypass them by reloading the page or editing the code. A real deployment must enforce the limits on the server; the UI already understands its 429 answers.
- **The cart is not persisted.** It is lost on reload.
- **The cart stops at order placement.** There is no payment, shipping or account.
