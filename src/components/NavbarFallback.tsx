import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, Moon, Sun, X } from 'lucide-react';
import { ThemeMode } from '../types';

interface NavbarFallbackProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const PORTFOLIO_BASE = 'https://fellixadebayo-eng.github.io/Portofolio';

const PORTFOLIO_SUBLINKS = [
  { label: 'Semua Karya', href: `${PORTFOLIO_BASE}/#portofolio` },
  { label: 'Proyek Pilihan', href: `${PORTFOLIO_BASE}/#proyek` },
  { label: 'Arsip Digital', href: `${PORTFOLIO_BASE}/#arsip` },
];

function hasExternalSharedNavbar(): boolean {
  const candidates = document.querySelectorAll(
    'header:not([data-fallback-navbar]), nav:not([data-fallback-navbar]), [data-shared-navbar], #shared-navbar, .shared-navbar, .dm-navbar, .site-navbar'
  );
  for (const el of candidates) {
    if (!el.closest('#root')) {
      return true;
    }
  }
  return false;
}

export function NavbarFallback({ theme, onToggleTheme }: NavbarFallbackProps) {
  const [showFallback, setShowFallback] = useState(false);
  const [portfolioOpen, setPortfolioOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncNavbarPresence = () => {
      if (hasExternalSharedNavbar()) {
        setShowFallback(false);
      }
    };

    if (hasExternalSharedNavbar()) {
      setShowFallback(false);
      return;
    }

    // Give external shared-navbar.js a brief window to execute before showing fallback
    const timer = window.setTimeout(() => {
      setShowFallback(!hasExternalSharedNavbar());
    }, 450);

    const observer = new MutationObserver(() => {
      if (hasExternalSharedNavbar()) {
        setShowFallback(false);
      }
    });

    observer.observe(document.body, { childList: true, subtree: false });

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      syncNavbarPresence();
    };
  }, []);

  useEffect(() => {
    if (!portfolioOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setPortfolioOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPortfolioOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [portfolioOpen]);

  if (!showFallback) return null;

  return (
    <header
      data-fallback-navbar="true"
      className="fixed inset-x-0 top-0 z-40 h-16 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 backdrop-blur-md"
    >
      <div className="flex h-full w-full items-center justify-between gap-6 px-5 md:px-10 lg:px-14">
        {/* Left: Brand Wordmark */}
        <a
          href={`${PORTFOLIO_BASE}/`}
          className="font-serif text-xl font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
        >
          Fellix Adebayo
        </a>

        {/* Right: Desktop Links + Theme Toggle */}
        <div className="flex items-center gap-4 md:gap-7">
          <nav
            aria-label="Navigasi utama"
            data-fallback-navbar="true"
            className="hidden items-center gap-7 text-sm font-normal text-[var(--text-secondary)] md:flex"
          >
            <a
              href={`${PORTFOLIO_BASE}/`}
              className="transition-colors hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
            >
              Beranda
            </a>

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setPortfolioOpen((prev) => !prev)}
                aria-expanded={portfolioOpen}
                className="inline-flex items-center gap-1 transition-colors hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
              >
                <span>Portofolio</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    portfolioOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {portfolioOpen ? (
                <div className="absolute right-0 top-full mt-3 w-48 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1.5">
                  {PORTFOLIO_SUBLINKS.map((item) => (
                    <a
                      key={item.label}
                      href={item.href}
                      onClick={() => setPortfolioOpen(false)}
                      className="block px-4 py-2 text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              ) : null}
            </div>

            <a
              href={`${PORTFOLIO_BASE}/perpustakaan`}
              className="transition-colors hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
            >
              Perpustakaan
            </a>

            <a
              href={`${PORTFOLIO_BASE}/playground`}
              className="text-[var(--text-primary)] transition-colors hover:text-[var(--accent)] whitespace-nowrap shrink-0"
            >
              Playground
            </a>
          </nav>

          {/* Theme Toggle Square Button */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'
            }
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-primary)] md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen ? (
        <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-5 py-4 md:hidden">
          <nav
            aria-label="Navigasi seluler"
            data-fallback-navbar="true"
            className="flex flex-col space-y-3 text-sm text-[var(--text-secondary)]"
          >
            <a
              href={`${PORTFOLIO_BASE}/`}
              onClick={() => setMobileMenuOpen(false)}
              className="py-1 hover:text-[var(--text-primary)]"
            >
              Beranda
            </a>
            <a
              href={`${PORTFOLIO_BASE}/#portofolio`}
              onClick={() => setMobileMenuOpen(false)}
              className="py-1 hover:text-[var(--text-primary)]"
            >
              Portofolio
            </a>
            <a
              href={`${PORTFOLIO_BASE}/perpustakaan`}
              onClick={() => setMobileMenuOpen(false)}
              className="py-1 hover:text-[var(--text-primary)]"
            >
              Perpustakaan
            </a>
            <a
              href={`${PORTFOLIO_BASE}/playground`}
              onClick={() => setMobileMenuOpen(false)}
              className="py-1 text-[var(--text-primary)] hover:text-[var(--accent)]"
            >
              Playground
            </a>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
