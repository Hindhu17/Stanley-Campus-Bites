import { useEffect, useMemo, useState } from 'react'
import './App.css'
import CartDrawer from './components/CartDrawer'
import CategoryFilter from './components/CategoryFilter'
import CheckoutPage from './components/CheckoutPage'
import FoodCard from './components/FoodCard'
import Footer from './components/Footer'
import Header from './components/Header'
import Hero from './components/Hero'
import OrderConfirmation from './components/OrderConfirmation'
import SearchBar from './components/SearchBar'
import TrackOrderPage from './components/TrackOrderPage'
import { saveOrderId } from './utils/orderHistory'
import { getDeviceId } from './utils/deviceIdentity'
import { clearCart, readCart, saveCart } from './utils/cartStorage'
import AdminApp from './components/AdminApp'
import { categories } from './data/menu'
import { createOrder, getFoods, getMyOrders } from './services/api'

function StudentApp() {
  const [activeCategory, setActiveCategory] = useState('All')
  const [searchTerm, setSearchTerm] = useState('')
  const [menuItems, setMenuItems] = useState([])
  const [menuLoading, setMenuLoading] = useState(true)
  const [menuError, setMenuError] = useState('')
  const [cart, setCart] = useState(readCart)
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [page, setPage] = useState(() =>
    window.location.pathname === '/track-order' ? 'track' : 'home',
  )
  const [order, setOrder] = useState(null)
  const [orderError, setOrderError] = useState('')
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false)
  const [myOrders, setMyOrders] = useState([])
  const [myOrdersLoading, setMyOrdersLoading] = useState(true)

  useEffect(() => {
    let ignoreResponse = false

    async function loadMyOrders() {
      try {
        const orders = await getMyOrders()
        if (!ignoreResponse) setMyOrders(orders)
      } catch {
        if (!ignoreResponse) setMyOrders([])
      } finally {
        if (!ignoreResponse) setMyOrdersLoading(false)
      }
    }

    loadMyOrders()
    return () => {
      ignoreResponse = true
    }
  }, [])

  useEffect(() => {
    saveCart(cart)
  }, [cart])

  useEffect(() => {
    let ignoreResponse = false

    async function loadMenu() {
      try {
        const foods = await getFoods()
        if (!ignoreResponse) setMenuItems(foods)
      } catch (error) {
        if (!ignoreResponse) setMenuError(error.message)
      } finally {
        if (!ignoreResponse) setMenuLoading(false)
      }
    }

    loadMenu()
    return () => {
      ignoreResponse = true
    }
  }, [])

  useEffect(() => {
    function handlePopState() {
      setPage(window.location.pathname === '/track-order' ? 'track' : 'home')
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const filteredItems = menuItems.filter((item) => {
    const matchesCategory =
      activeCategory === 'All' || item.category === activeCategory
    const normalizedSearch = searchTerm.trim().toLowerCase()
    const matchesSearch =
      !normalizedSearch ||
      item.name.toLowerCase().includes(normalizedSearch) ||
      item.description.toLowerCase().includes(normalizedSearch) ||
      item.category.toLowerCase().includes(normalizedSearch)

    return matchesCategory && matchesSearch
  })

  const cartItems = useMemo(
    () =>
      menuItems
        .filter((item) => cart[item.id])
        .map((item) => ({ item, quantity: cart[item.id] })),
    [cart, menuItems],
  )

  const cartCount = cartItems.reduce((total, entry) => total + entry.quantity, 0)
  const subtotal = cartItems.reduce(
    (total, entry) => total + entry.item.price * entry.quantity,
    0,
  )

  function addToCart(item) {
    if (!item.available) return
    setCart((currentCart) => ({
      ...currentCart,
      [item.id]: (currentCart[item.id] || 0) + 1,
    }))
  }

  function decreaseFromCart(itemId) {
    setCart((currentCart) => {
      const nextQuantity = (currentCart[itemId] || 0) - 1
      const nextCart = { ...currentCart }

      if (nextQuantity <= 0) {
        delete nextCart[itemId]
      } else {
        nextCart[itemId] = nextQuantity
      }

      return nextCart
    })
  }

  function removeFromCart(itemId) {
    setCart((currentCart) => {
      const nextCart = { ...currentCart }
      delete nextCart[itemId]
      return nextCart
    })
  }

  function handleCheckout() {
    if (cartItems.length === 0) return
    setIsCartOpen(false)
    setPage('checkout')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handlePlaceOrder(studentDetails) {
    setIsSubmittingOrder(true)
    setOrderError('')

    try {
      const savedOrder = await createOrder({
        ...studentDetails,
        deviceId: getDeviceId(),
        items: cartItems.map(({ item, quantity }) => ({
          foodId: item.id,
          quantity,
        })),
      })

      setOrder(savedOrder)
      saveOrderId(savedOrder.id)
      setCart({})
      clearCart()
      setPage('confirmation')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      setOrderError(error.message)
    } finally {
      setIsSubmittingOrder(false)
    }
  }

  function showHome() {
    window.history.pushState({}, '', '/')
    setPage('home')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function showTrackOrder() {
    window.history.pushState({}, '', '/track-order')
    setPage('track')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      <Header
        cartCount={cartCount}
        onCartClick={() => setIsCartOpen(true)}
        onHomeClick={showHome}
        onTrackOrderClick={showTrackOrder}
      />

      {page === 'track' && <TrackOrderPage onBack={showHome} />}

      {page === 'checkout' && (
        <CheckoutPage
          items={cartItems}
          subtotal={subtotal}
          isSubmitting={isSubmittingOrder}
          apiError={orderError}
          onBack={showHome}
          onPlaceOrder={handlePlaceOrder}
        />
      )}

      {page === 'confirmation' && order && (
        <OrderConfirmation
          order={order}
          onBackToMenu={showHome}
        />
      )}

      {page === 'home' && (
        <main>
        <Hero />

        <section className="my-orders-home-section" id="my-orders">
          <div className="container">
            <div className="my-orders-home-heading">
              <div>
                <span className="section-kicker">Your activity</span>
                <h2>My Orders</h2>
              </div>
              <button type="button" onClick={showTrackOrder}>Track my orders</button>
            </div>
            {myOrdersLoading ? (
              <p className="my-orders-home-message">Loading your orders...</p>
            ) : myOrders.length > 0 ? (
              <div className="my-orders-home-grid">
                {myOrders.slice(0, 3).map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    onClick={showTrackOrder}
                    className="my-orders-home-card"
                  >
                    <div>
                      <strong>{item.id}</strong>
                      <span>{item.status}</span>
                    </div>
                    <p>{item.items.map((food) => `${food.name} × ${food.quantity}`).join(', ')}</p>
                    <small>{new Date(item.createdAt).toLocaleString()} · ₹{item.total}</small>
                  </button>
                ))}
              </div>
            ) : (
              <p className="my-orders-home-message">
                Orders placed on this browser will appear here automatically.
              </p>
            )}
          </div>
        </section>

        <section className="menu-section" id="menu">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="section-kicker">Today’s menu</span>
                <h2>What are you craving?</h2>
              </div>
              <p>Freshly prepared, reasonably priced and ready for pickup.</p>
            </div>

            <div className="menu-controls">
              <CategoryFilter
                categories={categories}
                activeCategory={activeCategory}
                onCategoryChange={setActiveCategory}
              />
              <SearchBar value={searchTerm} onChange={setSearchTerm} />
            </div>

            {menuLoading && (
              <div className="menu-message" role="status">
                Loading fresh menu items...
              </div>
            )}

            {!menuLoading && menuError && (
              <div className="menu-message menu-error" role="alert">
                <strong>Unable to load the menu.</strong>
                <p>{menuError}</p>
                <button type="button" onClick={() => window.location.reload()}>
                  Try again
                </button>
              </div>
            )}

            {!menuLoading && !menuError && (
              <div className="food-grid">
                {filteredItems.map((item) => (
                  <FoodCard
                    key={item.id}
                    item={item}
                    quantity={cart[item.id] || 0}
                    onAdd={addToCart}
                  />
                ))}
              </div>
            )}

            {!menuLoading && !menuError && filteredItems.length === 0 && (
              <div className="no-results">
                <span>🍽️</span>
                <h3>No matching meals found</h3>
                <p>Try another search or choose a different category.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('')
                    setActiveCategory('All')
                  }}
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="about-section" id="about">
          <div className="container about-grid">
            <div>
              <span className="section-kicker">Made for students</span>
              <h2>Good food should never interrupt your day.</h2>
              <p className="about-college-name">
                Stanley College of Engineering and Technology for Women (SCETW)
              </p>
            </div>
            <div className="about-cards">
              <article>
                <span>01</span>
                <h3>Fresh every day</h3>
                <p>Carefully prepared campus meals using quality ingredients.</p>
              </article>
              <article>
                <span>02</span>
                <h3>Quick pickup</h3>
                <p>Order ahead and spend less time waiting in line.</p>
              </article>
              <article>
                <span>03</span>
                <h3>Student-friendly prices</h3>
                <p>Affordable choices for every appetite and budget.</p>
              </article>
            </div>
          </div>
        </section>
        </main>
      )}

      {page === 'home' && <Footer />}

      <CartDrawer
        isOpen={isCartOpen}
        items={cartItems}
        subtotal={subtotal}
        onClose={() => setIsCartOpen(false)}
        onIncrease={(itemId) => {
          const item = menuItems.find((menuItem) => menuItem.id === itemId)
          if (item) addToCart(item)
        }}
        onDecrease={decreaseFromCart}
        onRemove={removeFromCart}
        onCheckout={handleCheckout}
      />
    </>
  )
}

function App() {
  if (window.location.pathname.startsWith('/admin')) {
    return <AdminApp />
  }

  return <StudentApp />
}

export default App
