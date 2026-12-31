import { useEffect, useRef } from "react";
import { NAV_LINKS } from "../data/farmData";

export default function Navbar({ activeSection, onNavigate }) {
  const headerRef = useRef(null);
  const innerRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    // Feature-detect Popover API and load polyfill only if missing
    if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
      import("https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js").catch(() => {});
    }

    const header = headerRef.current;
    const inner = innerRef.current;
    const menu = menuRef.current;
    if (!header || !inner || !menu) return;

    let lastWidth = 0;

    const updateNavLayout = () => {
      const currentWidth = header.clientWidth;
      const isWide = header.classList.contains("is-wide");

      if (!isWide && currentWidth <= lastWidth && lastWidth !== 0) {
        return;
      }
      lastWidth = currentWidth;

      const wasOpen = !isWide && menu.matches(":popover-open");
      header.classList.add("is-measuring");
      header.classList.add("is-wide");
      menu.removeAttribute("popover");

      const fits = inner.scrollWidth <= inner.clientWidth;

      if (!fits) {
        header.classList.remove("is-wide");
        menu.setAttribute("popover", "auto");
        if (wasOpen) {
          menu.showPopover?.();
        }
      }

      requestAnimationFrame(() => {
        header.classList.remove("is-measuring");
      });
    };

    const observer = new ResizeObserver(updateNavLayout);
    observer.observe(header);
    observer.observe(menu);
    updateNavLayout();

    return () => observer.disconnect();
  }, []);

  const handleLinkClick = (e, href) => {
    const header = headerRef.current;
    const menu = menuRef.current;
    if (header && menu && !header.classList.contains("is-wide")) {
      menu.hidePopover?.();
    }
    onNavigate?.(e, href);
  };

  return (
    <header className="site-header" id="top" ref={headerRef}>
      <div className="header-inner" ref={innerRef}>
        <a
          className="site-logo"
          href="#top"
          aria-label="K's Farm Home"
          onClick={(e) => handleLinkClick(e, "#top")}
        >
          <img
            src="/images/logo.png"
            alt="K's Farm — Quality Breeding. Better Farming."
            width="1536"
            height="1024"
            className="site-logo-img"
          />
        </a>

        <nav className="site-nav" aria-label="Primary">
          <button
            className="menu-button"
            type="button"
            {...{ popovertarget: "site-menu", popovertargetaction: "toggle" }}
            aria-controls="site-menu"
          >
            <svg
              className="icon-menu"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
            <span>Menu</span>
          </button>

          <ul id="site-menu" className="site-menu" ref={menuRef} {...{ popover: "auto" }}>
            {NAV_LINKS.map((link) => {
              const isCurrent = activeSection === link.id;
              return (
                <li key={link.id}>
                  <a
                    href={link.href}
                    className={isCurrent ? "is-current" : undefined}
                    aria-current={isCurrent ? "location" : undefined}
                    onClick={(e) => handleLinkClick(e, link.href)}
                  >
                    {link.label}
                  </a>
                </li>
              );
            })}
            <li>
              <a
                href="#contact"
                className="nav-cta"
                onClick={(e) => handleLinkClick(e, "#contact")}
              >
                Book a Consultation
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
