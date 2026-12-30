import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import shop_5 from '../../assets/shop_5.jpg';
import shop_4 from '../../assets/shop_4.jpg';
import shop_2 from '../../assets/shop_2.jpg';
import shop_6 from '../../assets/shop_6.jpg';
import shop from '../../assets/shop.jpg';
import shop_1 from '../../assets/shop_1.jpg';
import shop_7 from '../../assets/shop_7.jpg';
import shop_3 from '../../assets/shop_3.jpg';

/* Palette — Frosty Pearls Brand (Pink Mist, Fresh Sky, Vanilla Cream) */
const CREAM = '#FFF5DD';
const BERRY = '#B84C7D';
const MINT = '#EFF9FE';
const AQUA = '#40AADF';
const COCOA = '#302A35';
const COCOA_SOFT = '#544C5C';
const GOLD = '#DF97B8';
const HAIRLINE = '#EFE3EA';

const ABOUT_STYLES = `
.fp-about-reveal {
  opacity: 0;
  transform: translate3d(0, 18px, 0);
  transition: opacity 0.65s ease-out, transform 0.7s cubic-bezier(0.22, 0.61, 0.36, 1);
  will-change: opacity, transform;
}
.fp-about-reveal.is-visible {
  opacity: 1;
  transform: translate3d(0, 0, 0);
  will-change: auto;
}

@media (prefers-reduced-motion: reduce) {
  .fp-about-reveal {
    opacity: 1 !important;
    transform: none !important;
    transition: none !important;
  }
}
`;

const IMAGES = {
  hero: shop_5,
  heroSmall: shop_4,
  story: shop_2,
  storySmall: shop_6,
  placeLarge: shop,
  placeSmallOne: shop_1,
  placeSmallTwo: shop_7,
  closing: shop_3,
};

const FEATURES = [
  {
    number: '01',
    title: 'Creamy Ice Creams',
    body: 'Explore a variety of creamy flavours, from familiar favourites to exciting combinations worth discovering.',
    accent: BERRY,
  },
  {
    number: '02',
    title: 'More Than Just Scoops',
    body: 'Enjoy a selection of faloodas, kulfis and other delightful desserts alongside your favourite ice creams.',
    accent: AQUA,
  },
  {
    number: '03',
    title: 'A Welcoming Ambience',
    body: "A comfortable and pleasant spot to enjoy a sweet break, whether you're visiting alone or with your favourite people.",
    accent: GOLD,
  },
  {
    number: '04',
    title: 'Something New to Try',
    body: "With different flavours and dessert options to explore, there's always something that might become your next favourite.",
    accent: BERRY,
  },
];

/** Lightweight one-shot scroll reveal using IntersectionObserver (GPU-only properties). */
function RevealSection({ children, className = '', style }) {
  const [visible, setVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.95 || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      style={style}
      className={`fp-about-reveal ${visible ? 'is-visible' : ''} ${className}`.trim()}
    >
      {children}
    </section>
  );
}

