import PropTypes from 'prop-types'

function MinusIcon() {
  return <span aria-hidden="true">−</span>
}

function PlusIcon() {
  return <span aria-hidden="true">+</span>
}

function CartDrawer({
  isOpen,
  items,
  subtotal,
  onClose,
  onIncrease,
  onDecrease,
  onRemove,
  onCheckout,
}) {
  return (
    <>
      <button
        className={`drawer-backdrop ${isOpen ? 'visible' : ''}`}
        type="button"
        aria-label="Close shopping cart"
        onClick={onClose}
        tabIndex={isOpen ? 0 : -1}
      />
      <aside
        className={`cart-drawer ${isOpen ? 'open' : ''}`}
        aria-hidden={!isOpen}
        aria-label="Shopping cart"
      >
        <div className="drawer-header">
          <div>
            <span className="section-kicker">Your order</span>
            <h2>Shopping cart</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close cart">
            ×
          </button>
        </div>

        <div className="cart-items">
          {items.length === 0 ? (
            <div className="empty-cart">
              <span>🛍️</span>
              <h3>Your cart is empty</h3>
              <p>Add something delicious from the menu to get started.</p>
              <button type="button" onClick={onClose}>
                Browse menu
              </button>
            </div>
          ) : (
            items.map(({ item, quantity }) => (
              <div className="cart-item" key={item.id}>
                <img src={item.image} alt="" />
                <div className="cart-item-info">
                  <h3>{item.name}</h3>
                  <p>₹{item.price} each</p>
                  <div className="quantity-control">
                    <button
                      type="button"
                      onClick={() => onDecrease(item.id)}
                      aria-label={`Remove one ${item.name}`}
                    >
                      <MinusIcon />
                    </button>
                    <span>{quantity}</span>
                    <button
                      type="button"
                      onClick={() => onIncrease(item.id)}
                      aria-label={`Add one ${item.name}`}
                    >
                      <PlusIcon />
                    </button>
                  </div>
                </div>
                <div className="cart-item-end">
                  <strong>₹{item.price * quantity}</strong>
                  <button type="button" onClick={() => onRemove(item.id)}>
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="cart-summary">
            <div>
              <span>Subtotal</span>
              <strong>₹{subtotal}</strong>
            </div>
            <div>
              <span>Pickup fee</span>
              <strong>Free</strong>
            </div>
            <div className="summary-total">
              <span>Total</span>
              <strong>₹{subtotal}</strong>
            </div>
            <button className="checkout-button" type="button" onClick={onCheckout}>
              Continue to checkout
              <span aria-hidden="true">→</span>
            </button>
            <small>Pickup and payment details will be confirmed at checkout.</small>
          </div>
        )}
      </aside>
    </>
  )
}

CartDrawer.propTypes = {
  isOpen: PropTypes.bool.isRequired,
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
  onClose: PropTypes.func.isRequired,
  onIncrease: PropTypes.func.isRequired,
  onDecrease: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
  onCheckout: PropTypes.func.isRequired,
}

export default CartDrawer
