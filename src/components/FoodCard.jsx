import PropTypes from 'prop-types'

function FoodCard({ item, quantity, onAdd }) {
  return (
    <article className="food-card">
      <div className="food-image">
        <img src={item.image} alt={item.name} />
        <span className={`availability ${item.available ? 'available' : 'sold-out'}`}>
          {item.available ? 'Available' : 'Sold out'}
        </span>
      </div>
      <div className="food-card-body">
        <div className="food-card-heading">
          <div>
            <span className="food-category">{item.category}</span>
            <h3>{item.name}</h3>
          </div>
          <strong className="food-price">₹{item.price}</strong>
        </div>
        <p>{item.description}</p>
        <button
          className="add-button"
          type="button"
          disabled={!item.available}
          onClick={() => onAdd(item)}
        >
          {quantity > 0 ? `Add another · ${quantity} in cart` : 'Add to cart'}
          <span aria-hidden="true">+</span>
        </button>
      </div>
    </article>
  )
}

FoodCard.propTypes = {
  item: PropTypes.shape({
    id: PropTypes.number.isRequired,
    name: PropTypes.string.isRequired,
    category: PropTypes.string.isRequired,
    price: PropTypes.number.isRequired,
    available: PropTypes.bool.isRequired,
    description: PropTypes.string.isRequired,
    image: PropTypes.string.isRequired,
  }).isRequired,
  quantity: PropTypes.number.isRequired,
  onAdd: PropTypes.func.isRequired,
}

export default FoodCard
