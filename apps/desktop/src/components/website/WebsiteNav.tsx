import React, { useState } from 'react';
import { Sun, Moon, ArrowRight, Github, Menu, X, Sparkles } from 'lucide-react';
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
    <nav className="sticky top-0 z-50 w-full border-b border-lne-border bg-lne-paper/90 backdrop-blur-md transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Wordmark */}
        <div className="flex items-center gap-4">
          <Wordmark size="xl" showAnnotation onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
          <div className="hidden md:flex items-center gap-1.5 pl-3 border-l border-lne-border text-[11px] font-mono text-lne-text-muted">
            <span className="w-1.5 h-1.5 rounded-full bg-lne-accent animate-pulse" />
            <span>v0.1.0 • local-first</span>
          </div>
        </div>

        {/* Desktop Navigation Links */}
        <div className="hidden lg:flex items-center gap-7 text-xs font-mono uppercase tracking-wider text-lne-text-secondary">
          <button
            onClick={() => scrollTo('philosophy')}
            className="hover:text-lne-accent transition-colors"
          >
            Philosophy
          </button>
          <button
            onClick={() => scrollTo('progression')}
            className="hover:text-lne-accent transition-colors"
          >
            Progression
          </button>
          <button
            onClick={() => scrollTo('showcase')}
            className="hover:text-lne-accent transition-colors"
          >
            Showcase
          </button>
          <button
            onClick={() => scrollTo('architecture')}
            className="hover:text-lne-accent transition-colors"
          >
            Architecture
          </button>
          <button
            onClick={() => scrollTo('use-cases')}
            className="hover:text-lne-accent transition-colors"
          >
            Applications
          </button>
          <button
            onClick={() => scrollTo('ownership')}
            className="hover:text-lne-accent transition-colors"
          >
            Ownership
          </button>
        </div>

        {/* Right Action Buttons */}
        <div className="flex items-center gap-3">
          {/* GitHub Link */}
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded border border-lne-border hover:border-lne-border-strong text-xs font-mono text-lne-text-secondary hover:text-lne-text transition-colors"
            title="GitHub Repository"
          >
            <Github className="w-3.5 h-3.5" />
            <span>GitHub</span>
          </a>

          {/* Theme Toggle Button */}
          <button
            onClick={onToggleTheme}
            className="p-2 rounded border border-lne-border hover:border-lne-border-strong text-lne-text-secondary hover:text-lne-text transition-colors"
            title={`Switch to ${theme === 'dark' ? 'Paper (Light)' : 'Obsidian (Dark)'} Theme`}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-lne-accent" />}
          </button>

          {/* Primary Call to Action: Launch Live Workspace */}
          <button
            onClick={onLaunchWorkspace}
            className="flex items-center gap-2 px-4 py-2 rounded bg-lne-accent hover:bg-lne-accent-hover text-white text-xs font-medium tracking-wide shadow-sm transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0"
          >
            <span>Launch Workspace</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {/* Mobile Hamburger Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded border border-lne-border text-lne-text-secondary hover:text-lne-text"
            aria-label="Open menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-lne-border bg-lne-surface px-6 py-6 flex flex-col gap-4 text-sm font-mono uppercase tracking-wider text-lne-text-secondary">
          <button
            onClick={() => scrollTo('philosophy')}
            className="text-left py-2 hover:text-lne-accent border-b border-lne-border"
          >
            01. Philosophy
          </button>
          <button
            onClick={() => scrollTo('progression')}
            className="text-left py-2 hover:text-lne-accent border-b border-lne-border"
          >
            02. Ideas Take Shape
          </button>
          <button
            onClick={() => scrollTo('showcase')}
            className="text-left py-2 hover:text-lne-accent border-b border-lne-border"
          >
            03. Interactive Workspace
          </button>
          <button
            onClick={() => scrollTo('architecture')}
            className="text-left py-2 hover:text-lne-accent border-b border-lne-border"
          >
            04. Architecture & Systems
          </button>
          <button
            onClick={() => scrollTo('use-cases')}
            className="text-left py-2 hover:text-lne-accent border-b border-lne-border"
          >
            05. Target Applications
          </button>
          <button
            onClick={() => scrollTo('ownership')}
            className="text-left py-2 hover:text-lne-accent border-b border-lne-border"
          >
            06. Open Source & Storage
          </button>
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              onLaunchWorkspace();
            }}
            className="flex items-center justify-center gap-2 mt-2 py-3 rounded bg-lne-accent text-white font-medium text-xs normal-case tracking-normal"
          >
            <Sparkles className="w-4 h-4" />
            <span>Open ln(e) Workspace</span>
          </button>
        </div>
      )}
    </nav>
  );
};
