import {
  dataSource,
  getKpis,
  getMonthlySales,
  getSalesByCategory,
  getTopProducts,
  getOrders,
} from './api.js'
import {
  escapeHtml,
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatNumber,
  renderError,
  statusBadge,
} from './ui.js'

// Read the theme colours so charts follow the SCSS theme instead of hard-coded hex values.
const css = getComputedStyle(document.documentElement)
const color = (name) => css.getPropertyValue(`--bs-${name}`).trim()

const KPI_FORMATTERS = {
  revenue: formatCurrency,
  orders: formatNumber,
  newCustomers: formatNumber,
  avgOrderValue: formatCurrency,
}

function renderKpis(kpis) {
  document.getElementById('kpi-period').textContent = kpis.period

  for (const [key, format] of Object.entries(KPI_FORMATTERS)) {
    const card = document.querySelector(`[data-kpi="${key}"]`)
    const { value, previous } = kpis[key]
    const change = ((value - previous) / previous) * 100
    const up = change >= 0

    card.querySelector('.kpi-value').textContent = format(value)
    card.querySelector('.kpi-change').innerHTML = `
      <span class="text-${up ? 'success' : 'danger'}">
        <i class="bi bi-arrow-${up ? 'up' : 'down'}-short"></i>${Math.abs(change).toFixed(1)}%
      </span>
      <span class="text-muted">vs prev. month</span>`
  }
}

const monthLabel = (m) =>
  new Date(`${m.month}-01T00:00:00Z`).toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' })

// Series and labels for the last `count` months.
const revenueData = (months, count) => {
  const shown = months.slice(-count)
  return {
    series: [
      { name: 'Revenue', type: 'column', data: shown.map((m) => m.revenue) },
      { name: 'Orders', type: 'line', data: shown.map((m) => m.orders) },
    ],
    xaxis: { categories: shown.map(monthLabel) },
  }
}

function renderRevenueChart(container, months) {
  container.innerHTML = ''
  const chart = new ApexCharts(container, {
    chart: { type: 'line', height: 320, toolbar: { show: false } },
    ...revenueData(months, 12),
    colors: [color('primary'), color('warning')],
    stroke: { width: [0, 3], curve: 'smooth' },
    plotOptions: { bar: { borderRadius: 4, columnWidth: '50%' } },
    dataLabels: { enabled: false },
    yaxis: [
      { title: { text: 'Revenue' }, labels: { formatter: formatCompactCurrency } },
      { opposite: true, title: { text: 'Orders' }, labels: { formatter: (v) => Math.round(v) } },
    ],
    tooltip: {
      shared: true,
      intersect: false,
      y: { formatter: (v, { seriesIndex }) => (seriesIndex === 0 ? formatCurrency(v) : formatNumber(v)) },
    },
    legend: { position: 'top' },
  })
  chart.render()

  // 3M / 6M / 12M range buttons
  document.getElementById('revenue-range').addEventListener('change', (e) => {
    const count = Number(e.target.value)
    chart.updateOptions(revenueData(months, count))
    document.getElementById('revenue-range-label').textContent = `Last ${count} months`
  })
}

function renderCategoryChart(container, categories) {
  container.innerHTML = ''
  new ApexCharts(container, {
    chart: { type: 'donut', height: 320 },
    series: categories.map((c) => c.revenue),
    labels: categories.map((c) => c.category),
    colors: ['primary', 'info', 'warning', 'danger', 'secondary'].map(color),
    legend: { position: 'bottom' },
    dataLabels: { enabled: false },
    tooltip: { y: { formatter: formatCurrency } },
    plotOptions: {
      pie: {
        donut: {
          size: '65%',
          labels: { show: true, total: { show: true, label: 'Total', formatter: (w) => formatCompactCurrency(w.globals.seriesTotals.reduce((a, b) => a + b, 0)) } },
        },
      },
    },
  }).render()
}

function renderRecentOrders(container, orders) {
  const rows = orders
    .map(
      (o) => `
      <tr>
        <td class="text-nowrap"><a href="orders.html#${encodeURIComponent(o.id)}" class="font-bold">${escapeHtml(o.id)}</a></td>
        <td>
          <div class="d-flex align-items-center">
            <div class="avatar avatar-md"><img src="${escapeHtml(o.customer.avatar)}" alt=""></div>
            <p class="font-bold ms-3 mb-0 text-nowrap">${escapeHtml(o.customer.name)}</p>
          </div>
        </td>
        <td class="text-nowrap d-none d-md-table-cell">${formatDate(o.date)}</td>
        <td class="text-end text-nowrap">${formatCurrency(o.total)}</td>
        <td>${statusBadge(o.status)}</td>
      </tr>`
    )
    .join('')

  container.innerHTML = `
    <div class="table-responsive">
      <table class="table table-hover table-lg mb-0">
        <thead>
          <tr><th>Order</th><th>Customer</th><th class="d-none d-md-table-cell">Date</th><th class="text-end">Total</th><th>Status</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`
}

function renderTopProducts(container, products) {
  const max = Math.max(...products.map((p) => p.revenue))
  container.innerHTML = products
    .map(
      (p) => `
      <div class="mb-4">
        <div class="d-flex justify-content-between">
          <h6 class="mb-0">${escapeHtml(p.name)}</h6>
          <span class="font-bold">${formatCurrency(p.revenue)}</span>
        </div>
        <small class="text-muted">${escapeHtml(p.category)} · ${formatNumber(p.unitsSold)} sold</small>
        <div class="progress progress-primary mt-2" style="height: 6px">
          <div class="progress-bar" role="progressbar" style="width: ${(p.revenue / max) * 100}%"></div>
        </div>
      </div>`
    )
    .join('')
}

// Each widget loads independently, so one failing request does not blank the whole page.
function load(fetcher, containerId, render) {
  const container = document.getElementById(containerId)
  return fetcher()
    .then((data) => render(container, data))
    .catch((err) => renderError(container, err))
}

document.getElementById('data-source-badge').textContent =
  dataSource === 'api' ? 'Data: REST API' : 'Data: data.json'

load(getKpis, 'kpi-cards', (_, kpis) => renderKpis(kpis))
load(getMonthlySales, 'chart-revenue', renderRevenueChart)
load(getSalesByCategory, 'chart-category', renderCategoryChart)
load(() => getOrders({ limit: 6 }), 'recent-orders', renderRecentOrders)
load(getTopProducts, 'top-products', renderTopProducts)
