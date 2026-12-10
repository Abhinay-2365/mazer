// ShopPulse data layer.
// Every component gets its data through these functions, so switching between the
// static JSON file and the REST API (json-server) needs no component changes.
//
//   VITE_DATA_SOURCE = "json" (default) -> data/data.json, fetched once and cached
//   VITE_DATA_SOURCE = "api"            -> GET {VITE_API_URL}/<resource>
//
// Writes (create/update/delete) need the API: a static JSON file cannot be changed.

const SOURCE = import.meta.env.VITE_DATA_SOURCE ?? 'json'
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'
const JSON_URL = 'data/data.json'

let jsonCache = null

async function fetchJson(url, options) {
  let res
  try {
    res = await fetch(url, options)
  } catch {
    // fetch() only rejects on network errors (server down, CORS, offline)
    throw new Error(
      SOURCE === 'api' ? `Cannot reach the API at ${API_URL}. Is "npm run api" running?` : `Cannot reach ${url}.`
    )
  }
  if (!res.ok) throw new Error(`Request failed: ${res.status} ${res.statusText} (${url})`)
  return res.json()
}

async function getResource(name) {
  if (SOURCE === 'api') return fetchJson(`${API_URL}/${name}`)

  jsonCache ??= fetchJson(JSON_URL).catch((err) => {
    jsonCache = null // allow a retry after a failure
    throw err
  })
  const data = await jsonCache
  if (!(name in data)) throw new Error(`"${name}" not found in ${JSON_URL}`)
  return data[name]
}

// Sends a JSON body to the API and returns the parsed response.
function write(method, path, body) {
  if (!canWrite) return Promise.reject(new Error('Changes need the REST API (npm run api + npm run dev:api).'))
  return fetchJson(`${API_URL}/${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

export const dataSource = SOURCE
export const canWrite = SOURCE === 'api'

export const getKpis = () => getResource('kpis')
export const getMonthlySales = () => getResource('salesMonthly')
export const getSalesByCategory = () => getResource('salesByCategory')
export const getTopProducts = () => getResource('topProducts')

// Orders are returned newest first. `limit` is optional.
export async function getOrders({ limit } = {}) {
  const orders = await getResource('orders')
  const sorted = [...orders].sort((a, b) => new Date(b.date) - new Date(a.date))
  return limit ? sorted.slice(0, limit) : sorted
}

export const getCustomers = () => getResource('customers')
export const createCustomer = (customer) => write('POST', 'customers', customer)
export const updateCustomer = (id, changes) => write('PATCH', `customers/${encodeURIComponent(id)}`, changes)
export const deleteCustomer = (id) => write('DELETE', `customers/${encodeURIComponent(id)}`)
