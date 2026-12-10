import { canWrite, createCustomer, deleteCustomer, getCustomers, getOrders, updateCustomer } from './api.js'
import { avatar, createDataTable, escapeHtml, formatCurrency, formatDate, renderError, toast } from './ui.js'

const container = document.getElementById('customers-container')
const addButton = document.getElementById('add-customer')
const modalEl = document.getElementById('customer-modal')
const form = document.getElementById('customer-form')
const saveButton = document.getElementById('customer-save')
const emailInput = document.getElementById('customer-email')
const emailFeedback = document.getElementById('customer-email-feedback')

let customers = []
let orderStats = new Map() // customer id -> { count, spent, lastOrder }
let editingId = null // null = adding a new customer

// Orders embed a snapshot of the customer, so per-customer stats are computed from them.
function computeOrderStats(orders) {
  const stats = new Map()
  for (const o of orders) {
    const s = stats.get(o.customer.id) ?? { count: 0, spent: 0, lastOrder: null }
    s.count += 1
    if (o.status !== 'Cancelled') s.spent += o.total
    if (!s.lastOrder || o.date > s.lastOrder) s.lastOrder = o.date
    stats.set(o.customer.id, s)
  }
  return stats
}

function customerRow(c) {
  const s = orderStats.get(c.id) ?? { count: 0, spent: 0, lastOrder: null }
  const actions = canWrite
    ? `<div class="btn-group btn-group-sm" role="group" aria-label="Actions for ${escapeHtml(c.name)}">
         <button type="button" class="btn btn-outline-primary" data-action="edit" data-id="${c.id}"><i class="bi bi-pencil"></i> Edit</button>
         <button type="button" class="btn btn-outline-danger" data-action="delete" data-id="${c.id}"><i class="bi bi-trash"></i> Delete</button>
       </div>`
    : '<span class="text-muted">—</span>'
  return `
    <tr>
      <td>
        <div class="d-flex align-items-center">
          ${avatar(c)}
          <p class="font-bold ms-3 mb-0 text-nowrap">${escapeHtml(c.name)}</p>
        </div>
      </td>
      <td>${escapeHtml(c.email)}</td>
      <td>${escapeHtml(c.city)}</td>
      <td>${s.count}</td>
      <td class="text-nowrap">${formatCurrency(s.spent)}</td>
      <td class="text-nowrap" data-content="${s.lastOrder ? new Date(s.lastOrder).getTime() : 0}">${s.lastOrder ? formatDate(s.lastOrder) : '—'}</td>
      <td>${actions}</td>
    </tr>`
}

// Rebuilds the table from `customers` (called after every change).
function renderTable() {
  container.innerHTML = `
    <div class="table-responsive">
      <table class="table table-hover" id="customers-table">
        <thead>
          <tr><th>Name</th><th>Email</th><th>City</th><th>Orders</th><th>Total spent</th><th>Last order</th><th>Actions</th></tr>
        </thead>
        <tbody>${customers.map(customerRow).join('')}</tbody>
      </table>
    </div>`
  createDataTable('#customers-table', { columns: [{ select: 6, sortable: false }] })
}

function openForm(customer = null) {
  editingId = customer?.id ?? null
  form.reset()
  form.classList.remove('was-validated')
  form.elements.name.setCustomValidity('')
  emailInput.setCustomValidity('')
  document.getElementById('customer-modal-title').textContent = customer ? `Edit ${customer.name}` : 'Add customer'
  if (customer) {
    form.elements.name.value = customer.name
    form.elements.email.value = customer.email
    form.elements.city.value = customer.city
  }
  bootstrap.Modal.getOrCreateInstance(modalEl).show()
}

function readForm() {
  return {
    name: form.elements.name.value.trim(),
    email: form.elements.email.value.trim().toLowerCase(),
    city: form.elements.city.value.trim(),
  }
}

// Browser validation (required, type=email) plus custom checks for name length and duplicate email.
// (minlength is checked here because browsers only apply it to typed input, not to values set by script.)
function validate(values) {
  for (const field of ['name', 'email', 'city']) form.elements[field].value = values[field]
  form.elements.name.setCustomValidity(values.name.length < 2 ? 'too short' : '')
  const duplicate = customers.some((c) => c.email.toLowerCase() === values.email && c.id !== editingId)
  emailInput.setCustomValidity(duplicate ? 'duplicate' : '')
  emailFeedback.textContent = duplicate ? 'Another customer already uses this email.' : 'Enter a valid email address.'
  form.classList.add('was-validated')
  return form.checkValidity()
}

async function save(event) {
  event.preventDefault()
  const values = readForm()
  if (!validate(values)) return

  saveButton.disabled = true
  try {
    if (editingId === null) {
      const created = await createCustomer({ ...values, avatar: null })
      customers.push(created)
      toast(`${created.name} was added.`)
    } else {
      const updated = await updateCustomer(editingId, values)
      customers = customers.map((c) => (c.id === editingId ? updated : c))
      toast(`${updated.name} was updated.`)
    }
    bootstrap.Modal.getOrCreateInstance(modalEl).hide()
    renderTable()
  } catch (err) {
    toast(err.message, 'danger')
  } finally {
    saveButton.disabled = false
  }
}

async function remove(customer) {
  const count = orderStats.get(customer.id)?.count ?? 0
  const { isConfirmed } = await Swal.fire({
    icon: 'warning',
    title: `Delete ${customer.name}?`,
    text: count ? `Their ${count} order(s) stay in the order history.` : 'This cannot be undone.',
    showCancelButton: true,
    confirmButtonText: 'Delete',
    confirmButtonColor: getComputedStyle(document.documentElement).getPropertyValue('--bs-danger').trim(),
    focusCancel: true,
  })
  if (!isConfirmed) return

  try {
    await deleteCustomer(customer.id)
    customers = customers.filter((c) => c.id !== customer.id)
    renderTable()
    toast(`${customer.name} was deleted.`)
  } catch (err) {
    toast(err.message, 'danger')
  }
}

async function init() {
  if (canWrite) {
    addButton.disabled = false
    addButton.addEventListener('click', () => openForm())
    form.addEventListener('submit', save)
    // One delegated listener survives the table re-rendering rows on sort/search/page.
    container.addEventListener('click', (e) => {
      const button = e.target.closest('[data-action]')
      if (!button) return
      const customer = customers.find((c) => c.id === Number(button.dataset.id))
      if (button.dataset.action === 'edit') openForm(customer)
      else remove(customer)
    })
  } else {
    document.getElementById('read-only-notice').classList.remove('d-none')
  }

  try {
    const [customerList, orders] = await Promise.all([getCustomers(), getOrders()])
    customers = customerList
    orderStats = computeOrderStats(orders)
    renderTable()
  } catch (err) {
    renderError(container, err)
  }
}

init()
