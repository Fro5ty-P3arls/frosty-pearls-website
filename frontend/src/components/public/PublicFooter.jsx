import { Link } from 'react-router-dom';
import logo from '../../assets/logo.png';

const FOOTER_GROUPS = [
  {
    title: 'Explore',
    links: [
      { label: 'Home', to: '/' },
      { label: 'Menu', to: '/menu' },
      { label: 'Gallery', to: '/gallery' },
    ],
  },
  {
    title: 'Discover',
    links: [
      { label: 'Reviews', to: '/reviews' },
      { label: 'About', to: '/about' },
      { label: 'Contact', to: '/contact' },
    ],
  },
];

const STORE_ADDRESS =
  'Frosty Pearls, 7th Cross Rd, Bohra Layout, Gottigere, Bengaluru, Karnataka 560083';

const MAP_QUERY = encodeURIComponent(STORE_ADDRESS);

const MAP_EMBED_URL = `https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3889.7853297917436!2d77.58900457483925!3d12.857137387447784!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bae6b109b6ac42f%3A0xa2cfe25ace1af8ef!2sFrosty%20Pearls!5e0!3m2!1sen!2sin!4v1798561088822!5m2!1sen!2sin`;

const linkClasses =
  'inline-flex min-h-9 items-center justify-start gap-2 rounded-md text-[15px] font-medium text-white/95 transition-colors hover:text-cream hover:underline hover:decoration-pink-mist hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream sm:min-h-0 sm:py-1';

export default function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="w-full border-t-4 border-pink-mist bg-sky-rich text-white">
      <div className="mx-auto w-full max-w-[1600px] px-5 py-10 sm:px-8 sm:py-12 lg:px-12">
        <div className="grid grid-cols-1 items-start gap-x-8 gap-y-7 text-left lg:grid-cols-[1.2fr_0.8fr_0.8fr_1.6fr_1.4fr] lg:gap-x-10 lg:gap-y-8">
          <div className="flex flex-col items-start border-b border-white/15 pb-7 text-left lg:border-b-0 lg:pb-0">
            <Link
              to="/"
              aria-label="Frosty Pearls — home"
              className="inline-block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream focus-visible:ring-offset-2 focus-visible:ring-offset-sky-rich"
            >
              <img
                src={logo}
                alt="Frosty Pearls"
                style={{ width: '170px', height: 'auto', maxWidth: '100%' }}
                className="block object-contain"
              />
            </Link>
            <p className="mt-2.5 max-w-[260px] text-[14.5px] font-medium leading-relaxed text-white/90">
              A little sweetness in every scoop.
            </p>
          </div>

          <nav aria-label="Explore" className="flex flex-col items-start">
            <h2 className="rounded-md bg-sky-deep/65 px-2.5 py-1 text-[13.5px] font-extrabold uppercase tracking-[0.16em] text-cream">
              Explore
            </h2>
            <ul className="mt-3 flex flex-col gap-1.5">
              {FOOTER_GROUPS[0].links.map((link, idx) => (
                <li key={link.to}>
                  <Link to={link.to} className={linkClasses}>
                    <span aria-hidden="true" className="font-mono text-xs text-cream/70 lg:hidden">
                      0{idx + 1}.
                    </span>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Discover" className="flex flex-col items-start">
            <h2 className="rounded-md bg-sky-deep/65 px-2.5 py-1 text-[13.5px] font-extrabold uppercase tracking-[0.16em] text-cream">
              Discover
            </h2>
            <ul className="mt-3 flex flex-col gap-1.5">
              {FOOTER_GROUPS[1].links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className={linkClasses}>
                    <span aria-hidden="true" className="text-xs text-cream/75 lg:hidden">
                      →
                    </span>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <section
            aria-labelledby="footer-contact-heading"
            className="flex min-w-0 flex-col items-start border-t border-white/15 pt-7 lg:border-t-0 lg:pt-0"
          >
            <h2
              id="footer-contact-heading"
              className="rounded-md bg-sky-deep/65 px-2.5 py-1 text-[13.5px] font-extrabold uppercase tracking-[0.16em] text-cream"
            >
              Contact us
            </h2>

            <div className="mt-3 flex flex-col items-start gap-3 text-[14.5px] leading-snug">
              <a
                href={`https://maps.google.com/?q=${MAP_QUERY}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-[300px] items-start gap-2.5 rounded-md text-left text-white/95 transition-colors hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-cream"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
                <span>
                  Frosty Pearls, 7th Cross Rd, Bohra Layout, Gottigere, Bengaluru, Karnataka 560083
                </span>
              </a>

              <a
                href="mailto:fp.treats@gmail.com"
                className="inline-flex items-start gap-2.5 whitespace-nowrap rounded-md text-white/95 transition-colors hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-cream"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m4 7 8 6 8-6" />
                </svg>
                <span>fp.treats@gmail.com</span>
              </a>

              <a
                href="tel:+917259831351"
                className="inline-flex items-start gap-2.5 whitespace-nowrap rounded-md text-white/95 transition-colors hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-cream"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M7.2 3.8h2.5l1.2 4.1-1.8 1.6a15 15 0 0 0 5.4 5.4l1.6-1.8 4.1 1.2v2.5a2 2 0 0 1-2.2 2A16.3 16.3 0 0 1 5.2 6a2 2 0 0 1 2-2.2Z" />
                </svg>
                <span>72598 31351</span>
              </a>
            </div>
          </section>

          <div className="flex w-full flex-col items-start">
            <h2 className="rounded-md bg-sky-deep/65 px-2.5 py-1 text-[13.5px] font-extrabold uppercase tracking-[0.16em] text-cream">
              Find us
            </h2>
            <div className="relative mt-3 h-[165px] w-full min-w-0 overflow-hidden rounded-xl border-2 border-pink-mist/70 bg-white/10 shadow-sm">
              <iframe
                title="Map to Frosty Pearls in Gottigere, Bengaluru"
                src={MAP_EMBED_URL}
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
                className="absolute inset-0 block !h-full !w-full min-w-0 border-0"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/15 bg-sky-deep">
        <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-2 px-5 py-4 text-center text-[14.5px] text-white/90 sm:flex-row sm:px-8 sm:text-left lg:px-12">
          <p>© {year} Frosty Pearls. All rights reserved.</p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md font-medium text-white transition-colors hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream sm:min-h-0"
          >
            Back to top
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
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        </div>
      </div>
    </footer>
  );
}