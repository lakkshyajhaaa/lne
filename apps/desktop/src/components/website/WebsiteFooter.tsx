import React from 'react';
import { Wordmark } from '../brand/Wordmark.js';

export const WebsiteFooter: React.FC = () => {
  return (
    <footer className="bg-[#F7F5F0] dark:bg-[#171717] border-t border-[#171717]/10 dark:border-white/10 py-16 px-6 lg:px-10 text-xs text-[#171717]/70 dark:text-[#F7F5F0]/70 transition-colors duration-200">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Brand Column */}
        <div className="md:col-span-5 flex flex-col justify-between">
          <div>
            <div className="inline-block mb-3">
              <Wordmark size="xl" />
            </div>
            <p className="font-sans text-xs text-[#171717]/70 dark:text-[#F7F5F0]/70 max-w-sm leading-relaxed mb-4">
              An open-source, local-first technical knowledge and creative workspace designed for developers, researchers, and curious minds.
            </p>
            <div className="text-[11px] font-mono text-[#171717]/50 dark:text-white/50">
              Identity: <span className="text-[#FF5B18] font-bold">ln(e)</span>
            </div>
          </div>
          <div className="mt-8 pt-4 border-t border-[#171717]/10 dark:border-white/10 text-[11px] font-mono">
            © {new Date().getFullYear()} ln(e) Contributors. Released under the MIT License.
          </div>
        </div>

        {/* Links Column 1: Subsystems */}
        <div className="md:col-span-2 space-y-2">
          <div className="text-[#171717] dark:text-[#F7F5F0] font-bold uppercase tracking-wider text-[11px] mb-3">
            Subsystems
          </div>
          <div className="hover:text-[#FF5B18] cursor-pointer transition-colors">Markdown Parser</div>
          <div className="hover:text-[#FF5B18] cursor-pointer transition-colors">LaTeX & KaTeX</div>
          <div className="hover:text-[#FF5B18] cursor-pointer transition-colors">Mermaid Engine</div>
          <div className="hover:text-[#FF5B18] cursor-pointer transition-colors">Knowledge Graph</div>
          <div className="hover:text-[#FF5B18] cursor-pointer transition-colors">SQLite BM25 Search</div>
          <div className="hover:text-[#FF5B18] cursor-pointer transition-colors">Git VCS Integration</div>
        </div>

        {/* Links Column 2: Typography & Direction */}
        <div className="md:col-span-2 space-y-2 font-mono">
          <div className="text-[#171717] dark:text-[#F7F5F0] font-bold uppercase tracking-wider text-[11px] mb-3">
            Design
          </div>
          <div>Type: Manrope</div>
          <div>Code: JetBrains Mono</div>
          <div className="pt-2 text-[#171717] dark:text-[#F7F5F0] font-bold uppercase tracking-wider text-[11px] mb-2">
            Direction
          </div>
          <div className="text-[#FF5B18] font-semibold">Playful Precision</div>
        </div>

        {/* Links Column 3: Shortcuts */}
        <div className="md:col-span-3 space-y-2 font-mono">
          <div className="text-[#171717] dark:text-[#F7F5F0] font-bold uppercase tracking-wider text-[11px] mb-3">
            Keybindings
          </div>
          <div className="flex justify-between items-center">
            <span>Quick Save:</span>
            <kbd className="px-2 py-0.5 rounded-md bg-white dark:bg-[#20201D] border border-[#171717]/10 text-[10px]">
              Ctrl+S
            </kbd>
          </div>
          <div className="flex justify-between items-center">
            <span>Terminal Toggle:</span>
            <kbd className="px-2 py-0.5 rounded-md bg-white dark:bg-[#20201D] border border-[#171717]/10 text-[10px]">
              Ctrl+`
            </kbd>
          </div>
          <div className="flex justify-between items-center">
            <span>Git Staging:</span>
            <kbd className="px-2 py-0.5 rounded-md bg-white dark:bg-[#20201D] border border-[#171717]/10 text-[10px]">
              Ctrl+Shift+G
            </kbd>
          </div>
          <div className="flex justify-between items-center">
            <span>Quick Open:</span>
            <kbd className="px-2 py-0.5 rounded-md bg-white dark:bg-[#20201D] border border-[#171717]/10 text-[10px]">
              Ctrl+P
            </kbd>
          </div>
        </div>
      </div>
    </footer>
  );
};
