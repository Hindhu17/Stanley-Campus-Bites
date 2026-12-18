import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { getOrder, getMyOrders } from '../services/api'

const statuses = ['Received', 'Preparing', 'Ready for Pickup', 'Completed']

function formatOrderDate(order) {
  const date = new Date(order.createdAt)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'

  return date.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function TrackOrderPage({ onBack }) {
  const [orderId, setOrderId] = useState('')
  const [savedOrders, setSavedOrders] = useState([])
  const [trackedOrder, setTrackedOrder] = useState(null)
  const [error, setError] = useState('')
  const [historyError, setHistoryError] = useState('')
  const [isLoadingHistory, setIsLoadingHistory] = useState(true)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    let ignoreResponse = false

    async function loadSavedOrders() {
      try {
        const foundOrders = await getMyOrders()
        if (ignoreResponse) return
        setSavedOrders(foundOrders)
      } catch (loadError) {
        if (!ignoreResponse) setHistoryError(loadError.message)
      }
      setIsLoadingHistory(false)
    }

    loadSavedOrders()
    return () => {
      ignoreResponse = true
    }
  }, [])

  async function lookupOrder(id) {
    const normalizedId = id.trim()
    if (!normalizedId) {
      setError('Enter your Order ID to track it.')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const foundOrder = await getOrder(normalizedId)
      setTrackedOrder(foundOrder)
      setSavedOrders((currentOrders) => {
        const remainingOrders = currentOrders.filter(
          (order) => order.id !== foundOrder.id,
        )
        return [foundOrder, ...remainingOrders].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )
      })
      setOrderId(foundOrder.id)
    } catch (lookupError) {
      setError(lookupError.message)
    } finally {
      setIsLoading(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    lookupOrder(orderId)
  }

  async function openSavedOrder(order) {
    setError('')
    try {
      const latestOrder = await getOrder(order.id)
      setTrackedOrder(latestOrder)
      setSavedOrders((currentOrders) =>
        currentOrders.map((savedOrder) =>
          savedOrder.id === latestOrder.id ? latestOrder : savedOrder,
        ),
      )
    } catch (lookupError) {
      setError(lookupError.message)
    }
  }

  const activeIndex = trackedOrder ? statuses.indexOf(trackedOrder.status) : -1

  return (
    <main className="track-order-page">
      <div className="container track-order-container">
        <button className="back-button" type="button" onClick={onBack}>
          <span aria-hidden="true">←</span> Back to homepage
        </button>

        <div className="track-order-heading">
          <span className="section-kicker">Order tracking</span>
          <h1>Track your orders</h1>
          <p>Recently placed orders on this device are loaded automatically.</p>
        </div>

        {isLoadingHistory ? (
          <div className="saved-orders-message" role="status">
            Loading your saved orders...
          </div>
        ) : savedOrders.length > 0 ? (
          <section className="saved-orders-section" aria-labelledby="saved-orders-heading">
            <div className="saved-orders-heading">
              <div>
                <span className="section-kicker">This device</span>
                <h2 id="saved-orders-heading">Your previous orders</h2>
              </div>
              <span>{savedOrders.length} order{savedOrders.length === 1 ? '' : 's'}</span>
            </div>
            {historyError && <p className="form-error" role="alert">{historyError}</p>}
            <div className="saved-orders-grid">
              {savedOrders.map((order) => (
                <button
                  className={`saved-order-card ${
                    trackedOrder?.id === order.id ? 'selected' : ''
                  }`}
                  type="button"
                  key={order.id}
                  onClick={() => openSavedOrder(order)}
                >
                  <div className="saved-order-card-top">
                    <strong>{order.id}</strong>
                    <span>{order.status}</span>
                  </div>
                  <p>
                    {order.items
                      .map((item) => `${item.name} × ${item.quantity}`)
                      .join(', ')}
                  </p>
                  <div className="saved-order-card-bottom">
                    <small>{formatOrderDate(order)}</small>
                    <strong>₹{order.total}</strong>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <div className="saved-orders-message">
            <strong>No saved orders on this device yet.</strong>
            <p>You can look up an order below or place an order first.</p>
          </div>
        )}

        <details className="manual-order-lookup">
          <summary>Look up another Order ID manually</summary>
          <form className="track-order-form" onSubmit={handleSubmit}>
            <label htmlFor="track-order-id">Order ID</label>
            <div>
              <input
                id="track-order-id"
                value={orderId}
                onChange={(event) => setOrderId(event.target.value)}
                placeholder="SCETW-YYYYMMDD-XXXXXX"
                autoComplete="off"
              />
              <button type="submit" disabled={isLoading}>
                {isLoading ? 'Looking up...' : 'Track Order'}
              </button>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
          </form>
        </details>

        {trackedOrder && (
          <section className="tracked-order-card" aria-labelledby="tracked-order-heading">
            <div className="tracked-order-header">
              <div>
                <span className="section-kicker">Full tracking details</span>
                <h2 id="tracked-order-heading">{trackedOrder.id}</h2>
              </div>
              <span className="tracked-status">{trackedOrder.status}</span>
            </div>

            <div className="tracked-status-timeline">
              {statuses.map((status, index) => (
                <div
                  className={`tracked-status-step ${index <= activeIndex ? 'complete' : ''} ${
                    index === activeIndex ? 'current' : ''
                  }`}
                  key={status}
                >
                  <span>{index <= activeIndex ? '✓' : index + 1}</span>
                  <small>{status}</small>
                </div>
              ))}
            </div>

            <div className="tracked-order-content">
              <div>
                <h3>Ordered items</h3>
                <div className="tracked-items">
                  {trackedOrder.items.map((item) => (
                    <div className="tracked-item" key={item.foodId}>
                      <img src={item.image} alt="" />
                      <div>
                        <strong>{item.name}</strong>
                        <small>Quantity: {item.quantity}</small>
                      </div>
                      <strong>₹{item.unitPrice * item.quantity}</strong>
                    </div>
                  ))}
                </div>
              </div>
              <aside>
                <h3>Order summary</h3>
                <div>
                  <span>Order ID</span>
                  <strong>{trackedOrder.id}</strong>
                </div>
                <div>
                  <span>Date</span>
                  <strong>{formatOrderDate(trackedOrder)}</strong>
                </div>
                <div>
                  <span>Current status</span>
                  <strong>{trackedOrder.status}</strong>
                </div>
                <div className="tracked-total">
                  <span>Total amount</span>
                  <strong>₹{trackedOrder.total}</strong>
                </div>
              </aside>
            </div>
          </section>
        )}
      </div>
    </main>
  )
}

TrackOrderPage.propTypes = {
  onBack: PropTypes.func.isRequired,
}

export default TrackOrderPage
