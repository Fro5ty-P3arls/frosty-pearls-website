import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { announcementsApi } from '../../services/api';
import { getOptimizedCloudinaryImageUrl } from '../../utils/cloudinaryImageUrl';

const REFRESH_MS = 60_000;
const MAX_TIMEOUT_MS = 6 * 60 * 60 * 1000;
const EXPIRING_SOON_MS = 48 * 60 * 60 * 1000;

const ANNOUNCEMENT_STYLES = `
.fp-ann-band {
  background:
    radial-gradient(circle at 82% 48%, rgba(255, 255, 255, 0.92) 0%, rgba(246, 204, 224, 0.38) 42%, rgba(251, 241, 219, 0) 72%),
    linear-gradient(120deg, #FFF7EC 0%, #FDF0F6 54%, #F2F9FD 100%);
}

/* Tactile fine-grain overlay matching the hero */
.fp-ann-band::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  opacity: 0.24;
  mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.35'/%3E%3C/svg%3E");
  background-size: 180px 180px;
}

.fp-ann-display {
  font-family: 'Squada One', 'Anton', Impact, sans-serif;
  letter-spacing: -0.015em;
}

.fp-ann-watermark {
  mask-image: linear-gradient(to top, rgba(0, 0, 0, 0.25) 0%, rgba(0, 0, 0, 0.95) 65%, #000 100%);
  -webkit-mask-image: linear-gradient(to top, rgba(0, 0, 0, 0.25) 0%, rgba(0, 0, 0, 0.95) 65%, #000 100%);
}

@keyframes fp-ann-in {
  from { opacity: 0; transform: translate3d(0, 18px, 0); }
  to   { opacity: 1; transform: translate3d(0, 0, 0); }
}

@keyframes fp-ann-marquee {
  0%   { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(-50%, 0, 0); }
}

@keyframes fp-ann-float {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(-1.5deg); }
  50%      { transform: translate3d(0, -8px, 0) rotate(-0.5deg); }
}

@media (prefers-reduced-motion: no-preference) {
  .fp-ann-enter { animation: fp-ann-in 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; }
  .fp-ann-marquee-track { animation: fp-ann-marquee 26s linear infinite; }
  .fp-ann-float { animation: fp-ann-float 7.5s ease-in-out infinite; }
}

@media (prefers-reduced-motion: reduce) {
  .fp-ann-enter, .fp-ann-marquee-track, .fp-ann-float { animation: none !important; }
}
`;

