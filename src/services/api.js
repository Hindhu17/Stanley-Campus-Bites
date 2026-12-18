import { getDeviceId } from '../utils/deviceIdentity'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

async function request(path, options = {}) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })
  } catch {
    throw new Error(
      'Cannot reach the Flask server. Start the backend on http://127.0.0.1:5000.',
    )
  }

  if (response.status === 204) return null

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const message = data?.error?.message || 'The server could not complete the request.'
    throw new Error(message)
  }

  return data
}

export function getFoods() {
  return request('/foods')
}

export function createOrder(orderData) {
  return request('/orders', {
    method: 'POST',
    body: JSON.stringify(orderData),
  })
}

export function getOrder(orderId) {
  const deviceId = getDeviceId()
  return request(`/orders/${encodeURIComponent(orderId)}?deviceId=${encodeURIComponent(deviceId)}`)
}

export function getMyOrders() {
  return request(`/my-orders/${encodeURIComponent(getDeviceId())}`)
}

export function updateOrderStatus(orderId, status) {
  return request(`/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function adminLogin(credentials) {
  return request('/admin/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  })
}

export function getAdminProfile() {
  return request('/admin/me')
}

export function adminLogout() {
  return request('/admin/logout', { method: 'POST' })
}

export function getAdminDashboard() {
  return request('/admin/dashboard')
}

export function getAdminOrders() {
  return request('/admin/orders')
}

export function createFood(food) {
  return request('/foods', {
    method: 'POST',
    body: JSON.stringify(food),
  })
}

export function updateFood(foodId, changes) {
  return request(`/foods/${foodId}`, {
    method: 'PATCH',
    body: JSON.stringify(changes),
  })
}

export function deleteFood(foodId) {
  return request(`/foods/${foodId}`, { method: 'DELETE' })
}

export function updateAdminOrderStatus(orderId, status) {
  return request(`/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}
