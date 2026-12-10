# ShopPulse

**Live demo:** https://abhinay-2365.github.io/mazer/

ShopPulse is a small admin panel for an online store, built on top of [Mazer](https://github.com/zuramai/mazer), the free Bootstrap 5 dashboard template. The task was to take an existing template and adapt it, not build from scratch, so most of the work was reading Mazer's code, figuring out how it fits together, and changing it to suit the new app.

Nothing on the screen is hard-coded anymore. The dashboard, orders and customers all come from a JSON file, or from a small REST API if you start one locally.

![Dashboard](screenshots/dashboard-light.png)

## Running it locally

You'll need Node 18 or newer.

```bash
git clone https://github.com/Abhinay-2365/mazer.git
cd mazer
npm install
npm run dev
```

Then open http://localhost:5173. In this mode everything is read from `src/static/data/data.json`.

If you want the version with a real API (this is the one where you can add, edit and delete customers), open two terminals:

```bash
npm run api       # starts json-server on http://localhost:3001
npm run dev:api   # starts the app and points it at the API
```

The API works on a copy of the data in `.api-db/db.json`, which git ignores, so you can mess around freely. To get the original data back, run `npm run api:reset`.

To build the static site, run `npm run build`. The output goes to `dist/`, and `npm run preview` serves it locally.

> A note on `npm install`: upstream Mazer is set up for yarn, and with npm it fails on two things. One plugin declares an older Vite as a peer dependency, and `summernote` tries to run `husky` after install. The `.npmrc` in the repo works around both, so a plain `npm install` just works.

## What's in the app

**Dashboard.** Four KPI cards (revenue, orders, new customers and average order value), each showing the change from the previous month. Below them are a revenue/orders chart with 3, 6 and 12 month views, a sales-by-category donut, the six latest orders and the top-selling products. Clicking an order number takes you straight to that order.

**Orders.** All 48 orders in a table you can search, sort and page through. "View" opens the order with the customer, line items, shipping and total. You can also link to a specific order, for example `orders.html#SP-1048`.

**Customers.** Every customer with how many orders they've placed, how much they've spent and when they last ordered. Those numbers are calculated from the orders rather than stored. With the API running you can add, edit and delete customers. The form checks for missing fields, a bad email, a too-short name and an email that's already taken. Deleting asks you to confirm first, and you get a toast either way. On the live demo (and with `npm run dev`) there's no API, so the page is read-only and says so.

Dark mode works on every page, and the layout holds up on phones. On narrow screens the tables scroll sideways inside their card instead of breaking the page.

| Dark mode | Order details | Customer form | Phone |
|---|---|---|---|
| ![Dashboard in dark mode](screenshots/dashboard-dark.png) | ![Order details](screenshots/orders-modal.png) | ![Customer form with validation](screenshots/customers-form.png) | ![Dashboard on a phone](screenshots/dashboard-mobile.png) |

## How the data side works

All of the fetching lives in one file, [`src/assets/js/shoppulse/api.js`](../src/assets/js/shoppulse/api.js). The pages call functions like `getOrders()` or `createCustomer()` and don't know or care where the data comes from. Which source is used depends on one environment variable:

- `VITE_DATA_SOURCE=json` (the default) loads `data/data.json` once and caches it.
- `VITE_DATA_SOURCE=api` calls json-server, at `http://localhost:3001` unless you set `VITE_API_URL`.

Writes only make sense against the API. In JSON mode the write functions refuse with a clear message, and the UI disables the buttons that would call them.

A few other things I cared about:

- **Loading and errors.** Every card shows a spinner while it loads. If a request fails, only that card shows an error and the rest of the page carries on. If the API isn't running, the message tells you to run `npm run api` instead of just saying "Failed to fetch".
- **Escaping.** Anything that comes from the data is escaped before it goes into the page.
- **Chart colours.** The charts read their colours from Bootstrap's CSS variables, so changing the theme colour in SCSS changes the charts too.

The data file has these top-level keys, and each one is also an API endpoint (`/orders`, `/customers` and so on): `kpis`, `salesMonthly`, `salesByCategory`, `topProducts`, `orders` and `customers`. Each order carries a copy of the customer's details, the same way an invoice would. So editing or deleting a customer doesn't rewrite their order history, and the delete dialog mentions this.

## What I changed in Mazer

Rather than fighting the template, I tried to use what was already there:

- **Pages** are new Nunjucks templates that extend Mazer's own `master.html` layout. The KPI cards reuse Mazer's existing card markup, generated in a loop.
- **The sidebar** in Mazer is built from `sidebar-items.json`, so swapping the demo menu for Dashboard / Orders / Customers was just a data change. The original demo pages are still in the repo and still build; they're just not linked anymore.
- **Libraries:** ApexCharts, simple-datatables, Toastify, SweetAlert2 and Bootstrap's JS were already bundled with Mazer, so I didn't add any new UI libraries. The only new dependency is `json-server` for the mock API.
- **Theme:** the brand colour (a teal, `#0e8174`) is set once in [`_brand.scss`](../src/assets/scss/_brand.scss). Mazer's SCSS variables are all `!default`, so importing this file first is enough to override them. A handful of places had Mazer's blue hard-coded; those now use `$primary`.
- **Dark mode fix:** Mazer's dark theme didn't recolour chart axis titles or the donut's centre label, so they were dark text on a dark background.
- **Branding:** new logo and favicon, page title and footer. The footer still credits Mazer.

The new JavaScript lives in `src/assets/js/shoppulse/`:

| File | What it does |
|---|---|
| `api.js` | All data access, reads and writes |
| `ui.js` | Shared bits: formatting, escaping, status badges, avatars, toasts, error boxes and the datatable setup |
| `dashboard.js` | Dashboard widgets and charts |
| `orders.js` | Orders table and the order modal |
| `customers.js` | Customers table, the form and delete |

Each feature went in as its own commit, so `git log` is another way to read through the changes.

## Deployment

The live site is on GitHub Pages. [`.github/workflows/pages.yml`](../.github/workflows/pages.yml) builds and deploys it on every push to `main`. Pages can only host static files, so the live version uses the JSON data, which is why the customer editing buttons are disabled there. Upstream's own demo workflow is still in the repo but only runs in the original Mazer repository.

## Things I'd do next

- Let you change an order's status from the order modal
- Cover `api.js` and the customer form validation with a few tests
- Remove the Mazer demo pages if the project went any further. I kept them for now because they're handy to compare against.

## Credits

Built on [Mazer](https://github.com/zuramai/mazer) by [Saugi](https://saugi.me), released under the MIT licence (see [LICENSE](../LICENSE)). Mazer's original README is kept as [README_MAZER.md](../README_MAZER.md).