function toInstant(value) {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function isEligibleAt(item, now) {
  if (!item || typeof item !== 'object') return false;
  const start = toInstant(item.start_at);
  if (start !== null && now < start) return false;
  const end = toInstant(item.expires_at);
  if (end !== null && now >= end) return false;
  return true;
}

function hasContent(item) {
  return Boolean(
    (typeof item?.title === 'string' && item.title.trim()) ||
    (typeof item?.message === 'string' && item.message.trim())
  );
}

function nextBoundary(items, now) {
  let next = null;
  for (const item of items) {
    for (const key of ['start_at', 'expires_at']) {
      const instant = toInstant(item?.[key]);
      if (instant !== null && instant > now && (next === null || instant < next)) {
        next = instant;
      }
    }
  }
  return next;
}

function extractList(response) {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function resolveCta(item) {
  const label = typeof item?.cta_label === 'string' ? item.cta_label.trim() : '';
  const url = typeof item?.cta_url === 'string' ? item.cta_url.trim() : '';
  if (!label || !url) return null;

  if (url.startsWith('/') && !url.startsWith('//')) {
    return { label, href: url, external: false };
  }

  try {
    const { protocol } = new URL(url);
    if (protocol === 'http:' || protocol === 'https:') {
      return { label, href: url, external: true };
    }
  } catch {
    // Ignore invalid URLs.
  }
  return null;
}

function resolveImage(item) {
  const raw = typeof item?.image_url === 'string' ? item.image_url.trim() : '';
  if (!raw) return '';
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;

  try {
    const { protocol } = new URL(raw);
    if (protocol === 'http:' || protocol === 'https:') return raw;
  } catch {
    // Fallback to artwork.
  }
  return '';
}

function AnnouncementArt() {
  return (
    <div
      aria-hidden="true"
      className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-[2rem] bg-white/80 shadow-[0_24px_54px_-24px_rgba(42,34,47,0.18)]"
    >
      <div className="h-44 w-44 rounded-full bg-gradient-to-tr from-[#DF97B8]/40 via-[#FFF5DD] to-[#40AADF]/25 blur-sm" />
      <span className="fp-ann-display absolute bottom-5 right-7 text-xl uppercase tracking-widest text-[#2A222F]/25">
        Fresh Drop
      </span>
    </div>
  );
}

export default function Announcement({ className = '' }) {
  const [items, setItems] = useState([]);
  const [current, setCurrent] = useState(null);
  const headingId = useId();

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const load = async () => {
      try {
        const response = await announcementsApi.list(
          { page: 1, limit: 100 },
          { signal: controller.signal }
        );
        if (cancelled) return;
        setItems(extractList(response));
      } catch (error) {
        if (cancelled || error?.name === 'AbortError') return;
        console.error('Unable to load the featured announcement', error);
      }
    };

    load();
    const interval = window.setInterval(load, REFRESH_MS);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!items.length) {
      setCurrent(null);
      return undefined;
    }

    let timer = 0;

    const evaluate = () => {
      const now = Date.now();
      const eligible = items.find((item) => hasContent(item) && isEligibleAt(item, now)) ?? null;
      setCurrent(eligible);

      const boundary = nextBoundary(items, now);
      if (boundary !== null) {
        const delay = Math.min(Math.max(boundary - now, 0) + 50, MAX_TIMEOUT_MS);
        timer = window.setTimeout(evaluate, delay);
      }
    };

    evaluate();
    return () => window.clearTimeout(timer);
  }, [items]);

  if (!current) return null;

  const title = typeof current.title === 'string' ? current.title.trim() : '';
  const message = typeof current.message === 'string' ? current.message.trim() : '';
  const imageUrl = resolveImage(current);
  const cta = resolveCta(current);
  const imageAlt = title || 'Frosty Pearls announcement';

  const expiresInstant = toInstant(current.expires_at);
  const isExpiringSoon =
    expiresInstant !== null && expiresInstant - Date.now() <= EXPIRING_SOON_MS;

  const marqueeLabel = isExpiringSoon ? 'LIMITED BATCH · FRESHLY STOCKED' : 'SEASONAL DROP · NOW SERVING';

  const ctaClasses =
    'group inline-flex min-h-[54px] items-center gap-3 rounded-full bg-[#2A222F] px-7 text-[14.5px] font-semibold tracking-wide text-white shadow-[0_14px_30px_-10px_rgba(42,34,47,0.4)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#B84C7D] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84C7D] focus-visible:ring-offset-2';

  return (
    <section
      className={`fp-ann-band relative w-full overflow-hidden border-y border-[#2A222F]/[0.08] ${className}`.trim()}
      aria-labelledby={title ? headingId : undefined}
      aria-label={title ? undefined : 'Announcement'}
    >
      <style>{ANNOUNCEMENT_STYLES}</style>

      {/* Full-bleed editorial ticker strip */}
      <div
        aria-hidden="true"
        className="relative z-10 overflow-hidden border-b border-[#2A222F]/[0.08] bg-white/45 py-2.5 backdrop-blur-xs"
      >
        <div className="fp-ann-marquee-track flex w-max items-center gap-10 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.26em] text-[#B84C7D]">
          {Array.from({ length: 10 }).map((_, idx) => (
            <span key={idx} className="inline-flex items-center gap-10">
              <span>{marqueeLabel}</span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#40AADF]" />
            </span>
          ))}
        </div>
      </div>

      {/* Subtle background watermark anchored bottom-left (hidden on small screens) */}
      <div
        aria-hidden="true"
        className="fp-ann-watermark pointer-events-none absolute inset-x-0 bottom-3 z-0 hidden justify-start overflow-hidden px-5 sm:bottom-5 sm:px-8 md:flex lg:px-12"
      >
        <span className="fp-ann-display max-w-full select-none whitespace-nowrap text-[clamp(3.25rem,10vw,8.5rem)] leading-[0.85] tracking-[0.04em] text-[#2A222F]/[0.045]">
          NEW DROP
        </span>
      </div>

      {/* Subtle sweeping contour line across the backdrop */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 260"
        fill="none"
        className="pointer-events-none absolute inset-x-0 top-14 z-0 h-auto w-full opacity-55"
        preserveAspectRatio="none"
      >
        <path
          d="M-40 190 C 220 40, 480 250, 760 120 C 1020 5, 1240 175, 1480 75"
          stroke="#B84C7D"
          strokeOpacity="0.16"
          strokeWidth="1.25"
          strokeDasharray="6 8"
        />
        <path
          d="M-40 218 C 240 85, 510 275, 790 148 C 1050 35, 1260 205, 1480 108"
          stroke="#40AADF"
          strokeOpacity="0.18"
          strokeWidth="1"
        />
      </svg>

      {/* Full-width inner editorial grid */}
      <div className="fp-ann-enter relative z-10 mx-auto grid w-full max-w-[1360px] gap-12 px-5 py-14 sm:px-8 sm:py-20 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:items-center md:gap-14 lg:px-12 lg:py-24">
        {/* Left Copy Column */}
        <div className="flex flex-col items-start text-left">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex h-[1px] w-8 bg-[#B84C7D]" aria-hidden="true" />
            <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#B84C7D]">
              Seasonal Drop
            </span>
            {isExpiringSoon && (
              <span className="rounded-full bg-[#B84C7D]/12 px-3 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#B84C7D]">
                Limited Batch
              </span>
            )}
          </div>

          {title && (
            <h2
              id={headingId}
              className="fp-ann-display mt-5 uppercase leading-[0.88] text-[#2A222F] [overflow-wrap:anywhere] text-[3.2rem] sm:text-[4.4rem] lg:text-[5.2rem]"
            >
              {title}
            </h2>
          )}

          {message && (
            <p className="mt-5 max-w-[44ch] whitespace-pre-line text-[15.5px] leading-[1.7] text-[#4E4456] [overflow-wrap:anywhere] sm:text-[16.5px]">
              {message}
            </p>
          )}

          {/* Fading hairline divider */}
          <div
            aria-hidden="true"
            className="mt-6 h-px w-full max-w-[260px] bg-gradient-to-r from-[#B84C7D]/35 via-[#40AADF]/25 to-transparent"
          />

          {cta && (
            <div className="mt-8 flex flex-wrap items-center gap-5">
              {cta.external ? (
                <a href={cta.href} target="_blank" rel="noopener noreferrer" className={ctaClasses}>
                  <span>{cta.label}</span>
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M7 17 17 7M9 7h8v8" />
                  </svg>
                </a>
              ) : (
                <Link to={cta.href} className={ctaClasses}>
                  <span>{cta.label}</span>
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
              )}

              <div className="flex items-center gap-2 border-l border-[#2A222F]/15 pl-5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#544C5C]">
                <span className="h-2 w-2 rounded-full bg-[#40AADF]" aria-hidden="true" />
                Freshly stocked
              </div>
            </div>
          )}
        </div>

        {/* Right Layered Photo Stage with editorial crop marks */}
        <div className="relative flex items-center justify-center md:justify-end">
          <div className="relative w-full max-w-[560px]">
            {/* Corner registration brackets */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -left-4 -top-4 z-20 h-5 w-5 border-l-2 border-t-2 border-[#B84C7D]/55 sm:-left-5 sm:-top-5"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-4 -right-4 z-20 h-5 w-5 border-b-2 border-r-2 border-[#40AADF]/65 sm:-bottom-5 sm:-right-5"
            />

            {/* Tilted soft pastel backing plate for editorial depth */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-3 -rotate-2 rounded-[2.25rem] border border-[#DF97B8]/45 bg-[#F5DCE8]/60 sm:-inset-4"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-5 -right-4 h-28 w-28 rounded-full bg-[#40AADF]/18 blur-2xl"
            />

            {imageUrl ? (
              <figure className="fp-ann-float relative z-10 m-0 overflow-hidden rounded-[2rem] border border-white bg-white p-2.5 shadow-[0_28px_60px_-24px_rgba(42,34,47,0.22)]">
                <img
                  src={getOptimizedCloudinaryImageUrl(imageUrl, 1200)}
                  alt={imageAlt}
                  loading="lazy"
                  decoding="async"
                  className="mx-auto block max-h-[340px] w-full rounded-[1.4rem] object-cover sm:max-h-[420px] lg:max-h-[460px]"
                />
              </figure>
            ) : (
              <AnnouncementArt />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}