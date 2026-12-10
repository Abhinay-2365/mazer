# ShopPulse — an e-commerce admin built on Mazer

ShopPulse is a customised version of [Mazer](https://github.com/zuramai/mazer), the open-source Bootstrap 5 admin template.
The demo dashboard has been turned into a small store back-office. Every number, chart and table is loaded at runtime, either from a JSON file or from a REST API.

![Dashboard, light theme](docs/screenshots/dashboard-light.png)

| Dark theme | Order details | Customer form | Mobile |
|---|---|---|---|
| ![Dashboard, dark theme](docs/screenshots/dashboard-dark.png) | ![Order detail modal](docs/screenshots/orders-modal.png) | ![Customer form with validation](docs/screenshots/customers-form.png) | ![Dashboard on a phone](docs/screenshots/dashboard-mobile.png) |

## Quick start

Requires Node.js 18 or later.

```bash
npm install
npm run dev          # http://localhost:5173, data read from data/data.json
```

To use the mock REST API instead of the JSON file, run these in two terminals:

```bash
npm run api          # json-server on http://localhost:3001
npm run dev:api      # Vite with VITE_DATA_SOURCE=api
```

The API serves `.api-db/db.json`, a git-ignored copy of the seed data that `npm run api` creates on first run. Changes you make through the app are saved there, and the committed `src/static/data/data.json` is never modified. `npm run api:reset` puts the seed data back.

Production build:

```bash
npm run build        # static site in dist/
npm run preview      # serve dist/ locally
```

> `.npmrc` sets `legacy-peer-deps` and `ignore-scripts`. Upstream Mazer is installed with yarn. With npm, two dependencies break the install: `vite-plugin-static-copy` declares an older Vite peer version, and `summernote` runs `husky install` on postinstall.

## Pages

| Page | What it shows |
|---|---|
| **Dashboard** (`index.html`) | KPI cards with month-over-month change, a revenue and orders chart with a 3M / 6M / 12M range filter, a sales-by-category donut, recent orders and top products |
| **Orders** (`orders.html`) | Every order in a searchable, sortable, paginated table. *View* opens a modal with the customer, line items and totals. `orders.html#SP-1048` opens that order directly; the dashboard's order links use this. |

| **Customers** (`customers.html`) | Each customer with their order count, total spent and last order date, all worked out from the orders. In API mode you can **add, edit and delete** customers. The form is validated (required fields, email format, name length, duplicate email), deletes ask for confirmation in a SweetAlert2 dialog, and every result is reported with a toast. In JSON mode the page is read-only and says so. |

The demo pages that ship with Mazer are still built and can be opened by URL. They are no longer linked from the sidebar.

## How the data binding works

```
src/static/data/data.json ──► (fetch)  ─┐
                                        ├─► assets/js/shoppulse/api.js ──► dashboard.js / orders.js ──► DOM, ApexCharts, simple-datatables
json-server :3001        ──► (fetch)  ─┘
```

- **`api.js` is the only module that knows where data comes from.** It exports these functions, all of which return Promises:
  - reads: `getKpis()`, `getMonthlySales()`, `getSalesByCategory()`, `getTopProducts()`, `getOrders({ limit })`, `getCustomers()`
  - writes: `createCustomer()` (POST), `updateCustomer()` (PATCH), `deleteCustomer()` (DELETE)
- **Writes need the API.** A static JSON file can't be written to. In JSON mode, `canWrite` is `false`, the UI disables the write actions, and the write functions reject with an explanation.
- The source is chosen at build time with the `VITE_DATA_SOURCE` environment variable. Page code does not change between sources.

  | `VITE_DATA_SOURCE` | Source |
  |---|---|
  | `json` (default) | `data/data.json`, fetched once and cached |
  | `api` | `GET ${VITE_API_URL}/<resource>`; `VITE_API_URL` defaults to `http://localhost:3001` |

- **Errors:** network failures and HTTP errors are turned into readable messages, for example *"Cannot reach the API at http://localhost:3001. Is `npm run api` running?"*. Each dashboard widget loads on its own, so one failed request shows an alert in that card and the rest of the page still works.
- **Loading state:** each container starts with a Bootstrap spinner or placeholder, which is replaced when its data arrives.
- **Safety:** all data is HTML-escaped (`ui.js → escapeHtml`) before it goes into `innerHTML`.
- **Theme-aware charts:** chart colours are read from Bootstrap's CSS variables (`--bs-primary` and so on), so they follow the SCSS theme with no hex values in the JavaScript.

### Data schema (`src/static/data/data.json`)

json-server serves the same file, so each top-level key is also an endpoint, for example `/orders` or `/kpis`.

| Key | Shape |
|---|---|
| `kpis` | `{ period, revenue, orders, newCustomers, avgOrderValue }`, each metric being `{ value, previous }` |
| `salesMonthly` | `[{ month: "2026-11", revenue, orders }]` |
| `salesByCategory` | `[{ category, revenue }]` |
| `topProducts` | `[{ sku, name, category, price, unitsSold, revenue }]` |
| `orders` | `[{ id, date, customer: { id, name, email, city, avatar }, items: [{ sku, product, quantity, price }], subtotal, shipping, total, payment, status }]` |
| `customers` | `[{ id, name, email, city, avatar }]`. `avatar` is `null` for customers added in the app, so the UI shows their initials instead. |

`status` is one of `Pending`, `Processing`, `Shipped`, `Delivered` or `Cancelled`. Each status gets its own badge colour.

## What changed from Mazer

| Area | Change | Files |
|---|---|---|
| Setup | npm install works without yarn | `.npmrc` |
| Data | Sample store data; json-server mock API; `api` and `dev:api` scripts | `src/static/data/data.json`, `package.json` |
| Data layer | ES6 modules: data access, formatters, escaping, status badges, error alerts | `src/assets/js/shoppulse/api.js`, `ui.js` |
| Dashboard | Static profile demo replaced with data-bound KPIs, charts and lists | `src/index.html`, `src/assets/js/shoppulse/dashboard.js` |
| Orders | New page: simple-datatables table styled with Bootstrap 5, plus a detail modal and deep links | `src/orders.html`, `src/assets/js/shoppulse/orders.js` |
| Theme | Teal brand colour in one variable; hard-coded Mazer blue replaced with `$primary` | `src/assets/scss/_brand.scss`, `_variables.scss`, `themes/dark/_variables-dark.scss` |
| Dark mode | Chart axis titles and donut labels were dark-on-dark | `themes/dark/_mazer-dark.scss` |
| Branding | Logo, favicon, page title, footer | `src/assets/static/images/logo/shoppulse-*`, `src/layouts/*`, `src/partials/footer.html`, `vite.config.js` |
| Navigation | Sidebar reduced to the app's own pages | `src/sidebar-items.json` |
| Mock API | API writes go to a git-ignored copy of the seed; `api:reset` script | `scripts/api-db.mjs`, `package.json`, `.gitignore` |
| Customers | New page with create, edit and delete; validated form; SweetAlert2 confirmation; Toastify toasts | `src/customers.html`, `src/assets/js/shoppulse/customers.js`, `api.js`, `ui.js` |
| Chart filter | 3M / 6M / 12M buttons; the chart updates in place with `updateOptions()` | `src/index.html`, `dashboard.js` |

Each row matches one or two commits; see `git log`.

### Where Mazer's code was reused or extended

- **Layout and templating:** new pages extend Mazer's Nunjucks `master.html`. The KPI cards are generated by a Nunjucks loop over Mazer's existing `stats-icon` card markup.
- **Sidebar:** Mazer builds the sidebar from `sidebar-items.json`, so changing the navigation only meant editing that data.
- **Libraries:** ApexCharts, simple-datatables, Toastify, SweetAlert2 and Bootstrap's JS were already bundled, so no new UI dependencies were added. The Bootstrap 5 styling for the datatable follows the approach of Mazer's own demo page.
- **Theme:** Mazer's SCSS variables are `!default`, so `_brand.scss` is imported first and its values win in both themes.

## Decisions and known limitations

- **Responsive layout:** tested at 390, 768 and 1440 px. On phones, wide tables scroll inside their card rather than the whole page scrolling.
- **Orders store a copy of the customer's details.** Editing or deleting a customer doesn't change their past orders, much as an invoice keeps the details it was issued with. Deleting a customer keeps their orders, and the confirmation dialog says so.
- **Font:** the theme keeps Mazer's bundled Nunito font, to avoid adding a font dependency.
- **Ignored install scripts:** with `ignore-scripts`, dependency install scripts don't run. None are needed to build this project.

## Credits

Built on [Mazer](https://github.com/zuramai/mazer) by [Saugi](https://saugi.me), MIT licensed (see [LICENSE](LICENSE)). The original README is kept in [README_MAZER.md](README_MAZER.md).
