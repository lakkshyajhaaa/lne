import React from 'react';
import { Wordmark } from '../brand/Wordmark.js';

export const WebsiteFooter: React.FC = () => {
  return (
    <footer className="bg-lne-surface border-t border-lne-border py-16 px-4 sm:px-6 lg:px-8 text-xs font-mono text-lne-text-muted">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Brand Column */}
        <div className="md:col-span-5 flex flex-col justify-between">
          <div>
            <Wordmark size="xl" showAnnotation className="mb-3" />
            <p className="font-sans text-xs text-lne-text-secondary max-w-sm leading-relaxed mb-4">
              An open-source, local-first technical knowledge and creative workspace designed for developers, researchers, and curious minds.
            </p>
            <div className="text-[11px] text-lne-text-muted">
              Inspired by the mathematical identity: <span className="text-lne-accent">ln(e) = 1</span>
            </div>
          </div>
          <div className="mt-8 pt-4 border-t border-lne-border/60 text-[11px]">
            © {new Date().getFullYear()} ln(e) Contributors. Released under the MIT License.
          </div>
        </div>

        {/* Links Column 1: Subsystems */}
        <div className="md:col-span-2 space-y-2">
          <div className="text-lne-text font-semibold uppercase tracking-wider text-[11px] mb-3">Subsystems</div>
          <div className="hover:text-lne-accent cursor-pointer transition-colors">Markdown Parser</div>
          <div className="hover:text-lne-accent cursor-pointer transition-colors">LaTeX & KaTeX</div>
          <div className="hover:text-lne-accent cursor-pointer transition-colors">Mermaid Engine</div>
          <div className="hover:text-lne-accent cursor-pointer transition-colors">Knowledge Graph</div>
          <div className="hover:text-lne-accent cursor-pointer transition-colors">SQLite BM25 Search</div>
          <div className="hover:text-lne-accent cursor-pointer transition-colors">Git VCS Integration</div>
        </div>

        {/* Links Column 2: Typography & Art Direction */}
        <div className="md:col-span-2 space-y-2">
          <div className="text-lne-text font-semibold uppercase tracking-wider text-[11px] mb-3">Typography</div>
          <div>Display: Instrument Serif</div>
          <div>Interface: Inter</div>
          <div>Technical: JetBrains Mono</div>
          <div className="pt-2 text-lne-text font-semibold uppercase tracking-wider text-[11px] mb-2">Direction</div>
          <div>The Intellectual Creative Studio</div>
        </div>

        {/* Links Column 3: Shortcuts */}
        <div className="md:col-span-3 space-y-2">
          <div className="text-lne-text font-semibold uppercase tracking-wider text-[11px] mb-3">Keybindings</div>
          <div className="flex justify-between">
            <span>Quick Save:</span>
            <kbd className="px-1.5 py-0.5 rounded bg-lne-paper border border-lne-border">Ctrl+S</kbd>
          </div>
          <div className="flex justify-between">
            <span>Terminal Toggle:</span>
            <kbd className="px-1.5 py-0.5 rounded bg-lne-paper border border-lne-border">Ctrl+`</kbd>
          </div>
          <div className="flex justify-between">
            <span>Git Staging:</span>
            <kbd className="px-1.5 py-0.5 rounded bg-lne-paper border border-lne-border">Ctrl+Shift+G</kbd>
          </div>
          <div className="flex justify-between">
            <span>Knowledge Graph:</span>
            <kbd className="px-1.5 py-0.5 rounded bg-lne-paper border border-lne-border">Ctrl+G</kbd>
          </div>
        </div>
      </div>
    </footer>
  );
};
