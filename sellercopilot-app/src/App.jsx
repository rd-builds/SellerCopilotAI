import React, { useState, useEffect } from 'react';
import LandingPage from './App.tsx';
import Dashboard from './Dashboard.jsx';

export default function App() {
  // Navigation state: 'landing' or 'dashboard'
  const [currentPage, setCurrentPage] = useState(() => {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#dashboard')) {
      return 'dashboard';
    }
    return 'landing';
  });

  // Inject Geist & Geist Mono (Google Fonts + CDN fallbacks) & Minimalist Grid Styles
  useEffect(() => {
    // 1. Google Fonts for Geist and Geist Mono
    const geistGoogle = document.createElement('link');
    geistGoogle.rel = 'stylesheet';
    geistGoogle.href =
      'https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500;600&display=swap';
    document.head.appendChild(geistGoogle);

    // 2. CDN Fallbacks for Geist Sans and Geist Mono
    const geistCdn = document.createElement('link');
    geistCdn.rel = 'stylesheet';
    geistCdn.href = 'https://cdn.jsdelivr.net/npm/geist@1.3.1/dist/font/geist-sans/style.css';
    document.head.appendChild(geistCdn);

    const geistMonoCdn = document.createElement('link');
    geistMonoCdn.rel = 'stylesheet';
    geistMonoCdn.href = 'https://cdn.jsdelivr.net/npm/geist@1.3.1/dist/font/geist-mono/style.css';
    document.head.appendChild(geistMonoCdn);

    // 3. Inject CSS for Geist typography & crisp rendering
    const style = document.createElement('style');
    style.innerHTML = `
      :root {
        --font-geist: 'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        --font-geist-mono: 'Geist Mono', ui-monospace, SFMono-Regular, Roboto Mono, Menlo, monospace;
      }
      body {
        background-color: #FAFAFB;
        color: #09090B;
        font-family: var(--font-geist);
        background-size: 64px 64px;
        background-image:
          linear-gradient(to right, rgba(228, 228, 233, 0.72) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(228, 228, 233, 0.72) 1px, transparent 1px);
        overflow-x: hidden;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        text-rendering: optimizeLegibility;
      }
      .font-sans {
        font-family: var(--font-geist);
      }
      .font-display {
        font-family: var(--font-geist);
        letter-spacing: -0.025em;
      }
      .font-mono {
        font-family: var(--font-geist-mono);
        font-feature-settings: 'tnum';
      }
      .tabular-nums {
        font-variant-numeric: tabular-nums;
        font-feature-settings: 'tnum';
      }
    `;
    document.head.appendChild(style);
  }, []);

  // Listen to browser navigation / hash change
  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash.startsWith('#dashboard')) {
        setCurrentPage('dashboard');
      } else if (!window.location.hash || window.location.hash === '#') {
        setCurrentPage('landing');
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Intercept clicks on "Start Exploring" buttons across the landing page
  useEffect(() => {
    if (currentPage !== 'landing') return;

    const handleGlobalClick = (e) => {
      const button = e.target.closest('button');
      if (!button) return;

      const text = button.textContent?.trim().toLowerCase() || '';
      if (text.includes('start exploring') || text.includes('explore sellercopilot')) {
        e.preventDefault();
        e.stopPropagation();
        setCurrentPage('dashboard');
        window.location.hash = '#dashboard';
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    };

    // Use capture phase to intercept before internal scroll handlers trigger
    document.addEventListener('click', handleGlobalClick, true);
    return () => {
      document.removeEventListener('click', handleGlobalClick, true);
    };
  }, [currentPage]);

  const handleNavigateHome = () => {
    setCurrentPage('landing');
    if (window.location.hash.startsWith('#dashboard')) {
      window.location.hash = '';
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (currentPage === 'dashboard') {
    return <Dashboard onNavigateHome={handleNavigateHome} />;
  }

  return <LandingPage />;
}
