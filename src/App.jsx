import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

import Navbar from "./components/Navbar";
import HeroCarousel from "./components/HeroCarousel";
import LivestockTabs from "./components/LivestockTabs";
import ContactForm from "./components/ContactForm";
import Footer from "./components/Footer";
import MessagesDashboard from "./components/MessagesDashboard";
import {
  CONSULTANCY_ITEMS,
  PARTNERSHIP_ITEMS,
  REASONS,
  SERVICES
} from "./data/farmData";

const STORAGE_KEY = "ks_farm_messages";
const ADMIN_PW_KEY = "ks_farm_admin_pw";

function loadMessages() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

gsap.registerPlugin(ScrollTrigger);

function ReasonIcon({ id }) {
  switch (id) {
    case "quality":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case "knowledge":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
      );
    case "collaboration":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "support":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 20V10" />
          <path d="M18 20V4" />
          <path d="M6 20v-4" />
        </svg>
      );
  }
}

export default function App() {
  const lenisRef = useRef(null);
  const [activeSection, setActiveSection] = useState("");
  const [selectedInterest, setSelectedInterest] = useState("");
  const [view, setView] = useState(() =>
    window.location.hash === "#dashboard" ? "dashboard" : "site"
  );
  const [messages, setMessages] = useState(loadMessages);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [isCloudConnected, setIsCloudConnected] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [authError, setAuthError] = useState("");
  const [adminPassword, setAdminPassword] = useState(
    () => sessionStorage.getItem(ADMIN_PW_KEY) || ""
  );

  const fetchCloudMessages = async (pw = adminPassword) => {
    setCloudLoading(true);
    setAuthError("");
    try {
      const res = await fetch("/api/messages", {
        headers: pw ? { "x-admin-password": pw } : {}
      });
      if (res.status === 401) {
        setIsCloudConnected(true);
        setNeedsAuth(true);
        if (pw) setAuthError("Incorrect password. Please try again.");
        return;
      }
      if (!res.ok) {
        // 503 or 404 when running locally without Vercel DB
        setIsCloudConnected(false);
        setNeedsAuth(false);
        return;
      }
      const data = await res.json();
      setIsCloudConnected(true);
      setNeedsAuth(false);
      if (pw) {
        sessionStorage.setItem(ADMIN_PW_KEY, pw);
        setAdminPassword(pw);
      }
      if (Array.isArray(data.messages)) {
        setMessages(data.messages);
      }
    } catch {
      setIsCloudConnected(false);
    } finally {
      setCloudLoading(false);
    }
  };

  useEffect(() => {
    if (view === "dashboard") {
      fetchCloudMessages();
    }
  }, [view]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // ignore storage quota errors
    }
  }, [messages]);

  useEffect(() => {
    const onHashChange = () => {
      setView(window.location.hash === "#dashboard" ? "dashboard" : "site");
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (view !== "site") return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true
      });
      lenisRef.current = lenis;
      lenis.on("scroll", ScrollTrigger.update);

      const tick = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      // Hero entrance stagger
      const heroTl = gsap.timeline({ defaults: { ease: "power3.out", duration: 0.75 } });
      heroTl
        .from(".hero-content > *", {
          y: 24,
          opacity: 0,
          stagger: 0.1,
          clearProps: "transform,opacity"
        })
        .from(
          ".hero-visual",
          {
            y: 24,
            scale: 0.98,
            opacity: 0,
            clearProps: "transform,opacity"
          },
          "-=0.45"
        );

      // Subtle scroll parallax on the hero carousel container
      gsap.to(".hero-carousel-slides", {
        yPercent: -5,
        ease: "none",
        scrollTrigger: {
          trigger: ".hero",
          start: "top top",
          end: "bottom top",
          scrub: true
        }
      });

      // Directional section reveals (upwards and downwards) & active nav tracking
      gsap.utils.toArray("main > section:not(.hero)").forEach((section) => {
        if (section.id !== "breeds") {
          const revealTargets = section.querySelectorAll(".reveal");
          if (revealTargets.length) {
            gsap.set(revealTargets, { opacity: 0, y: 30 });
            ScrollTrigger.create({
              trigger: section,
              start: "top 82%",
              end: "bottom 18%",
              onEnter: () => {
                gsap.fromTo(
                  revealTargets,
                  { opacity: 0, y: 30 },
                  { opacity: 1, y: 0, duration: 0.65, stagger: 0.09, ease: "power3.out", overwrite: "auto" }
                );
              },
              onEnterBack: () => {
                gsap.fromTo(
                  revealTargets,
                  { opacity: 0, y: -30 },
                  { opacity: 1, y: 0, duration: 0.65, stagger: 0.09, ease: "power3.out", overwrite: "auto" }
                );
              },
              onLeave: () => {
                gsap.to(revealTargets, { opacity: 0, y: -20, duration: 0.35, ease: "power2.in", overwrite: "auto" });
              },
              onLeaveBack: () => {
                gsap.to(revealTargets, { opacity: 0, y: 20, duration: 0.35, ease: "power2.in", overwrite: "auto" });
              }
            });
          }
        }

        if (section.id) {
          ScrollTrigger.create({
            trigger: section,
            start: "top 55%",
            end: "bottom 45%",
            onToggle: (self) => {
              if (self.isActive) {
                setActiveSection(section.id);
              }
            }
          });
        }
      });

      return () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
        lenisRef.current = null;
      };
    });

    return () => mm.revert();
  }, [view]);

  const openDashboard = () => {
    window.location.hash = "dashboard";
    setView("dashboard");
    window.scrollTo({ top: 0 });
  };

  const backToSite = () => {
    if (window.location.hash === "#dashboard") {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    setView("site");
    window.scrollTo({ top: 0 });
  };

  const handleSaveMessage = (newMsg) => {
    setMessages((prev) => [newMsg, ...prev]);
  };

  const handleUpdateStatus = async (id, status) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
    if (isCloudConnected) {
      await fetch("/api/messages", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(adminPassword ? { "x-admin-password": adminPassword } : {})
        },
        body: JSON.stringify({ id, status })
      }).catch(() => {});
    }
  };

  const handleDeleteMessage = async (id) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
    if (isCloudConnected) {
      await fetch("/api/messages", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          ...(adminPassword ? { "x-admin-password": adminPassword } : {})
        },
        body: JSON.stringify({ id })
      }).catch(() => {});
    }
  };

  const handleClearAll = async () => {
    setMessages([]);
    if (isCloudConnected) {
      await fetch("/api/messages", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          ...(adminPassword ? { "x-admin-password": adminPassword } : {})
        },
        body: JSON.stringify({ all: true })
      }).catch(() => {});
    }
  };

  const unreadCount = messages.filter((m) => m.status === "new").length;

  const handleNavigate = (e, href) => {
    if (!href || !href.startsWith("#")) return;
    const target = document.querySelector(href);
    if (!target) return;

    if (lenisRef.current) {
      e.preventDefault();
      const header = document.querySelector(".site-header");
      const offset = href === "#top" ? 0 : -(header ? header.offsetHeight : 72);
      lenisRef.current.scrollTo(target, { offset });
    }
  };

  const handleSelectInterest = (e, interestValue, href = "#contact") => {
    setSelectedInterest(interestValue);
    handleNavigate(e, href);
  };

  if (view === "dashboard") {
    return (
      <MessagesDashboard
        messages={messages}
        loading={cloudLoading}
        needsAuth={needsAuth}
        authError={authError}
        isCloudConnected={isCloudConnected}
        onAuthenticate={(pw) => fetchCloudMessages(pw)}
        onRefresh={() => fetchCloudMessages()}
        onUpdateStatus={handleUpdateStatus}
        onDeleteMessage={handleDeleteMessage}
        onClearAll={handleClearAll}
        onBackToSite={backToSite}
      />
    );
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <Navbar activeSection={activeSection} onNavigate={handleNavigate} />

      <main id="main-content">
        {/* HERO SECTION */}
        <section className="hero" aria-labelledby="hero-heading">
          <div className="container hero-grid">
            <div className="hero-content">
              <p className="section-kicker">Rabbits · Goats · Catfish · Chickens</p>
              <h1 id="hero-heading">
                Building Better Farms, <span className="hero-accent">One Species at a Time.</span>
              </h1>
              <p className="hero-lead">
                Quality rabbit, goat, catfish, and chicken farming — providing healthy breeding stock, practical consultancy, and farmer partnerships to help you grow.
              </p>
              <div className="hero-actions">
                <a
                  className="btn btn-primary"
                  href="#breeds"
                  onClick={(e) => handleNavigate(e, "#breeds")}
                >
                  Explore Our Livestock
                </a>
                <a
                  className="btn btn-secondary"
                  href="#contact"
                  onClick={(e) => handleNavigate(e, "#contact")}
                >
                  Book a Consultation
                </a>
              </div>

              <dl className="hero-stats" aria-label="Farm highlights">
                <div className="stat-box">
                  <dt>Livestock Lines</dt>
                  <dd className="stat-value">04</dd>
                  <dd className="stat-desc">Rabbits, goats, catfish &amp; chickens</dd>
                </div>
                <div className="stat-box">
                  <dt>Farm Consultancy</dt>
                  <dd className="stat-value">1-on-1</dd>
                  <dd className="stat-desc">Setup, housing, ponds, feeding &amp; herd care</dd>
                </div>
              </dl>
            </div>

            <HeroCarousel />
          </div>
        </section>

        {/* ABOUT US */}
        <section className="section section-soft" id="about" aria-labelledby="about-heading">
          <div className="container about-grid reveal">
            <div className="about-visual-frame">
              <img
                src="/images/goat-farming.jpg"
                alt="Healthy brown goat standing on fresh farm forage at K's Farm"
                width="750"
                height="1000"
                loading="lazy"
                decoding="async"
                className="farm-photo about-photo"
              />
            </div>

            <div className="about-copy">
              <p className="section-kicker">About Us</p>
              <h2 id="about-heading">Passion for Breeding. Commitment to Quality.</h2>
              <p>
                At K&apos;s Farm, we believe successful integrated farming begins with quality genetics, proper management and the right knowledge across rabbits, goats, catfish and chickens.
              </p>
              <p>
                We are dedicated to breeding and raising healthy livestock and aquaculture stock while supporting individuals and farmers who want to build profitable, sustainable farms.
              </p>
              <p>
                Beyond breeding and sales, we work with fellow farmers to exchange breeding stock, improve genetic quality and encourage better management practices.
              </p>

              <div className="mission-box">
                <p>
                  <strong>Our goal:</strong> To contribute to a stronger, self-sustaining livestock and aquaculture farming community.
                </p>
              </div>

              <a
                className="btn btn-secondary"
                href="#services"
                onClick={(e) => handleNavigate(e, "#services")}
              >
                Explore Our Services
              </a>
            </div>
          </div>
        </section>

        {/* OUR LIVESTOCK & BREEDS */}
        <LivestockTabs onSelectInterest={handleSelectInterest} lenisRef={lenisRef} />

        {/* OUR SERVICES */}
        <section className="section section-soft" id="services" aria-labelledby="services-heading">
          <div className="container">
            <div className="section-header-center reveal">
              <p className="section-kicker">Our Services</p>
              <h2 id="services-heading">Everything You Need to Grow Your Farm.</h2>
            </div>

            <ol className="services-grid">
              {SERVICES.map((service) => (
                <li className="service-card reveal" key={service.num}>
                  <span className="service-num" aria-hidden="true">
                    {service.num}
                  </span>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* WHY CHOOSE US */}
        <section className="section section-mint" id="why-us" aria-labelledby="why-heading">
          <div className="container">
            <div className="section-header-center reveal">
              <p className="section-kicker">Why Choose Us?</p>
              <h2 id="why-heading">More Than Just Livestock Sales.</h2>
            </div>

            <ul className="reasons-grid">
              {REASONS.map((reason) => (
                <li className="reason-card reveal" key={reason.id}>
                  <span className="reason-icon" aria-hidden="true">
                    <ReasonIcon id={reason.id} />
                  </span>
                  <h3>{reason.title}</h3>
                  <p>{reason.description}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* CONSULTANCY */}
        <section className="section" id="consultancy" aria-labelledby="consultancy-heading">
          <div className="container split-feature reveal">
            <div className="split-copy">
              <p className="section-kicker">Consultancy</p>
              <h2 id="consultancy-heading">Planning to Start or Expand Your Farm? Let&apos;s Get You Started.</h2>
              <p>
                Mixed livestock and aquaculture farming can be a rewarding agricultural venture when approached with the right knowledge and management.
              </p>
              <p>
                Our consultancy services are designed for beginners, aspiring commercial farmers, and existing farms looking to improve their operations.
              </p>
              <p className="closing-note">
                Whether you need advice on a backyard setup or a larger integrated operation, we are available to guide you.
              </p>
              <a
                className="btn btn-primary"
                href="#contact"
                onClick={(e) => handleSelectInterest(e, "Farm & Aquaculture Consultation", "#contact")}
              >
                Schedule a Consultation
              </a>
            </div>

            <div className="checklist-panel">
              <h3>What We Help With:</h3>
              <ul className="check-list">
                {CONSULTANCY_ITEMS.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* FARMER PARTNERSHIPS */}
        <section className="section section-soft" id="partnerships" aria-labelledby="partnerships-heading">
          <div className="container split-feature split-reverse reveal">
            <div className="split-copy">
              <p className="section-kicker">Farmer Partnerships</p>
              <h2 id="partnerships-heading">Better Breeds Through Collaboration.</h2>
              <p>
                We believe the future of quality farming depends on collaboration among dedicated producers.
              </p>
              <p>
                We are open to working with rabbit, goat, catfish, and poultry farmers who share our interest in improving breeding quality and developing stronger stock.
              </p>
              <a
                className="btn btn-primary"
                href="#contact"
                onClick={(e) => handleSelectInterest(e, "Breeding Partnership", "#contact")}
              >
                Become a Breeding Partner
              </a>
            </div>

            <div className="checklist-panel checklist-panel-white">
              <h3>Our partnership opportunities include:</h3>
              <ul className="check-list">
                {PARTNERSHIP_ITEMS.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* CONTACT US */}
        <section className="section" id="contact" aria-labelledby="contact-heading">
          <div className="container">
            <div className="contact-grid">
              <div className="contact-info reveal">
                <p className="section-kicker">Contact Us</p>
                <h2 id="contact-heading">Let&apos;s Talk About Your Farming Goals.</h2>
                <p>
                  Whether you want to purchase rabbits, goats, catfish, or chickens, start a farm, improve your breeding stock, or explore a partnership, we would love to hear from you.
                </p>
                <p>Get in touch with us and let&apos;s discuss how we can work together.</p>

                <dl className="contact-details">
                  <div className="contact-item">
                    <dt>Phone</dt>
                    <dd><a href="tel:+2349015423056">+234 901 542 3056</a></dd>
                  </div>
                  <div className="contact-item">
                    <dt>WhatsApp</dt>
                    <dd>
                      <a href="https://wa.me/2349015423056" target="_blank" rel="noopener noreferrer">
                        +234 901 542 3056
                      </a>
                    </dd>
                  </div>
                  <div className="contact-item">
                    <dt>Email</dt>
                    <dd>
                      <a href="mailto:Khalitos250@gmail.com">Khalitos250@gmail.com</a>
                    </dd>
                  </div>
                </dl>
              </div>

              <ContactForm
                selectedInterest={selectedInterest}
                onInterestChange={setSelectedInterest}
                onMessageSaved={handleSaveMessage}
                onOpenDashboard={openDashboard}
              />
            </div>
          </div>
        </section>

        {/* FINAL CTA BANNER */}
        <section className="final-cta-banner" aria-labelledby="final-cta-heading">
          <div className="container final-cta-inner reveal">
            <h2 id="final-cta-heading">Let&apos;s Build Better Farms Together.</h2>
            <p>Healthy rabbits, goats, catfish and chickens, practical knowledge and meaningful partnerships.</p>
            <a
              className="btn btn-primary btn-on-dark"
              href="https://wa.me/2349015423056?text=Hello%20K's%20Farm%2C%20I%20would%20like%20to%20enquire%20about%20your%20livestock%20and%20services."
              target="_blank"
              rel="noopener noreferrer"
              id="whatsapp-cta"
            >
              Contact Us on WhatsApp
            </a>
          </div>
        </section>
      </main>

      <Footer
        onNavigate={handleNavigate}
        onSelectInterest={handleSelectInterest}
        onOpenDashboard={openDashboard}
        unreadCount={unreadCount}
      />
    </>
  );
}
