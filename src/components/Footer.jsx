function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="container footer-grid">
        <div>
          <span className="brand-mark footer-mark">CB</span>
          <h2>Stanley Campus Bites</h2>
          <p>
            Fresh, affordable and student-friendly food at Stanley College of Engineering
            and Technology for Women.
          </p>
        </div>
        <div>
          <h3>Opening hours</h3>
          <p>Monday – Saturday</p>
          <strong>8:00 AM – 7:00 PM</strong>
        </div>
        <div>
          <h3>Find us</h3>
          <p>Stanley College of Engineering and Technology for Women</p>
          <strong>Student Centre, Ground Floor</strong>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© 2026 Stanley Campus Bites</span>
        <a href="/admin/login">Staff login</a>
      </div>
    </footer>
  )
}

export default Footer
