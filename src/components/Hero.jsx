function Hero() {
  return (
    <section className="hero" id="home">
      <div className="container hero-grid">
        <div className="hero-copy">
          <span className="eyebrow">Fresh food. Fast service. Campus energy.</span>
          <h1>Your favourite campus meals, <em>just a tap away.</em></h1>
          <p>
            Skip the queue and order fresh, affordable meals from the Stanley
            College of Engineering and Technology for Women canteen before your next class.
          </p>
          <div className="hero-actions">
            <a className="primary-button" href="#menu">
              Explore menu
              <span aria-hidden="true">→</span>
            </a>
            <span className="open-status">
              <i aria-hidden="true" />
              Open today · 8 AM – 7 PM
            </span>
          </div>
        </div>

        <div className="hero-visual" aria-label="A selection of fresh campus meals">
          <div className="hero-image-wrap">
            <img
              src="https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=1100&q=85"
              alt="Freshly prepared pizza and vegetables"
            />
          </div>
          <div className="floating-card floating-card-top">
            <span>⭐ 4.8</span>
            <small>Student favourite</small>
          </div>
          <div className="floating-card floating-card-bottom">
            <span>30 min</span>
            <small>Average pickup</small>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero
