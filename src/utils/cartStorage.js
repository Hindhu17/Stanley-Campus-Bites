const CART_STORAGE_KEY = 'stanley-campus-bites-cart'

export function readCart() {
  try {
    const storedCart = JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) || '{}')
    if (!storedCart || typeof storedCart !== 'object' || Array.isArray(storedCart)) {
      return {}
    }

    return Object.fromEntries(
      Object.entries(storedCart).filter(
        ([foodId, quantity]) =>
          /^\d+$/.test(foodId) &&
          Number.isInteger(quantity) &&
          quantity > 0 &&
          quantity <= 20,
      ),
    )
  } catch {
    return {}
  }
}

export function saveCart(cart) {
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
}

export function clearCart() {
  window.localStorage.removeItem(CART_STORAGE_KEY)
}
