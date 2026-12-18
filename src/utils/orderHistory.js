export function readSavedOrderIds() {
  try {
    const savedHistory = JSON.parse(
      window.localStorage.getItem('stanley-order-history') || '[]',
    )
    if (Array.isArray(savedHistory)) {
      return [...new Set(savedHistory.filter((id) => typeof id === 'string'))]
    }
  } catch {
    // Ignore invalid local storage and migrate the legacy last-order value below.
  }

  const lastOrderId = window.localStorage.getItem('stanley-last-order-id')
  return lastOrderId ? [lastOrderId] : []
}

export function saveOrderId(orderId) {
  const history = readSavedOrderIds()
  const updatedHistory = [orderId, ...history.filter((id) => id !== orderId)].slice(0, 20)
  window.localStorage.setItem('stanley-order-history', JSON.stringify(updatedHistory))
  window.localStorage.setItem('stanley-last-order-id', orderId)
}
