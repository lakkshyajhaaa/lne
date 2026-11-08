import React, { useState } from 'react';
import { Sun, Moon, ArrowUpRight, Menu, X } from 'lucide-react';
import { Wordmark } from '../brand/Wordmark.js';

interface WebsiteNavProps {
  onLaunchWorkspace: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const WebsiteNav: React.FC<WebsiteNavProps> = ({
  onLaunchWorkspace,
  theme,
  onToggleTheme,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <nav className="sticky top-0 z-50 w-full bg-lne-paper/95 backdrop-blur-sm border-b border-lne-border transition-colors duration-200">
      {/* Top Folio Header Strip */}
      <div className="hidden md:flex items-center justify-between px-6 lg:px-12 py-1.5 border-b border-lne-border text-[10px] font-mono tracking-widest text-lne-text-muted uppercase">
        <div className="flex items-center gap-4">
          <span className="font-semibold text-lne-accent">THE INTELLECTUAL CREATIVE STUDIO</span>
          <span>•</span>
          <span>PUBLICATION REF. 2026.A</span>
        </div>
        <div className="flex items-center gap-6">
          <span>SOURCE: PLAIN MARKDOWN</span>
          <span>•</span>
          <span>DISCIPLINE: TECHNICAL KNOWLEDGE</span>
          <span>•</span>
          <span>ln(e) = 1.0</span>
        </div>
      </div>

      {/* Main Masthead Line */}
      <div className="max-w-7xl mx-auto px-6 lg:px-12 h-16 flex items-center justify-between">
        {/* Left: Wordmark & Proposition Subtitle */}
        <div className="flex items-baseline gap-6">
          <Wordmark size="xl" showAnnotation onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
          <span className="hidden lg:inline text-xs font-serif italic text-lne-text-secondary">
            A space for ideas to take shape.
          </span>
        </div>

        {/* Center: Editorial Section Navigation */}
        <div className="hidden md:flex items-center gap-8 text-[11px] font-mono tracking-wider uppercase text-lne-text-secondary">
          <button
            onClick={() => scrollTo('manifesto')}
            className="hover:text-lne-accent transition-colors py-1"
          >
            01. Manifesto
          </button>
          <button
            onClick={() => scrollTo('progression')}
            className="hover:text-lne-accent transition-colors py-1"
          >
            02. Progression
          </button>
          <button
            onClick={() => scrollTo('specimen')}
            className="hover:text-lne-accent transition-colors py-1"
          >
            03. Specimen
          </button>
          <button
            onClick={() => scrollTo('architecture')}
            className="hover:text-lne-accent transition-colors py-1"
          >
            04. Architecture
          </button>
          <button
            onClick={() => scrollTo('colophon')}
            className="hover:text-lne-accent transition-colors py-1"
          >
            05. Colophon
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-3">
          {/* GitHub Source Link */}
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 text-xs font-mono text-lne-text-secondary hover:text-lne-accent transition-colors"
          >
            <span>Source</span>
            <ArrowUpRight className="w-3 h-3 text-lne-accent" />
          </a>

          {/* Theme Toggle */}
          <button
            onClick={onToggleTheme}
            className="p-1.5 text-lne-text-secondary hover:text-lne-accent transition-colors"
            title={`Switch to ${theme === 'dark' ? 'Warm Paper' : 'Dark Carbon'} mode`}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-lne-accent" />}
          </button>

          {/* Primary Monograph Action: Launch Workspace */}
          <button
            onClick={onLaunchWorkspace}
            className="inline-flex items-center gap-2 px-4 py-2 border border-lne-border-strong hover:border-lne-accent bg-lne-surface hover:bg-lne-elevated text-lne-text hover:text-lne-accent text-xs font-mono uppercase tracking-wider transition-all duration-150"
          >
            <span>Enter Workspace</span>
            <span className="text-lne-accent">→</span>
          </button>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-1.5 text-lne-text-secondary hover:text-lne-text"
            aria-label="Toggle mobile menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-lne-border bg-lne-surface px-6 py-6 flex flex-col gap-4 text-xs font-mono uppercase tracking-wider text-lne-text-secondary">
          <button
            onClick={() => scrollTo('manifesto')}
            className="text-left py-2 hover:text-lne-accent border-b border-lne-border/60"
          >
            01. Manifesto
          </button>
          <button
            onClick={() => scrollTo('progression')}
            className="text-left py-2 hover:text-lne-accent border-b border-lne-border/60"
          >
            02. Progression
          </button>
          <button
            onClick={() => scrollTo('specimen')}
            className="text-left py-2 hover:text-lne-accent border-b border-lne-border/60"
          >
            03. Working Specimen
          </button>
          <button
            onClick={() => scrollTo('architecture')}
            className="text-left py-2 hover:text-lne-accent border-b border-lne-border/60"
          >
            04. Architecture
          </button>
          <button
            onClick={() => scrollTo('colophon')}
            className="text-left py-2 hover:text-lne-accent border-b border-lne-border/60"
          >
            05. Colophon
          </button>

          <button
            onClick={() => {
              setMobileMenuOpen(false);
              onLaunchWorkspace();
            }}
            className="mt-2 py-3 bg-lne-accent text-white font-mono text-xs uppercase tracking-wider text-center"
          >
            Launch Workspace →
          </button>
        </div>
      )}
    </nav>
  );
};
