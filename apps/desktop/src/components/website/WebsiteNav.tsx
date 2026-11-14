import React, { useState } from 'react';
import { Sun, Moon, ArrowUpRight, ArrowRight, Menu, X } from 'lucide-react';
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
    <header className="sticky top-0 z-50 w-full bg-[#F7F5F0]/90 dark:bg-[#171717]/90 backdrop-blur-md border-b border-[#171717]/10 dark:border-white/10 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 sm:h-20 flex items-center justify-between">
        {/* Brand Wordmark & Tag */}
        <div className="flex items-center gap-4">
          <Wordmark size="xl" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#F5ECCC] dark:bg-[#252522] text-[#171717] dark:text-[#F5ECCC] border border-[#171717]/10 dark:border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FFCA08] animate-pulse" />
            Local-first
          </span>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#171717]/70 dark:text-[#F7F5F0]/70">
          <button
            onClick={() => scrollTo('philosophy')}
            className="hover:text-[#171717] dark:hover:text-white transition-colors"
          >
            Philosophy
          </button>
          <button
            onClick={() => scrollTo('features')}
            className="hover:text-[#171717] dark:hover:text-white transition-colors"
          >
            Features
          </button>
          <button
            onClick={() => scrollTo('workflow')}
            className="hover:text-[#171717] dark:hover:text-white transition-colors"
          >
            Workflow
          </button>
          <button
            onClick={() => scrollTo('architecture')}
            className="hover:text-[#171717] dark:hover:text-white transition-colors"
          >
            Architecture
          </button>
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#171717] dark:hover:text-white transition-colors"
          >
            <span>GitHub</span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
          </a>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {/* Theme Toggle Button */}
          <button
            onClick={onToggleTheme}
            className="w-9 h-9 rounded-full flex items-center justify-center bg-[#F5ECCC] dark:bg-[#252522] text-[#171717] dark:text-[#F5ECCC] border border-[#171717]/10 dark:border-white/10 hover:scale-105 active:scale-95 transition-all"
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-[#FFCA08]" /> : <Moon className="w-4 h-4 text-[#171717]" />}
          </button>

          {/* Tactile Primary CTA: Launch Workspace */}
          <button
            onClick={onLaunchWorkspace}
            className="group inline-flex items-center gap-2.5 px-4 py-2 sm:px-5 sm:py-2.5 rounded-full bg-[#171717] dark:bg-[#FFCA08] text-[#F7F5F0] dark:text-[#171717] text-xs sm:text-sm font-semibold hover:shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <span>Open App</span>
            <span className="w-5 h-5 rounded-full bg-[#FFCA08] dark:bg-[#171717] text-[#171717] dark:text-[#FFCA08] flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
              <ArrowRight className="w-3 h-3 stroke-[2.5]" />
            </span>
          </button>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden w-9 h-9 rounded-full flex items-center justify-center bg-[#F5ECCC] dark:bg-[#252522] text-[#171717] dark:text-white border border-[#171717]/10"
            aria-label="Toggle mobile menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#171717]/10 dark:border-white/10 bg-[#F7F5F0] dark:bg-[#171717] px-6 py-6 flex flex-col gap-4 text-sm font-medium">
          <button
            onClick={() => scrollTo('philosophy')}
            className="text-left py-2 hover:text-[#FF5B18] border-b border-[#171717]/10 dark:border-white/10"
          >
            Philosophy
          </button>
          <button
            onClick={() => scrollTo('features')}
            className="text-left py-2 hover:text-[#FF5B18] border-b border-[#171717]/10 dark:border-white/10"
          >
            Features
          </button>
          <button
            onClick={() => scrollTo('workflow')}
            className="text-left py-2 hover:text-[#FF5B18] border-b border-[#171717]/10 dark:border-white/10"
          >
            Workflow
          </button>
          <button
            onClick={() => scrollTo('architecture')}
            className="text-left py-2 hover:text-[#FF5B18] border-b border-[#171717]/10 dark:border-white/10"
          >
            Architecture
          </button>
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              onLaunchWorkspace();
            }}
            className="mt-2 w-full py-3 rounded-full bg-[#171717] dark:bg-[#FFCA08] text-[#F7F5F0] dark:text-[#171717] font-semibold text-center flex items-center justify-center gap-2"
          >
            <span>Open ln(e) Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </header>
  );
};
