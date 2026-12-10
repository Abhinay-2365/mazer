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

// Customer avatar: their photo, or their initials when there is none.
export function avatar(customer, size = 'md') {
  if (customer.avatar) {
    return `<div class="avatar avatar-${size}"><img src="${escapeHtml(customer.avatar)}" alt=""></div>`
  }
  const initials = customer.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
  return `<div class="avatar avatar-${size} bg-primary"><span class="avatar-content">${escapeHtml(initials)}</span></div>`
}

// Toast notification (Toastify is loaded as a global by the page).
export function toast(message, type = 'success') {
  const css = getComputedStyle(document.documentElement)
  Toastify({
    text: message,
    duration: 3000,
    close: true,
    gravity: 'top',
    position: 'right',
    style: { background: css.getPropertyValue(`--bs-${type}`).trim() },
  }).showToast()
}

// simple-datatables table with Bootstrap 5 classes added to its controls so it matches the theme.
// (Same approach as Mazer's own simple-datatables demo page.) simpleDatatables is a page global.
export function createDataTable(selector, options = {}) {
  const table = new simpleDatatables.DataTable(selector, { perPage: 10, ...options })

  const stylePagination = () => {
    table.wrapper.querySelectorAll('ul.dataTable-pagination-list').forEach((ul) => ul.classList.add('pagination', 'pagination-primary'))
    table.wrapper.querySelectorAll('ul.dataTable-pagination-list li').forEach((li) => li.classList.add('page-item'))
    table.wrapper.querySelectorAll('ul.dataTable-pagination-list li a').forEach((a) => a.classList.add('page-link'))
  }
  const styleControls = () => {
    const selector = table.wrapper.querySelector('.dataTable-selector')
    selector.parentNode.parentNode.insertBefore(selector, selector.parentNode)
    selector.classList.add('form-select')
    table.wrapper.querySelector('.dataTable-input').classList.add('form-control')
  }

  table.on('datatable.init', () => {
    styleControls()
    stylePagination()
  })
  table.on('datatable.update', stylePagination)
  table.on('datatable.sort', stylePagination)
  table.on('datatable.page', stylePagination)
  return table
}
