import PropTypes from 'prop-types'

const statuses = ['Received', 'Preparing', 'Ready for Pickup', 'Completed']

function OrderConfirmation({ order, onBackToMenu }) {
  const activeIndex = statuses.indexOf(order.status)

  return (
    <main className="confirmation-page">
      <div className="container confirmation-container">
        <div className="confirmation-icon" aria-hidden="true">✓</div>
        <span className="section-kicker">Order confirmed</span>
        <h1>Thanks, {order.studentName}!</h1>
        <p className="confirmation-copy">
          Your meal has been received by the canteen. Keep this order ID for pickup.
        </p>

        <div className="order-id-card">
          <span>Order ID</span>
          <strong>{order.id}</strong>
        </div>

        <section className="status-card" aria-labelledby="order-status-heading">
          <div className="status-card-heading">
            <div>
              <span className="section-kicker">Live update</span>
              <h2 id="order-status-heading">Track your order</h2>
            </div>
            <span className={`status-pill status-${order.status.toLowerCase()}`}>
              {order.status}
            </span>
          </div>

          <div className="status-timeline">
            {statuses.map((status, index) => (
              <div
                className={`status-step ${index <= activeIndex ? 'complete' : ''} ${
                  index === activeIndex ? 'current' : ''
                }`}
                key={status}
              >
                <span>{index <= activeIndex ? '✓' : index + 1}</span>
                <div>
                  <strong>{status}</strong>
                  <small>
                    {index < activeIndex
                      ? 'Completed'
                      : index === activeIndex
                        ? 'Current status'
                        : 'Upcoming'}
                  </small>
                </div>
              </div>
            ))}
          </div>

        </section>

        <div className="confirmation-details">
          <div>
            <span>Pickup</span>
            <strong>SCETW Student Centre</strong>
          </div>
          <div>
            <span>Order total</span>
            <strong>₹{order.total}</strong>
          </div>
          <div>
            <span>Items</span>
            <strong>{order.itemCount} item{order.itemCount === 1 ? '' : 's'}</strong>
          </div>
        </div>

        <button className="primary-button confirmation-button" type="button" onClick={onBackToMenu}>
          Order something else
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </main>
  )
}

OrderConfirmation.propTypes = {
  order: PropTypes.shape({
    id: PropTypes.string.isRequired,
    studentName: PropTypes.string.isRequired,
    status: PropTypes.oneOf(statuses).isRequired,
    total: PropTypes.number.isRequired,
    itemCount: PropTypes.number.isRequired,
  }).isRequired,
  onBackToMenu: PropTypes.func.isRequired,
}

export default OrderConfirmation
