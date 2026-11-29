import React, { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';

/**
 * BrandLogo — Refined Apple & Linear aesthetic
 * Perfectly aligned orbital icon, crisp wordmark in Geist, and subtle miniaturized AI badge.
 */
export function BrandLogo() {
  return (
    <div className="flex items-center gap-2.5 select-none group">
      {/* Refined Orbital Icon Container */}
      <div className="w-8 h-8 rounded-lg bg-[#252329] flex items-center justify-center border border-black/10 shadow-xs transition-transform duration-200 group-hover:scale-[1.03]">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="8.5" stroke="#FFFFFF" strokeWidth="1.3" strokeDasharray="2 2" />
          <ellipse
            cx="12"
            cy="12"
            rx="8.5"
            ry="3.6"
            transform="rotate(-32 12 12)"
            stroke="#C5A5B3"
            strokeWidth="1.6"
          />
          <circle cx="12" cy="12" r="2.2" fill="#FFFFFF" />
        </svg>
      </div>

      {/* Refined Wordmark & Subdued AI Badge */}
      <div className="flex items-center gap-2">
        <span className="font-geist font-semibold text-[15.5px] tracking-tight text-[#252329]">
          SellerCopilot
        </span>
        <span className="font-mono text-[9px] font-medium tracking-wider px-1.5 py-[2px] rounded-md bg-[#A8798C]/10 border border-[#A8798C]/25 text-[#A8798C] leading-none uppercase">
          AI
        </span>
      </div>
    </div>
  );
}

/**
 * Navbar — Premium Frosted-Glass Floating Navbar
 * Inspired by Apple & Linear typography, spacing, transitions, and active indicators.
 */
export function Navbar({ onOpenAuth, onNavigate, onOpenDashboard }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const [isScrolled, setIsScrolled] = useState(false);

  const navLinks = [
    { label: 'Features', target: 'adgenius-section' },
    { label: 'How it works', target: 'how-it-works-section' },
    { label: 'Voice Assistant', target: 'voice-section' },
    { label: 'About', target: 'problem-section' },
  ];

  // Track scroll position to enhance frosted floating elevation
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);

      // Determine active section based on current scroll offset
      const scrollPos = window.scrollY + 140;
      for (let i = navLinks.length - 1; i >= 0; i--) {
        const el = document.getElementById(navLinks[i].target);
        if (el && el.offsetTop <= scrollPos) {
          setActiveSection(navLinks[i].target);
          return;
        }
      }
      if (window.scrollY < 200) {
        setActiveSection('');
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLinkClick = (targetId) => {
    setMobileOpen(false);
    setActiveSection(targetId);
    if (onNavigate) {
      onNavigate(targetId);
    } else {
      const el = document.getElementById(targetId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        isScrolled
          ? 'bg-white/90 backdrop-blur-md border-b border-[#EAE8E6] shadow-[0_2px_12px_rgba(0,0,0,0.025)]'
          : 'bg-white/90 backdrop-blur-md border-b border-[#EAE8E6]/80'
      }`}
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between">
        {/* Brand Logo Anchor */}
        <button
          type="button"
          onClick={() => {
            setActiveSection('');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="cursor-pointer text-left focus:outline-none"
        >
          <BrandLogo />
        </button>

        {/* Desktop Nav Links — Geist Typography with Pill Spacing & Active Indicator */}
        <nav className="hidden md:flex items-center gap-1 lg:gap-1.5 p-1 rounded-full">
          {navLinks.map((item) => {
            const isActive = activeSection === item.target;
            return (
              <button
                key={item.target}
                type="button"
                onClick={() => handleLinkClick(item.target)}
                className={`relative px-3.5 py-1.5 font-geist text-[13.5px] font-medium rounded-full transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'text-[#252329] bg-[#252329]/[0.05]'
                    : 'text-[#56535D] hover:text-[#252329] hover:bg-[#252329]/[0.03]'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#A8798C] transition-all duration-300" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Desktop Actions: Simple Text Sign In + Black Rounded Get Started Button */}
        <div className="hidden md:flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenAuth}
            className="font-geist text-[13.5px] font-medium text-[#56535D] hover:text-[#252329] px-3 py-1.5 transition-colors cursor-pointer rounded-lg hover:bg-[#252329]/[0.02]"
          >
            Sign in
          </button>

          <button
            type="button"
            onClick={() => handleLinkClick('adgenius-section')}
            className="group bg-[#252329] hover:bg-[#18171B] active:scale-[0.98] text-white font-geist text-[13px] font-medium px-4 py-2 rounded-full transition-all duration-200 inline-flex items-center gap-1.5 cursor-pointer shadow-xs hover:shadow-sm"
          >
            <span>Get Started</span>
            <span className="text-[12px] transition-transform duration-200 group-hover:translate-x-0.5">
              →
            </span>
          </button>
        </div>

        {/* Mobile Hamburger Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2 rounded-xl border border-[#EAE8E6] bg-white/80 hover:bg-white text-[#252329] transition-colors"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Responsive Mobile Drawer with Frosted Glass Styling */}
      {mobileOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-xl border-b border-[#EAE8E6] px-5 py-5 space-y-3 shadow-lg">
          <div className="space-y-1">
            {navLinks.map((item) => {
              const isActive = activeSection === item.target;
              return (
                <button
                  key={item.target}
                  type="button"
                  onClick={() => handleLinkClick(item.target)}
                  className={`block w-full text-left px-3.5 py-2.5 rounded-xl font-geist text-[14.5px] font-medium transition-all ${
                    isActive
                      ? 'bg-[#252329]/[0.05] text-[#252329]'
                      : 'text-[#56535D] hover:text-[#252329] hover:bg-[#252329]/[0.02]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span>{item.label}</span>
                    {isActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#A8798C]" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#F0EFEA] flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAuth?.();
              }}
              className="w-full py-2.5 font-geist text-[14px] font-medium text-[#252329] border border-[#EAE8E6] rounded-xl bg-[#FAF9F7] hover:bg-white transition-colors"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('adgenius-section')}
              className="w-full py-2.5 font-geist text-[14px] font-medium text-white bg-[#252329] hover:bg-[#18171B] rounded-full flex items-center justify-center gap-1.5 shadow-xs transition-all"
            >
              <span>Get Started</span>
              <span>→</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
