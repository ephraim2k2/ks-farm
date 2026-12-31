import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { HERO_SLIDES } from "../data/farmData";

export default function HeroCarousel() {
  const carouselRef = useRef(null);
  const slideRefs = useRef([]);
  const deckRef = useRef([...HERO_SLIDES.map((_, i) => i)]);
  const isAnimatingRef = useRef(false);
  const autoTimerRef = useRef(null);
  const [frontIndex, setFrontIndex] = useState(0);

  const getStackProps = (pos) => {
    const isMobile = window.matchMedia("(max-width: 44rem)").matches;
    const stepX = isMobile ? 10 : 22;
    const stepY = isMobile ? -9 : -18;
    return {
      zIndex: HERO_SLIDES.length - pos,
      x: pos * stepX,
      y: pos * stepY,
      scale: 1 - pos * 0.05,
      opacity: pos === 0 ? 1 : Math.max(0.75, 0.96 - pos * 0.08),
      rotation: 0,
      force3D: true
    };
  };

  const layoutDeck = (animate = false) => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    deckRef.current.forEach((slideIdx, pos) => {
      const el = slideRefs.current[slideIdx];
      if (!el) return;
      const props = getStackProps(pos);
      if (animate && !prefersReduced) {
        gsap.to(el, { ...props, duration: 0.5, ease: "power3.out" });
      } else {
        gsap.set(el, props);
      }
    });
    setFrontIndex(deckRef.current[0]);
  };

  const swapForward = () => {
    if (isAnimatingRef.current) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frontIdx = deckRef.current[0];
    const frontEl = slideRefs.current[frontIdx];
    if (!frontEl) return;

    deckRef.current.push(deckRef.current.shift());
    setFrontIndex(deckRef.current[0]);

    if (prefersReduced) {
      layoutDeck(false);
      return;
    }

    isAnimatingRef.current = true;
    const backProps = getStackProps(deckRef.current.length - 1);

    const tl = gsap.timeline({
      onComplete: () => {
        isAnimatingRef.current = false;
      }
    });

    tl.to(frontEl, {
      x: -72,
      y: 8,
      rotation: -4,
      scale: 0.95,
      opacity: 0.45,
      duration: 0.26,
      ease: "power2.inOut",
      force3D: true
    });

    deckRef.current.slice(0, -1).forEach((slideIdx, pos) => {
      const el = slideRefs.current[slideIdx];
      if (!el) return;
      tl.to(
        el,
        {
          ...getStackProps(pos),
          duration: 0.5,
          ease: "power3.out"
        },
        0.08
      );
    });

    tl.set(frontEl, { zIndex: backProps.zIndex }, 0.26);
    tl.to(
      frontEl,
      {
        ...backProps,
        duration: 0.4,
        ease: "power3.out"
      },
      0.26
    );
  };

  const startAuto = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    stopAuto();
    autoTimerRef.current = setInterval(swapForward, 2400);
  };

  const stopAuto = () => {
    if (autoTimerRef.current) {
      clearInterval(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  };

  useEffect(() => {
    layoutDeck(false);
    startAuto();

    const handleResize = () => layoutDeck(false);
    window.addEventListener("resize", handleResize);

    return () => {
      stopAuto();
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <div className="hero-visual">
      <div
        ref={carouselRef}
        className="hero-image-frame hero-carousel"
        role="region"
        aria-roledescription="carousel"
        aria-label="Farm animals showcase"
        onClick={() => {
          swapForward();
          startAuto();
        }}
        onMouseEnter={stopAuto}
        onMouseLeave={startAuto}
        onFocus={stopAuto}
        onBlur={startAuto}
      >
        <div className="hero-carousel-slides">
          {HERO_SLIDES.map((slide, i) => {
            const isActive = frontIndex === i;
            return (
              <figure
                key={slide.id}
                ref={(el) => (slideRefs.current[i] = el)}
                className={`hero-slide${isActive ? " is-active" : ""}`}
                data-label={slide.label}
                aria-hidden={isActive ? "false" : "true"}
              >
                <img
                  src={slide.src}
                  alt={slide.alt}
                  width={slide.width}
                  height={slide.height}
                  fetchPriority={i === 0 ? "high" : undefined}
                  className="farm-photo hero-photo"
                />
              </figure>
            );
          })}
        </div>
      </div>
    </div>
  );
}
