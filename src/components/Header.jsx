import PropTypes from 'prop-types'

function ShoppingBagIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 8h12l-1 12H7L6 8Z" />
      <path d="M9 9V6a3 3 0 0 1 6 0v3" />
    </svg>
  )
}

function Header({ cartCount, onCartClick, onHomeClick, onTrackOrderClick }) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a
          className="brand"
          href="#home"
          aria-label="Stanley Campus Bites home"
          onClick={(event) => {
            event.preventDefault()
            onHomeClick()
          }}
        >
          <span className="brand-mark">CB</span>
          <span>
            <strong>Stanley Campus Bites</strong>
            <small>SCETW Canteen</small>
          </span>
        </a>

        <nav className="main-nav" aria-label="Main navigation">
          <a href="#menu" onClick={(event) => {
            event.preventDefault()
            onHomeClick()
            window.setTimeout(() => document.getElementById('menu')?.scrollIntoView(), 0)
          }}>
            Menu
          </a>
          <a href="#about" onClick={(event) => {
            event.preventDefault()
            onHomeClick()
            window.setTimeout(() => document.getElementById('about')?.scrollIntoView(), 0)
          }}>
            About
          </a>
          <button className="nav-track-button" type="button" onClick={onTrackOrderClick}>
            Track My Orders
          </button>
        </nav>

        <button className="cart-button" type="button" onClick={onCartClick}>
          <ShoppingBagIcon />
          <span>Cart</span>
          <span className="cart-count">{cartCount}</span>
        </button>
      </div>
    </header>
  )
}

Header.propTypes = {
  cartCount: PropTypes.number.isRequired,
  onCartClick: PropTypes.func.isRequired,
  onHomeClick: PropTypes.func.isRequired,
  onTrackOrderClick: PropTypes.func.isRequired,
}

export default Header
