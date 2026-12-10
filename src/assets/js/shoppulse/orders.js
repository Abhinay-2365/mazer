import { getOrders } from './api.js'
import { escapeHtml, formatCurrency, formatDate, renderError, statusBadge } from './ui.js'

const container = document.getElementById('orders-container')
const modalEl = document.getElementById('order-modal')

function orderRow(o) {
  const itemCount = o.items.reduce((sum, it) => sum + it.quantity, 0)
  // data-content gives simple-datatables a sortable value for the date column
  return `
    <tr>
      <td class="font-bold text-nowrap">${escapeHtml(o.id)}</td>
      <td>
        <div class="text-nowrap">${escapeHtml(o.customer.name)}</div>
        <small class="text-muted">${escapeHtml(o.customer.email)}</small>
      </td>
      <td class="text-nowrap" data-content="${new Date(o.date).getTime()}">${formatDate(o.date)}</td>
      <td>${itemCount}</td>
      <td class="text-nowrap">${formatCurrency(o.total)}</td>
      <td class="text-nowrap">${escapeHtml(o.payment)}</td>
      <td>${statusBadge(o.status)}</td>
      <td>
        <button type="button" class="btn btn-sm btn-outline-primary" data-order-id="${escapeHtml(o.id)}">
          <i class="bi bi-eye"></i> View
        </button>
      </td>
    </tr>`
}

function renderTable(orders) {
  container.innerHTML = `
    <div class="table-responsive">
      <table class="table table-hover" id="orders-table">
        <thead>
          <tr>
            <th>Order</th><th>Customer</th><th>Date</th><th>Items</th>
            <th>Total</th><th>Payment</th><th>Status</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>${orders.map(orderRow).join('')}</tbody>
      </table>
    </div>`

  const table = new simpleDatatables.DataTable('#orders-table', {
    perPage: 10,
    columns: [{ select: 7, sortable: false }],
  })
  adaptToBootstrap(table)
}

// simple-datatables renders its own markup; add Bootstrap 5 classes so it matches the theme.
// (Same approach as Mazer's own simple-datatables demo page.)
function adaptToBootstrap(table) {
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
}

function showOrder(order) {
  const lines = order.items
    .map(
      (it) => `
      <tr>
        <td>${escapeHtml(it.product)}<br><small class="text-muted">${escapeHtml(it.sku)}</small></td>
        <td class="text-end">${it.quantity}</td>
        <td class="text-end">${formatCurrency(it.price)}</td>
        <td class="text-end">${formatCurrency(it.quantity * it.price)}</td>
      </tr>`
    )
    .join('')

  modalEl.querySelector('#order-modal-title').innerHTML = `Order ${escapeHtml(order.id)} ${statusBadge(order.status)}`
  modalEl.querySelector('#order-modal-body').innerHTML = `
    <div class="row g-3 mb-4">
      <div class="col-sm-6">
        <h6 class="text-muted mb-2">Customer</h6>
        <div class="d-flex align-items-center">
          <div class="avatar avatar-lg"><img src="${escapeHtml(order.customer.avatar)}" alt=""></div>
          <div class="ms-3">
            <p class="font-bold mb-0">${escapeHtml(order.customer.name)}</p>
            <small class="text-muted">${escapeHtml(order.customer.email)} · ${escapeHtml(order.customer.city)}</small>
          </div>
        </div>
      </div>
      <div class="col-sm-6 text-sm-end">
        <h6 class="text-muted mb-2">Placed</h6>
        <p class="mb-0">${formatDate(order.date)}</p>
        <small class="text-muted">Paid with ${escapeHtml(order.payment)}</small>
      </div>
    </div>
    <div class="table-responsive">
      <table class="table mb-0">
        <thead>
          <tr><th>Product</th><th class="text-end">Qty</th><th class="text-end">Price</th><th class="text-end">Amount</th></tr>
        </thead>
        <tbody>${lines}</tbody>
        <tfoot>
          <tr><td colspan="3" class="text-end">Subtotal</td><td class="text-end">${formatCurrency(order.subtotal)}</td></tr>
          <tr><td colspan="3" class="text-end">Shipping</td><td class="text-end">${order.shipping ? formatCurrency(order.shipping) : 'Free'}</td></tr>
          <tr><th colspan="3" class="text-end">Total</th><th class="text-end">${formatCurrency(order.total)}</th></tr>
        </tfoot>
      </table>
    </div>`

  bootstrap.Modal.getOrCreateInstance(modalEl).show()
}

async function init() {
  try {
    const orders = await getOrders()
    const byId = new Map(orders.map((o) => [o.id, o]))
    renderTable(orders)

    // One delegated listener survives the table re-rendering rows on sort/search/page.
    container.addEventListener('click', (e) => {
      const button = e.target.closest('[data-order-id]')
      if (button) showOrder(byId.get(button.dataset.orderId))
    })

    // Deep link from the dashboard: orders.html#SP-1048 opens that order.
    const linked = byId.get(decodeURIComponent(location.hash.slice(1)))
    if (linked) showOrder(linked)
  } catch (err) {
    renderError(container, err)
  }
}

init()
