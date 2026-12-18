import PropTypes from 'prop-types'

function SearchBar({ value, onChange }) {
  return (
    <label className="search-bar">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m16 16 4 4" />
      </svg>
      <span className="sr-only">Search the menu</span>
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search for dosa, coffee, snacks..."
      />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label="Clear search">
          ×
        </button>
      )}
    </label>
  )
}

SearchBar.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
}

export default SearchBar
