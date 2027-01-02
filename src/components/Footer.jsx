export default function Footer({ onNavigate, onSelectInterest, onOpenDashboard, unreadCount = 0 }) {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-about">
            <a
              className="footer-logo"
              href="#top"
              aria-label="K's Farm Home"
              onClick={(e) => onNavigate?.(e, "#top")}
            >
              <img
                src="/images/logo.png"
                alt="K's Farm — Quality Breeding. Better Farming."
                width="600"
                height="400"
                className="footer-logo-img"
              />
            </a>
            <p className="footer-tagline">Quality Breeding. Better Farming. Sustainable Growth.</p>
            <p className="footer-summary">
              Committed to quality rabbit, goat, catfish, and chicken breeding, practical farm consultancy, and collaborative partnerships.
            </p>
          </div>

          <nav className="footer-col" aria-label="Footer navigation">
            <h3>Quick Links</h3>
            <ul>
              <li><a href="#about" onClick={(e) => onNavigate?.(e, "#about")}>About Us</a></li>
              <li><a href="#breeds" onClick={(e) => onNavigate?.(e, "#breeds")}>Our Livestock &amp; Fish</a></li>
              <li><a href="#services" onClick={(e) => onNavigate?.(e, "#services")}>Our Services</a></li>
              <li><a href="#why-us" onClick={(e) => onNavigate?.(e, "#why-us")}>Why Choose Us</a></li>
              <li><a href="#contact" onClick={(e) => onNavigate?.(e, "#contact")}>Contact Us</a></li>
              <li>
                <a
                  href="#dashboard"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenDashboard?.();
                  }}
                >
                  Messages Dashboard{unreadCount > 0 ? ` (${unreadCount})` : ""}
                </a>
              </li>
            </ul>
          </nav>

          <nav className="footer-col" aria-label="Services and programmes">
            <h3>Programmes</h3>
            <ul>
              <li><a href="#services" onClick={(e) => onNavigate?.(e, "#services")}>Livestock &amp; Fish Breeding</a></li>
              <li><a href="#consultancy" onClick={(e) => onNavigate?.(e, "#consultancy")}>Farm Consultancy</a></li>
              <li><a href="#breeds" onClick={(e) => onNavigate?.(e, "#breeds")}>Healthy Stock Sales</a></li>
              <li><a href="#partnerships" onClick={(e) => onNavigate?.(e, "#partnerships")}>Breeding Partnerships</a></li>
              <li>
                <a
                  href="#contact"
                  onClick={(e) => onSelectInterest?.(e, "Buying Livestock / Fish", "#contact")}
                >
                  Enquire About Stock
                </a>
              </li>
            </ul>
          </nav>

          <div className="footer-col">
            <h3>Get in Touch</h3>
            <ul className="footer-contact-list">
              <li><span>Phone:</span> <a href="tel:+2349015423056">+234 901 542 3056</a></li>
              <li>
                <span>WhatsApp:</span>{" "}
                <a href="https://wa.me/2349015423056" target="_blank" rel="noopener noreferrer">
                  +234 901 542 3056
                </a>
              </li>
              <li>
                <span>Email:</span>{" "}
                <a href="mailto:Khalitos250@gmail.com">Khalitos250@gmail.com</a>
              </li>
            </ul>
            <a
              className="footer-top-link"
              href="#top"
              onClick={(e) => onNavigate?.(e, "#top")}
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" />
              </svg>
              <span>Back to top</span>
            </a>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="footer-brand">K's Farm — Quality Breeding. Better Farming. Sustainable Growth.</p>
          <p className="footer-copy">&copy; 2026 K's Farm. All Rights Reserved.</p>
        </div>
      </div>
    </footer>
  );
}
