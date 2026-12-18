import PropTypes from 'prop-types'

function CategoryFilter({ categories, activeCategory, onCategoryChange }) {
  return (
    <div className="category-list" aria-label="Filter menu by category">
      {categories.map((category) => (
        <button
          className={activeCategory === category ? 'active' : ''}
          key={category}
          type="button"
          onClick={() => onCategoryChange(category)}
        >
          {category}
        </button>
      ))}
    </div>
  )
}

CategoryFilter.propTypes = {
  categories: PropTypes.arrayOf(PropTypes.string).isRequired,
  activeCategory: PropTypes.string.isRequired,
  onCategoryChange: PropTypes.func.isRequired,
}

export default CategoryFilter
