import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import logo from '../../assets/logo.png';

/**
 * Public destinations. Paths must stay in sync with app/router.jsx.
 */
const NAV_LINKS = [
  { label: 'Home', to: '/', icon: 'home' },
  { label: 'Menu', to: '/menu', icon: 'menu' },
  { label: 'Gallery', to: '/gallery', icon: 'gallery' },
  { label: 'Reviews', to: '/reviews', icon: 'reviews' },
  { label: 'About', to: '/about', icon: 'about' },
  { label: 'Contact', to: '/contact', icon: 'contact' },
];

const MOBILE_PRIMARY_LINKS = NAV_LINKS.slice(0, 4);
const MOBILE_DRAWER_LINKS = NAV_LINKS.slice(4);

/**
 * Scoped styles for the small-screen frosted ice navbar.
 */
const HEADER_STYLES = `
@media (max-width: 1023.98px) {
  body { padding-bottom: calc(6rem + env(safe-area-inset-bottom, 0px)); }
}
.fp-tabbar { scrollbar-width: none; -ms-overflow-style: none; }
.fp-tabbar::-webkit-scrollbar { display: none; }

/* Frosted glass + micro ice-crystal grain */
.fp-frost-shell {
  background:
    linear-gradient(
      145deg,
      rgba(255, 255, 255, 0.78) 0%,
      rgba(232, 246, 255, 0.68) 52%,
      rgba(246, 236, 244, 0.72) 100%
    );
  backdrop-filter: blur(22px) saturate(165%);
  -webkit-backdrop-filter: blur(22px) saturate(165%);
  border: 1px solid rgba(255, 255, 255, 0.85);
  box-shadow:
    0 18px 36px -14px rgba(23, 100, 148, 0.28),
    0 4px 12px -4px rgba(184, 76, 125, 0.12),
    inset 0 1.5px 0 rgba(255, 255, 255, 0.95),
    inset 0 -1px 0 rgba(164, 214, 242, 0.45);
}

/* Subtle crystalline frost noise overlay */
.fp-frost-shell::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  opacity: 0.34;
  mix-blend-mode: overlay;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23f)' opacity='0.55'/%3E%3C/svg%3E");
  background-size: 140px 140px;
}

/* Sliding berry-sorbet active pill */
.fp-scoop-pill {
  background: linear-gradient(155deg, #d86296 0%, #b84c7d 60%, #9f3d6a 100%);
  box-shadow:
    0 8px 18px -6px rgba(184, 76, 125, 0.55),
    inset 0 1px 1px rgba(255, 255, 255, 0.45),
    inset 0 -1.5px 2px rgba(120, 32, 72, 0.28);
  transition: transform 420ms cubic-bezier(0.34, 1.32, 0.64, 1);
  overflow: hidden;
}

.fp-scoop-shimmer {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    110deg,
    transparent 20%,
    rgba(255, 255, 255, 0.32) 48%,
    transparent 76%
  );
  transform: translateX(-120%);
  animation: fp-frost-sweep 650ms ease-out forwards;
}

@keyframes fp-frost-sweep {
  from { transform: translateX(-120%); }
  to { transform: translateX(120%); }
}

@media (prefers-reduced-motion: reduce) {
  .fp-scoop-pill { transition-duration: 1ms; }
  .fp-scoop-shimmer { animation: none; }
}
`;

function TabIcon({ name, className = 'h-[18px] w-[18px] shrink-0' }) {
  const common = {
    viewBox: '0 0 24 24',
    'aria-hidden': 'true',
    className,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.7',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };

  switch (name) {
    case 'home':
      return (
        <svg {...common}>
          <path d="M4 10.4 12 4l8 6.4V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h10" />
        </svg>
      );
    case 'gallery':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <circle cx="8.5" cy="10" r="1.4" />
          <path d="m5.5 17 4.3-4.3 3 3L16.5 12l2.5 2.5" />
        </svg>
      );
    case 'reviews':
      return (
        <svg {...common}>
          <path d="m12 4.2 2.4 4.8 5.3.8-3.8 3.7.9 5.3-4.8-2.5-4.8 2.5.9-5.3L4.3 9.8l5.3-.8z" />
        </svg>
      );
    case 'about':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 11v5.5" />
          <path d="M12 7.8h.01" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
          <path d="m4.5 7.5 7.5 5.6 7.5-5.6" />
        </svg>
      );
  }
}