/** Image with a brand-coloured fallback layered underneath. */
function Photo({ src, alt, className = '', imgClassName = '', sizes = '100vw', priority = false }) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-cream ${className}`}
      style={{ backgroundColor: CREAM }}
    >
      <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
        <div className="relative h-20 w-20">
          <div className="absolute inset-0 rounded-full" style={{ backgroundColor: MINT }} />
          <div
            className="absolute inset-x-3 bottom-1 h-7 rounded-b-full border-2"
            style={{ borderColor: AQUA }}
          />
        </div>
      </div>

      {src && !failed && (
        <img
          src={src}
          alt={alt}
          sizes={sizes}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          onError={() => setFailed(true)}
          className={`relative h-full w-full object-cover ${imgClassName}`}
        />
      )}
    </div>
  );
}

export default function AboutPage({ images = IMAGES }) {
  return (
    <div className="w-full bg-white">
      <style>{ABOUT_STYLES}</style>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* 1 — Hero */}
        <section className="grid gap-8 pb-14 pt-10 sm:pb-16 sm:pt-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-center lg:gap-14 lg:pb-20">
          <div>
            <p
              className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em]"
              style={{ color: BERRY }}
            >
              <span aria-hidden="true" className="h-px w-8" style={{ backgroundColor: GOLD }} />
              A Little About Us
            </p>

            <h1
              className="mt-4 max-w-[15ch] font-serif text-[2rem] font-bold leading-[1.1] tracking-[-0.015em] [text-wrap:balance] sm:text-[2.6rem] lg:text-[3.1rem]"
              style={{ color: COCOA }}
            >
              A Little Place for a Lot of Sweetness
              <span style={{ color: BERRY }}>.</span>
            </h1>

            <p
              className="mt-5 max-w-[54ch] text-[15px] leading-[1.75] sm:text-base"
              style={{ color: COCOA_SOFT }}
            >
              Welcome to Frosty Pearl&rsquo;s, a cosy spot for ice cream lovers and dessert
              enthusiasts. From creamy scoops and fruity flavours to delightful faloodas and
              traditional treats, there&rsquo;s something to make every visit a little sweeter.
            </p>

            <p
              className="mt-5 font-serif text-[15px] italic sm:text-base"
              style={{ color: BERRY }}
            >
              Come for your favourite flavour. Stay for the moments.
            </p>
          </div>

          <div className="relative">
            <Photo
              src={images.hero}
              alt="Inside Frosty Pearl's"
              priority
              className="aspect-[4/5] w-full rounded-3xl sm:aspect-[5/4] lg:aspect-[4/5]"
            />

            {/* Smaller overlapping frame — hidden on mobile to keep the hero tight. */}
            <div className="absolute -bottom-6 -left-6 hidden w-40 overflow-hidden rounded-2xl border-4 border-white shadow-[0_20px_40px_-28px_rgba(42,30,28,0.7)] sm:block lg:w-44">
              <Photo
                src={images.heroSmall}
                alt="A dessert at Frosty Pearl's"
                className="aspect-square w-full"
              />
            </div>
          </div>
        </section>

        {/* 2 — Brand story */}
        <RevealSection
          className="border-t py-14 sm:py-16 lg:py-20"
          style={{ borderColor: HAIRLINE }}
        >
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-14">
            <div className="order-2 lg:order-1">
              <div className="relative">
                <Photo
                  src={images.story}
                  alt="Desserts laid out at Frosty Pearl's"
                  className="aspect-[4/3] w-full rounded-3xl"
                />

                <div className="mt-4">
                  <Photo
                    src={images.storySmall}
                    alt="A scoop being served at Frosty Pearl's"
                    className="aspect-[16/7] w-full rounded-2xl"
                  />
                </div>
              </div>
            </div>

            <div className="order-1 lg:order-2">
              <h2
                className="max-w-[18ch] font-serif text-[1.75rem] font-bold leading-[1.15] tracking-[-0.01em] sm:text-4xl lg:text-[2.5rem]"
                style={{ color: COCOA }}
              >
                More Than Just a Dessert Stop
                <span style={{ color: BERRY }}>.</span>
              </h2>

              <p className="mt-5 max-w-[56ch] text-[15px] leading-[1.75]" style={{ color: COCOA_SOFT }}>
                Sometimes, all you need is a little sweetness to brighten your day. Whether
                you&rsquo;re catching up with friends, spending time with family or simply treating
                yourself, Frosty Pearl&rsquo;s is a place to pause, relax and enjoy something
                delightful.
              </p>

              <p className="mt-4 max-w-[56ch] text-[15px] leading-[1.75]" style={{ color: COCOA_SOFT }}>
                With a variety of ice creams, refreshing faloodas, kulfis and other treats to
                explore, every visit gives you another reason to come back.
              </p>
            </div>
          </div>
        </RevealSection>

        {/* 3 — What to look forward to */}
        <RevealSection
          className="border-t py-14 sm:py-16 lg:py-20"
          style={{ borderColor: HAIRLINE }}
        >
          <div className="max-w-2xl">
            <p
              className="text-[11px] font-semibold uppercase tracking-[0.24em]"
              style={{ color: AQUA }}
            >
              The Frosty Pearl&rsquo;s Experience
            </p>
            <h2
              className="mt-3 max-w-[22ch] font-serif text-[1.75rem] font-bold leading-[1.15] sm:text-4xl lg:text-[2.5rem]"
              style={{ color: COCOA }}
            >
              What You Can Look Forward To
              <span style={{ color: BERRY }}>.</span>
            </h2>
          </div>

          <ul className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => (
              <li key={feature.number} className="border-t pt-5" style={{ borderColor: HAIRLINE }}>
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: feature.accent }}
                  />
                  <span
                    className="font-serif text-[13px] font-bold tracking-[0.14em]"
                    style={{ color: COCOA_SOFT }}
                  >
                    {feature.number}
                  </span>
                </div>

                <h3
                  className="mt-3 font-serif text-[1.15rem] font-bold leading-snug"
                  style={{ color: COCOA }}
                >
                  {feature.title}
                </h3>

                <p className="mt-2 text-[14px] leading-relaxed" style={{ color: COCOA_SOFT }}>
                  {feature.body}
                </p>
              </li>
            ))}
          </ul>
        </RevealSection>

        {/* 4 — The place */}
        <RevealSection
          className="border-t py-14 sm:py-16 lg:py-20"
          style={{ borderColor: HAIRLINE }}
        >
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-end lg:gap-12">
            <div>
              <p
                className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em]"
                style={{ color: BERRY }}
              >
                <span aria-hidden="true" className="h-px w-8" style={{ backgroundColor: GOLD }} />
                Come On In
              </p>

              <h2
                className="mt-4 max-w-[16ch] font-serif text-[1.75rem] font-bold leading-[1.15] sm:text-4xl lg:text-[2.5rem]"
                style={{ color: COCOA }}
              >
                A Cosy Corner for Sweet Moments
                <span style={{ color: BERRY }}>.</span>
              </h2>
            </div>

            <p className="max-w-[58ch] text-[15px] leading-[1.75]" style={{ color: COCOA_SOFT }}>
              A welcoming space, delightful desserts and little moments worth remembering. Whether
              it&rsquo;s a quick stop for your favourite ice cream or a relaxed visit with your
              loved ones, we&rsquo;d love to have you over.
            </p>
          </div>

          {/* Asymmetric arrangement: one tall frame with two stacked beside it. */}
          <div className="mt-8 grid gap-4 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
            <Photo
              src={images.placeLarge}
              alt="The seating area at Frosty Pearl's"
              className="aspect-[4/3] w-full rounded-3xl sm:aspect-[16/11]"
            />

            <div className="grid gap-4 sm:content-start">
              <Photo
                src={images.placeSmallOne}
                alt="A corner of the Frosty Pearl's shop"
                className="aspect-[16/10] w-full rounded-2xl sm:aspect-[4/3]"
              />
              <Photo
                src={images.placeSmallTwo}
                alt="Desserts on the counter at Frosty Pearl's"
                className="aspect-[16/10] w-full rounded-2xl sm:aspect-[4/3] sm:translate-y-6"
              />
            </div>
          </div>
        </RevealSection>
      </div>

      {/* 5 — Closing invitation (responsive card with photo on all screen sizes) */}
      <RevealSection className="mx-auto max-w-6xl px-4 pb-14 pt-4 sm:px-6 sm:pb-16 lg:px-8 lg:pb-20">
        <div className="overflow-hidden rounded-3xl border border-pink-mist/40 bg-cream p-5 sm:p-8 lg:p-12">
          <div className="grid items-center gap-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12">
            <div className="order-2 lg:order-1">

              <h2
                className="mt-4 max-w-[20ch] font-serif text-[1.75rem] font-bold leading-[1.12] sm:text-4xl lg:text-[2.5rem]"
                style={{ color: COCOA }}
              >
                Your Next Sweet Moment Starts Here
                <span style={{ color: BERRY }}>.</span>
              </h2>

              <p className="mt-3.5 max-w-[54ch] text-[15px] leading-[1.7]" style={{ color: COCOA_SOFT }}>
                Whether you&rsquo;re craving a creamy scoop, a refreshing falooda or simply looking
                for a cosy place to enjoy a treat, Frosty Pearl&rsquo;s is ready to welcome you.
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/menu"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-pink-rich px-7 text-[15px] font-semibold text-white shadow-xs transition-all active:scale-95 hover:bg-pink-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-rich focus-visible:ring-offset-2"
                >
                  Explore Our Menu
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>

                <Link
                  to="/contact"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full border-2 border-fresh-sky/50 bg-white px-7 text-[15px] font-semibold text-ink transition-all active:scale-95 hover:bg-soft-blue hover:text-sky-rich focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fresh-sky"
                >
                  Find Us
                </Link>
              </div>
            </div>

            <div className="order-1 lg:order-2">
              <div className="overflow-hidden rounded-2xl border-4 border-white bg-white shadow-md">
                <Photo
                  src={images.closing}
                  alt="Frosty Pearl's storefront in the evening"
                  className="aspect-[16/10] w-full sm:aspect-[4/3]"
                />
              </div>
            </div>
          </div>
        </div>
      </RevealSection>
    </div>
  );
}
