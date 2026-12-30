import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import falooda from '../../assets/Falooda.png';
import brownieReal from '../../assets/brownieReal.png';
import scoop from '../../assets/scoop.png';
import strawberry from '../../assets/Strawberry.png';
import chocolate from '../../assets/Chocolate.png';
import brownieArt from '../../assets/Brownie.png';
import caramel from '../../assets/caramel.png';
import singleAlmond from '../../assets/single_almond.png';
import kulfi from '../../assets/Kulfi.png';
import mintLeaf from '../../assets/pngtree-fresh-mint-leaf-png-image_4054162-removebg-preview.png';

const AUTOPLAY_MS = 10000;
const TRANSITION_MS = 950;

const HeroSlideContext = createContext(false);

const HERO_STYLES = `
.fp-hero {
  transition: background-color 0.9s cubic-bezier(0.22, 1, 0.36, 1);
}

/* Tactile fine-grain studio backdrop */
.fp-hero::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  opacity: 0.28;
  mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.35'/%3E%3C/svg%3E");
  background-size: 180px 180px;
}

.fp-display {
  font-family: 'Squada One', 'Anton', Impact, sans-serif;
  letter-spacing: -0.015em;
}

.fp-hero-slide {
  grid-area: 1 / 1;
  transition: opacity 0.7s ease, transform 0.9s cubic-bezier(0.22, 1, 0.36, 1);
}
.fp-hero-slide[data-state="active"]  { opacity: 1; transform: translate3d(0, 0, 0); z-index: 2; }
.fp-hero-slide[data-state="idle"]    { opacity: 0; transform: translate3d(0, 32px, 0); pointer-events: none; z-index: 1; }
.fp-hero-slide[data-state="leaving"] { opacity: 0; transform: translate3d(0, -28px, 0); pointer-events: none; z-index: 1; }

/* Masked editorial text entrance */
.fp-reveal {
  overflow: hidden;
}
.fp-reveal-inner {
  transition: transform 0.85s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.6s ease;
}
.fp-hero-slide[data-state="idle"] .fp-reveal-inner {
  transform: translate3d(0, 108%, 0);
  opacity: 0;
  transition-delay: 0s;
}
.fp-hero-slide[data-state="leaving"] .fp-reveal-inner {
  transform: translate3d(0, -108%, 0);
  opacity: 0;
  transition-delay: calc(var(--i, 0) * 30ms);
}
.fp-hero-slide[data-state="active"] .fp-reveal-inner {
  transform: translate3d(0, 0, 0);
  opacity: 1;
  transition-delay: calc(var(--i, 0) * 85ms + 80ms);
}

/* Main subject & garnish choreography */
.fp-stage-item {
  transition: opacity 0.75s ease, transform 1.05s cubic-bezier(0.16, 1, 0.3, 1);
}
.fp-hero-slide[data-state="idle"] .fp-stage-item {
  opacity: 0;
  transform: translate3d(0, 42px, 0) scale(0.94);
  transition-delay: 0s;
}
.fp-hero-slide[data-state="leaving"] .fp-stage-item {
  opacity: 0;
  transform: translate3d(0, -24px, 0) scale(1.03);
  transition-delay: 0s;
}
.fp-hero-slide[data-state="active"] .fp-stage-item {
  opacity: 1;
  transform: translate3d(0, 0, 0) scale(1);
  transition-delay: 140ms;
}

/* Subtle ambient breathing */
@keyframes fp-drift-slow {
  0%   { transform: translate3d(0, 0, 0) rotate(var(--r, 0deg)); }
  100% { transform: translate3d(0, -10px, 0) rotate(calc(var(--r, 0deg) + 2deg)); }
}
@keyframes fp-progress-fill {
  from { transform: scaleX(0); }
  to   { transform: scaleX(1); }
}

.fp-drift-a { animation: fp-drift-slow 6s ease-in-out infinite alternate; }
.fp-drift-b { animation: fp-drift-slow 7.2s ease-in-out 0.8s infinite alternate; }

.fp-progress-bar {
  transform-origin: left center;
  animation: fp-progress-fill ${AUTOPLAY_MS}ms linear forwards;
}

@media (prefers-reduced-motion: reduce) {
  .fp-hero, .fp-hero-slide, .fp-reveal-inner, .fp-stage-item { transition: none !important; }
  .fp-drift-a, .fp-drift-b, .fp-progress-bar { animation: none !important; }
}
`;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event) => setReduced(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

const SLIDES = [
  {
    id: 'falooda',
    label: 'Falooda',
    watermark: 'FALOODA',
    priceTag: '₹120',
    tagLabel: 'Signature Pour',
    eyebrow: 'Chilled Tall · Layered Fresh',
    titleTop: 'ROYAL ROSE',
    titleBottom: 'FALOODA',
    copy: 'Chilled rose milk, silky vermicelli, soaked basil seeds, and a rich scoop on top — layered fresh to order.',
    image: falooda,
    alt: 'Falooda served in a tall glass',
    width: 393,
    height: 635,
    heroBg: '#FBEBF2',
    spotlight: 'radial-gradient(circle at 68% 48%, rgba(255,255,255,0.92) 0%, rgba(246,204,224,0.45) 45%, rgba(251,235,242,0) 72%)',
    archBg: 'linear-gradient(170deg, #F5CFE0 0%, #FFFFFF 100%)',
    accent: '#B84C7D',
    accentSoft: '#DF97B8',
    decoLeft: strawberry,
    decoRight: mintLeaf,
    decoBottom: kulfi,
  },
  {
    id: 'brownie',
    label: 'Brownie bliss',
    watermark: 'BROWNIE',
    priceTag: '₹150',
    tagLabel: 'House Classic',
    eyebrow: 'Warm Fudge · Cold Cream',
    titleTop: 'BROWNIE',
    titleBottom: 'BLISS',
    copy: 'Dense, fudgy dark chocolate brownie paired with cold vanilla bean cream and a glossy cocoa drizzle.',
    image: brownieReal,
    alt: 'Brownie served with vanilla cream',
    width: 1078,
    height: 976,
    heroBg: '#FBF1DB',
    spotlight: 'radial-gradient(circle at 68% 48%, rgba(255,255,255,0.9) 0%, rgba(242,216,184,0.42) 45%, rgba(251,241,219,0) 72%)',
    archBg: 'linear-gradient(170deg, #F0D9BE 0%, #FFF9F0 100%)',
    accent: '#9E3D68',
    accentSoft: '#D7A37B',
    decoLeft: chocolate,
    decoRight: mintLeaf,
    decoBottom: brownieArt,
  },
  {
    id: 'scoop',
    label: 'Almond caramel scoops',
    watermark: 'CARAMEL',
    priceTag: '₹130',
    tagLabel: 'Signature Trio',
    eyebrow: 'Roasted Crunch · Slow Caramel',
    titleTop: 'ALMOND',
    titleBottom: 'CARAMEL',
    copy: 'Three creamy scoops folded with toasted almonds and finished under a slow, golden caramel ribbon.',
    image: scoop,
    alt: 'Three scoops of ice cream with almonds and caramel drizzle',
    width: 942,
    height: 1136,
    heroBg: '#E7F4FB',
    spotlight: 'radial-gradient(circle at 68% 48%, rgba(255,255,255,0.92) 0%, rgba(169,218,243,0.42) 45%, rgba(231,244,251,0) 72%)',
    archBg: 'linear-gradient(170deg, #CBE8F7 0%, #FFFFFF 100%)',
    accent: '#B84C7D',
    accentSoft: '#40AADF',
    decoLeft: singleAlmond,
    decoRight: mintLeaf,
    decoBottom: caramel,
  },
];

function HeroSlide({ slide, isFirst, slideIndex, totalSlides }) {
  const shouldLoadImage = useContext(HeroSlideContext);
  const Heading = isFirst ? 'h1' : 'h2';

  return (
    <div className="relative mx-auto flex w-full max-w-[1320px] flex-col gap-8 overflow-hidden px-5 pt-24 pb-16 sm:px-8 sm:pt-26 md:min-h-[min(100svh,640px)] md:grid md:grid-cols-[minmax(0,46fr)_minmax(0,54fr)] md:items-center md:gap-8 md:pt-20 md:pb-16 lg:min-h-[min(100svh,690px)] lg:px-12 lg:pt-22 lg:pb-16">
      {/* Left Content Column */}
      <div className="relative z-10 flex min-w-0 flex-col items-start text-left">
        {/* Eyebrow + editorial slide index */}
        <div className="fp-reveal">
          <div
            className="fp-reveal-inner flex flex-wrap items-center gap-3"
            style={{ '--i': 0 }}
          >
            <span className="inline-flex h-[1px] w-7 bg-[#B84C7D]" aria-hidden="true" />
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#B84C7D]">
              {slide.eyebrow}
            </p>
            <span className="hidden text-[11px] font-semibold tracking-[0.18em] text-[#302A35]/40 sm:inline">
              0{slideIndex + 1} / 0{totalSlides}
            </span>
          </div>
        </div>

        {/* Display Headline */}
        <Heading
          id={isFirst ? 'hero-heading' : undefined}
          className="fp-display mt-3 uppercase leading-[0.82] text-[#2A222F] text-[3.8rem] sm:text-[5.2rem] md:text-[6.4rem] lg:text-[8.2rem] xl:text-[9.6rem]"
        >
          <span className="fp-reveal block">
            <span className="fp-reveal-inner block md:whitespace-nowrap" style={{ '--i': 1 }}>
              {slide.titleTop}
            </span>
          </span>
          <span className="fp-reveal block">
            <span
              className="fp-reveal-inner block md:whitespace-nowrap"
              style={{ '--i': 2, color: slide.accent }}
            >
              {slide.titleBottom}
            </span>
          </span>
        </Heading>

        {/* Copy */}
        <div className="fp-reveal mt-5">
          <p
            className="fp-reveal-inner block max-w-[420px] text-[14.5px] leading-[1.6] text-[#4E4456] sm:text-[15.5px]"
            style={{ '--i': 3 }}
          >
            {slide.copy}
          </p>
        </div>

        {/* Action Row: CTA + Editorial Price Callout */}
        <div className="fp-reveal mt-6 w-full">
          <div
            className="fp-reveal-inner flex flex-wrap items-center gap-4 sm:flex-nowrap sm:gap-5"
            style={{ '--i': 4 }}
          >
            <Link
              to="/menu"
              className="group inline-flex min-h-[50px] shrink-0 items-center gap-2.5 rounded-full bg-[#2A222F] px-6 text-[14px] font-semibold tracking-wide text-white shadow-[0_14px_30px_-10px_rgba(42,34,47,0.4)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#B84C7D] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84C7D] focus-visible:ring-offset-2"
            >
              Explore the menu
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>

            <div className="flex shrink-0 items-center gap-2.5 border-l border-[#302A35]/15 pl-4">
              <span className="fp-display text-[1.85rem] leading-none text-[#2A222F]">
                {slide.priceTag}
              </span>
              <span className="whitespace-nowrap text-[10px] font-bold uppercase leading-tight tracking-[0.15em] text-[#544C5C]">
                {slide.tagLabel.split(' ')[0]}
                <br />
                {slide.tagLabel.split(' ').slice(1).join(' ')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sculptural Dessert Stage */}
      <div className="fp-stage-item relative z-10 flex min-w-0 items-center justify-center">
        <div className="relative flex aspect-square w-full max-w-[310px] items-end justify-center sm:max-w-[380px] md:max-w-[420px] lg:max-w-[450px]">
          {/* Contained watermark inside the right stage */}
          <span
            aria-hidden="true"
            className="fp-display pointer-events-none absolute inset-x-0 bottom-[6%] z-0 select-none whitespace-nowrap text-center text-[clamp(3.8rem,8vw,7.8rem)] leading-none tracking-tight text-[#2A222F]/[0.05]"
          >
            {slide.watermark}
          </span>

          {/* Sculptural Arch Pedestal Backdrop */}
          <div
            aria-hidden="true"
            className="absolute inset-x-[10%] bottom-[6%] top-[6%] z-[1] rounded-t-[999px] rounded-b-[48px] border border-white/80 shadow-[0_32px_64px_-24px_rgba(48,42,53,0.16),inset_0_2px_0_rgba(255,255,255,0.9)]"
            style={{ background: slide.archBg }}
          />

          {/* Fine offset hairline arch outline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[7%] bottom-[9%] top-[3%] z-[1] rounded-t-[999px] rounded-b-[52px] border"
            style={{ borderColor: `${slide.accentSoft}55` }}
          />

          {/* Depth-of-field ingredient garnish: Top-Left */}
          <img
            src={shouldLoadImage ? slide.decoLeft : undefined}
            alt=""
            aria-hidden="true"
            loading={shouldLoadImage ? 'eager' : 'lazy'}
            decoding="async"
            style={{ '--r': '-16deg' }}
            className="fp-drift-a pointer-events-none absolute left-[4%] top-[20%] z-[2] h-11 w-11 object-contain drop-shadow-[0_14px_20px_rgba(48,42,53,0.14)] sm:h-14 sm:w-14 md:h-16 md:w-16"
          />

          {/* Depth-of-field ingredient garnish: Right */}
          <img
            src={shouldLoadImage ? slide.decoRight : undefined}
            alt=""
            aria-hidden="true"
            loading={shouldLoadImage ? 'eager' : 'lazy'}
            decoding="async"
            style={{ '--r': '18deg' }}
            className="fp-drift-b pointer-events-none absolute right-[4%] top-[24%] z-[2] h-10 w-10 object-contain drop-shadow-[0_12px_18px_rgba(48,42,53,0.12)] sm:h-13 sm:w-13 md:h-16 md:w-16"
          />

          {/* Soft foreground accent peeking bottom-right */}
          <img
            src={shouldLoadImage ? slide.decoBottom : undefined}
            alt=""
            aria-hidden="true"
            loading={shouldLoadImage ? 'eager' : 'lazy'}
            decoding="async"
            className="pointer-events-none absolute bottom-[5%] right-[6%] z-[4] hidden h-12 w-12 rotate-6 object-contain drop-shadow-[0_14px_18px_rgba(48,42,53,0.16)] sm:block md:h-14 md:w-14"
          />

          {/* Realistic ground contact shadow */}
          <div
            aria-hidden="true"
            className="absolute bottom-[9%] left-1/2 z-[2] h-7 w-[64%] -translate-x-1/2 rounded-full bg-[#2A222F]/20 blur-xl"
          />

          {/* Main Hero Dessert Image */}
          <img
            src={shouldLoadImage ? slide.image : undefined}
            alt={slide.alt}
            width={slide.width}
            height={slide.height}
            loading={shouldLoadImage ? 'eager' : 'lazy'}
            fetchPriority={shouldLoadImage ? 'high' : 'low'}
            decoding="async"
            className="relative z-[3] mb-[8%] h-[260px] w-auto max-w-[86%] object-contain drop-shadow-[0_26px_38px_rgba(42,34,47,0.22)] sm:h-[320px] md:h-[360px] lg:h-[400px]"
          />
        </div>
      </div>
    </div>
  );
}

export default function HeroSection() {
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(null);
  const [ready, setReady] = useState(false);
  const previousIndex = useRef(0);
  const touchStartX = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    let second = 0;
    const first = window.requestAnimationFrame(() => {
      second = window.requestAnimationFrame(() => setReady(true));
    });
    return () => {
      window.cancelAnimationFrame(first);
      if (second) window.cancelAnimationFrame(second);
    };
  }, []);

  useEffect(() => {
    if (previousIndex.current === index) return undefined;
    const from = previousIndex.current;
    previousIndex.current = index;
    setLeaving(from);
    const timer = window.setTimeout(() => setLeaving(null), TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [index]);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const timer = window.setTimeout(() => {
      setIndex((current) => (current + 1) % SLIDES.length);
    }, AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [index, reducedMotion]);

  const goTo = useCallback((next) => {
    setIndex(((next % SLIDES.length) + SLIDES.length) % SLIDES.length);
  }, []);

  const handleTouchStart = (event) => {
    touchStartX.current = event.changedTouches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return;
    const endX = event.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 42) {
      goTo(delta < 0 ? index + 1 : index - 1);
    }
  };

  const stateFor = (i) => {
    if (!ready) return 'idle';
    if (i === index) return 'active';
    if (i === leaving) return 'leaving';
    return 'idle';
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Frosty Pearls highlights"
      data-slide={index}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="fp-hero relative isolate -mt-16 w-full overflow-hidden md:-mt-[76px]"
      style={{ backgroundColor: SLIDES[index].heroBg }}
    >
      <style>{HERO_STYLES}</style>

      {/* Full-bleed editorial radial spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 transition-all duration-700"
        style={{ background: SLIDES[index].spotlight }}
      />

      <div className="grid">
        {SLIDES.map((slide, i) => {
          const state = stateFor(i);
          const isActive = state === 'active';
          return (
            <div
              key={slide.id}
              className="fp-hero-slide"
              data-state={state}
              aria-hidden={isActive ? undefined : 'true'}
              inert={isActive ? undefined : ''}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${SLIDES.length}: ${slide.label}`}
            >
              <HeroSlideContext.Provider value={i === index || i === leaving}>
                <HeroSlide
                  slide={slide}
                  isFirst={i === 0}
                  slideIndex={i}
                  totalSlides={SLIDES.length}
                />
              </HeroSlideContext.Provider>
            </div>
          );
        })}
      </div>

      {/* Desktop prev / next controls */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 z-20 hidden -translate-y-1/2 justify-between px-4 lg:flex lg:px-7">
        <button
          type="button"
          onClick={() => goTo(index - 1)}
          aria-label="Previous slide"
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#302A35]/12 bg-white/75 text-[#2A222F] shadow-sm backdrop-blur-md transition-all duration-200 hover:border-[#B84C7D] hover:bg-[#B84C7D] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84C7D]"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => goTo(index + 1)}
          aria-label="Next slide"
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#302A35]/12 bg-white/75 text-[#2A222F] shadow-sm backdrop-blur-md transition-all duration-200 hover:border-[#B84C7D] hover:bg-[#B84C7D] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84C7D]"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </div>

      {/* Editorial bottom progress indicators */}
      <div className="absolute inset-x-0 bottom-5 z-20 mx-auto flex max-w-[1320px] items-center justify-center gap-3 px-5 md:bottom-7 md:justify-start md:px-12">
        {SLIDES.map((slide, i) => {
          const isActive = i === index;
          return (
            <button
              key={slide.id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show slide ${i + 1}: ${slide.label}`}
              aria-current={isActive ? 'true' : undefined}
              className="group flex items-center gap-2 py-2 focus-visible:outline-none"
            >
              <span
                className={`relative block h-[3px] overflow-hidden rounded-full transition-all duration-300 ${isActive ? 'w-14 bg-[#2A222F]/15' : 'w-6 bg-[#2A222F]/20 group-hover:bg-[#B84C7D]/50'
                  }`}
              >
                {isActive && !reducedMotion && (
                  <span
                    key={index}
                    className="fp-progress-bar block h-full w-full rounded-full bg-[#B84C7D]"
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}