export default function PublicHeader({
  isMobileMenuOpen = false,
  onToggleMobileMenu,
  onCloseMobileMenu,
}) {
  const location = useLocation();
  const isHomePage = location.pathname === '/';
  const menuAnchorRef = useRef(null);

  const activePrimaryIndex = MOBILE_PRIMARY_LINKS.findIndex((link) =>
    link.to === '/'
      ? location.pathname === '/'
      : location.pathname.startsWith(link.to)
  );

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onCloseMobileMenu?.();
    };

    const handlePointerDown = (event) => {
      if (
        isMobileMenuOpen &&
        menuAnchorRef.current &&
        !menuAnchorRef.current.contains(event.target)
      ) {
        onCloseMobileMenu?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isMobileMenuOpen, onCloseMobileMenu]);

  useEffect(() => {
    if (location.pathname !== '/' || location.hash !== '#bulk-order') return undefined;

    const frame = window.requestAnimationFrame(() => {
      document.getElementById('bulk-order')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [location.hash, location.pathname]);

  return (
    <>
      <style>{HEADER_STYLES}</style>

      {/* Non-sticky header blended into the hero on the homepage across all screens */}
      <header className="relative z-50">
        <div
          className={[
            'transition-colors',
            isHomePage ? 'bg-transparent' : 'border-b border-line bg-white',
          ].join(' ')}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
            <Link
              to="/"
              aria-label="Frosty Pearls — home"
              className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-rich focus-visible:ring-offset-2 focus-visible:ring-offset-white"
            >
              <img
                src={logo}
                alt="Frosty Pearls"
                className="block h-auto w-[96px] object-contain sm:w-[110px] lg:w-[120px]"
              />
            </Link>

            <div className="flex items-center gap-2 lg:gap-5">
              <nav aria-label="Main" className="hidden lg:block">
                <ul className="flex items-center gap-1">
                  {NAV_LINKS.map((link) => (
                    <li key={link.to}>
                      <NavLink
                        to={link.to}
                        end={link.to === '/'}
                        className={({ isActive }) =>
                          [
                            'group relative inline-flex items-center rounded-lg px-3 py-2 text-[15px] font-medium transition-colors duration-200',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-rich',
                            isActive ? 'text-pink-rich font-semibold' : 'text-ink hover:text-pink-rich',
                          ].join(' ')
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {link.label}
                            <span
                              aria-hidden="true"
                              className={[
                                'pointer-events-none absolute inset-x-3 -bottom-0.5 h-[2.5px] rounded-full transition-colors duration-200',
                                isActive ? 'bg-pink-rich' : 'bg-transparent group-hover:bg-fresh-sky',
                              ].join(' ')}
                            />
                          </>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>

              <Link
                to="/#bulk-order"
                onClick={() => {
                  onCloseMobileMenu?.();
                  if (location.pathname === '/') {
                    document.getElementById('bulk-order')?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    });
                  }
                }}
                className="inline-flex min-h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-fresh-sky px-3.5 text-[12px] font-semibold text-ink shadow-sm transition-transform active:scale-95 hover:bg-sky-rich hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-rich focus-visible:ring-offset-2 sm:px-5 sm:text-[13px] lg:min-h-11 lg:text-sm"
              >
                Enquire
              </Link>

              {/* Origin-aware menu trigger + themed popover for About & Contact */}
              <div ref={menuAnchorRef} className="relative lg:hidden">
                <button
                  type="button"
                  onClick={onToggleMobileMenu}
                  aria-expanded={isMobileMenuOpen}
                  aria-haspopup="menu"
                  aria-label={isMobileMenuOpen ? 'Close menu' : 'More pages'}
                  className={[
                    'inline-flex h-10 w-10 items-center justify-center rounded-full border shadow-xs backdrop-blur transition-all active:scale-95',
                    isMobileMenuOpen
                      ? 'border-pink-rich bg-pink-rich text-white'
                      : 'border-pink-mist/70 bg-soft-pink/95 text-pink-rich hover:bg-pink-mist/25',
                  ].join(' ')}
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    {isMobileMenuOpen ? (
                      <path d="M6 6l12 12M18 6 6 18" />
                    ) : (
                      <path d="M4 7h16M4 12h16M4 17h16" />
                    )}
                  </svg>
                </button>

                <div
                  role="menu"
                  aria-hidden={!isMobileMenuOpen}
                  className={[
                    'absolute right-0 top-full mt-2 w-48 origin-top-right rounded-2xl border-2 border-pink-mist/70 bg-cream p-2 shadow-[0_16px_36px_-12px_rgba(184,76,125,0.28)] transition-all duration-200 ease-out',
                    isMobileMenuOpen
                      ? 'pointer-events-auto scale-100 opacity-100'
                      : 'pointer-events-none scale-90 opacity-0',
                  ].join(' ')}
                >
                  <p className="px-2.5 pb-1.5 pt-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-pink-rich/80">
                    More
                  </p>
                  <ul className="flex flex-col gap-1">
                    {MOBILE_DRAWER_LINKS.map((link, idx) => (
                      <li key={link.to}>
                        <NavLink
                          to={link.to}
                          role="menuitem"
                          tabIndex={isMobileMenuOpen ? 0 : -1}
                          onClick={() => onCloseMobileMenu?.()}
                          className={({ isActive }) =>
                            [
                              'flex min-h-[42px] items-center gap-2.5 rounded-xl px-2.5 text-[14px] font-semibold transition-colors',
                              isActive
                                ? 'bg-pink-rich text-white shadow-xs'
                                : 'bg-white/80 text-ink hover:bg-soft-blue hover:text-sky-rich',
                            ].join(' ')
                          }
                        >
                          {({ isActive }) => (
                            <>
                              <span
                                className={[
                                  'flex h-7 w-7 items-center justify-center rounded-lg',
                                  isActive
                                    ? 'bg-white/20 text-white'
                                    : idx === 0
                                      ? 'bg-soft-pink text-pink-rich'
                                      : 'bg-soft-blue text-sky-rich',
                                ].join(' ')}
                              >
                                <TabIcon name={link.icon} className="h-4 w-4 shrink-0" />
                              </span>
                              {link.label}
                            </>
                          )}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Small-screen frosted ice-cream bottom navigation bar */}
      <nav
        aria-label="Primary"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 pb-[env(safe-area-inset-bottom,0px)] lg:hidden"
      >
        <div className="mx-auto w-full max-w-md px-3.5 pb-3 pt-2">
          <div className="fp-frost-shell pointer-events-auto relative rounded-full p-1.5">
            <ul className="fp-tabbar relative grid grid-cols-4 items-stretch">
              {/* Sliding glossy berry-sorbet active pill */}
              {activePrimaryIndex >= 0 && (
                <span
                  aria-hidden="true"
                  className="fp-scoop-pill pointer-events-none absolute inset-y-0 left-0 w-1/4 rounded-full"
                  style={{
                    transform: `translate3d(${activePrimaryIndex * 100}%, 0, 0)`,
                  }}
                >
                  <span key={activePrimaryIndex} className="fp-scoop-shimmer" />
                </span>
              )}

              {MOBILE_PRIMARY_LINKS.map((link) => (
                <li key={link.to} className="relative z-10">
                  <NavLink
                    to={link.to}
                    end={link.to === '/'}
                    onClick={() => onCloseMobileMenu?.()}
                    className={({ isActive }) =>
                      [
                        'flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-full px-1.5 py-1.5 transition-all duration-300 active:scale-90',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-rich focus-visible:ring-offset-2 focus-visible:ring-offset-white',
                        isActive
                          ? 'text-white'
                          : 'text-ink-soft hover:text-sky-rich',
                      ].join(' ')
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <TabIcon
                          name={link.icon}
                          className={[
                            'h-[18px] w-[18px] shrink-0 transition-transform duration-300 ease-out',
                            isActive ? '-translate-y-0.5 scale-105' : '',
                          ].join(' ')}
                        />
                        <span
                          className={[
                            'max-w-full truncate text-[10.5px] leading-none tracking-[0.01em] transition-all duration-200',
                            isActive ? 'font-bold' : 'font-semibold',
                          ].join(' ')}
                        >
                          {link.label}
                        </span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </nav>
    </>
  );
}