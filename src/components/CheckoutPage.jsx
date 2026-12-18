import { useState } from 'react'
import PropTypes from 'prop-types'

function CheckoutPage({ items, subtotal, isSubmitting, apiError, onBack, onPlaceOrder }) {
  const [studentName, setStudentName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const cleanName = studentName.trim()
    const cleanPhone = phoneNumber.trim()

    if (cleanName.length < 2) {
      setError('Please enter your name.')
      return
    }

    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit Indian phone number.')
      return
    }

    setError('')
    onPlaceOrder({ studentName: cleanName, phoneNumber: cleanPhone })
  }

  return (
    <main className="checkout-page">
      <div className="container checkout-container">
        <button className="back-button" type="button" onClick={onBack}>
          <span aria-hidden="true">←</span> Back to menu
        </button>

        <div className="checkout-heading">
          <span className="section-kicker">Almost there</span>
          <h1>Checkout your order</h1>
          <p>Enter your details and we’ll prepare your meal for pickup.</p>
        </div>

        <div className="checkout-grid">
          <form className="checkout-form" onSubmit={handleSubmit} noValidate>
            <h2>Student details</h2>
            <label>
              Student name
              <input
                type="text"
                value={studentName}
                onChange={(event) => setStudentName(event.target.value)}
                placeholder="Enter your full name"
                autoComplete="name"
              />
            </label>
            <label>
              Phone number
              <div className="phone-field">
                <span>+91</span>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(event) =>
                    setPhoneNumber(event.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  placeholder="10-digit mobile number"
                  autoComplete="tel"
                  inputMode="numeric"
                />
              </div>
            </label>

            {(error || apiError) && (
              <p className="form-error" role="alert">
                {error || apiError}
              </p>
            )}

            <button className="checkout-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Placing order...' : `Place order · ₹${subtotal}`}
              <span aria-hidden="true">→</span>
            </button>
            <small>Payment will be collected at the canteen counter.</small>
          </form>

          <aside className="order-summary-card">
            <h2>Order summary</h2>
            <div className="summary-items">
              {items.map(({ item, quantity }) => (
                <div className="summary-item" key={item.id}>
                  <img src={item.image} alt="" />
                  <div>
                    <strong>{item.name}</strong>
                    <span>Qty: {quantity}</span>
                  </div>
                  <strong>₹{item.price * quantity}</strong>
                </div>
              ))}
            </div>
            <div className="summary-row">
              <span>Subtotal</span>
              <strong>₹{subtotal}</strong>
            </div>
            <div className="summary-row">
              <span>Pickup fee</span>
              <strong>Free</strong>
            </div>
            <div className="summary-row summary-total">
              <span>Total</span>
              <strong>₹{subtotal}</strong>
            </div>
          </aside>
        </div>
      </div>
    </main>
  )
}

CheckoutPage.propTypes = {
  items: PropTypes.arrayOf(
    PropTypes.shape({
      item: PropTypes.shape({
        id: PropTypes.number.isRequired,
        name: PropTypes.string.isRequired,
        price: PropTypes.number.isRequired,
        image: PropTypes.string.isRequired,
      }).isRequired,
      quantity: PropTypes.number.isRequired,
    }),
  ).isRequired,
  subtotal: PropTypes.number.isRequired,
  isSubmitting: PropTypes.bool.isRequired,
  apiError: PropTypes.string.isRequired,
  onBack: PropTypes.func.isRequired,
  onPlaceOrder: PropTypes.func.isRequired,
}

export default CheckoutPage
