import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LIVESTOCK_CATEGORIES } from "../data/farmData";

gsap.registerPlugin(ScrollTrigger);

export default function LivestockTabs({ onSelectInterest, lenisRef }) {
  const sectionRef = useRef(null);
  const panelRefs = useRef([]);
  const triggerRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);

  const activateTab = (index, animate = true) => {
    if (index < 0 || index >= LIVESTOCK_CATEGORIES.length) return;
    const prevIndex = activeIndexRef.current;
    const direction = index >= prevIndex ? 1 : -1;
    activeIndexRef.current = index;
    setActiveIndex(index);

    const panelEl = panelRefs.current[index];
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (animate && panelEl && !prefersReduced) {
      gsap.fromTo(
        panelEl,
        { opacity: 0, y: direction * 28 },
        { opacity: 1, y: 0, duration: 0.45, ease: "power3.out", clearProps: "transform,opacity" }
      );
    }
  };

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference) and (min-width: 54rem)", () => {
      const header = document.querySelector(".site-header");
      const headerOffset = header ? header.offsetHeight : 72;

      triggerRef.current = ScrollTrigger.create({
        trigger: section,
        start: `top top+=${headerOffset}`,
        end: () => `+=${LIVESTOCK_CATEGORIES.length * 520}`,
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        onUpdate: (self) => {
          const nextIndex = Math.min(
            LIVESTOCK_CATEGORIES.length - 1,
            Math.floor(self.progress * LIVESTOCK_CATEGORIES.length)
          );
          if (nextIndex !== activeIndexRef.current) {
            activateTab(nextIndex, true);
          }
        }
      });

      return () => {
        triggerRef.current?.kill();
        triggerRef.current = null;
      };
    });

    return () => mm.revert();
  }, []);

  const handleTabClick = (index) => {
    activateTab(index, true);
    if (triggerRef.current) {
      const st = triggerRef.current;
      const step = (st.end - st.start) / LIVESTOCK_CATEGORIES.length;
      const targetScroll = st.start + step * (index + 0.2);
      if (lenisRef?.current) {
        lenisRef.current.scrollTo(targetScroll);
      } else {
        window.scrollTo({ top: targetScroll, behavior: "smooth" });
      }
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      const next = (index + 1) % LIVESTOCK_CATEGORIES.length;
      activateTab(next, true);
      document.getElementById(`tab-${LIVESTOCK_CATEGORIES[next].id}`)?.focus();
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = (index - 1 + LIVESTOCK_CATEGORIES.length) % LIVESTOCK_CATEGORIES.length;
      activateTab(prev, true);
      document.getElementById(`tab-${LIVESTOCK_CATEGORIES[prev].id}`)?.focus();
    }
  };

  return (
    <section className="section" id="breeds" aria-labelledby="breeds-heading" ref={sectionRef}>
      <div className="container">
        <div className="section-header reveal">
          <p className="section-kicker">Our Livestock &amp; Fish</p>
          <h2 id="breeds-heading">Quality Stock for Different Farming Goals.</h2>
          <p className="section-lead">
            We raise selected breeds of rabbits, goats, catfish, and chickens suited for meat production, egg laying, breeding, and integrated farming. Scroll or select a category to explore.
          </p>
        </div>

        <div className="breeds-showcase reveal">
          <div className="breed-tabs" role="tablist" aria-label="Farm Livestock Categories">
            {LIVESTOCK_CATEGORIES.map((cat, index) => {
              const isSelected = activeIndex === index;
              return (
                <button
                  key={cat.id}
                  className={`breed-tab${isSelected ? " is-active" : ""}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected ? "true" : "false"}
                  aria-controls={`panel-${cat.id}`}
                  id={`tab-${cat.id}`}
                  onClick={() => handleTabClick(index)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                >
                  <span>{cat.tabLabel}</span>
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M6 3.5 10.5 8 6 12.5" />
                  </svg>
                </button>
              );
            })}
          </div>

          <div className="breed-panels">
            {LIVESTOCK_CATEGORIES.map((cat, index) => {
              const isHidden = activeIndex !== index;
              return (
                <div
                  key={cat.id}
                  ref={(el) => (panelRefs.current[index] = el)}
                  className="breed-panel"
                  role="tabpanel"
                  id={`panel-${cat.id}`}
                  aria-labelledby={`tab-${cat.id}`}
                  hidden={isHidden}
                >
                  <div className="breed-photo-frame">
                    <img
                      src={cat.src}
                      alt={cat.alt}
                      width={cat.width}
                      height={cat.height}
                      loading="lazy"
                    />
                  </div>
                  <h3>{cat.title}</h3>
                  <p>{cat.description}</p>
                  <a
                    className="btn btn-primary"
                    href="#contact"
                    onClick={(e) => onSelectInterest?.(e, "Buying Livestock / Fish", "#contact")}
                  >
                    {cat.cta}
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
