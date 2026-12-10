// Small rendering helpers shared by ShopPulse pages.

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})
const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

export const formatCurrency = (n) => currency.format(n)
export const formatCompactCurrency = (n) => compactCurrency.format(n)
export const formatNumber = (n) => n.toLocaleString('en-US')
export const formatDate = (iso) => dateFormat.format(new Date(iso))

// Data comes from an external source, so escape it before putting it into innerHTML.
export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

const STATUS_STYLES = {
  Pending: 'warning',
  Processing: 'primary',
  Shipped: 'info',
  Delivered: 'success',
  Cancelled: 'danger',
}

export function statusBadge(status) {
  const style = STATUS_STYLES[status] ?? 'secondary'
  return `<span class="badge bg-light-${style}">${escapeHtml(status)}</span>`
}

// Replaces a container's content with an error message.
export function renderError(container, error) {
  console.error(error)
  container.innerHTML = `
    <div class="alert alert-light-danger mb-0" role="alert">
      <i class="bi bi-exclamation-triangle-fill"></i>
      Could not load data. ${escapeHtml(error.message)}
    </div>`
}
