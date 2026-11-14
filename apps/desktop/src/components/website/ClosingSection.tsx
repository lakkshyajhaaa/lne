import React from 'react';
import { ArrowRight, Github } from 'lucide-react';
import { Wordmark } from '../brand/Wordmark.js';

interface ClosingSectionProps {
  onLaunchWorkspace: () => void;
}

export const ClosingSection: React.FC<ClosingSectionProps> = ({ onLaunchWorkspace }) => {
  return (
    <section className="py-24 sm:py-32 border-b border-[#171717]/10 dark:border-white/10 bg-[#FFFFFF] dark:bg-[#1A1A18] px-6 lg:px-10 text-center relative overflow-hidden transition-colors duration-200">
      {/* Subtle geometric dot accent */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-dot-grid-subtle opacity-20 pointer-events-none rounded-full" />

      <div className="max-w-3xl mx-auto flex flex-col items-center relative z-10">
        <div className="p-3.5 px-6 rounded-full bg-[#F5ECCC] dark:bg-[#252522] border border-[#171717]/10 dark:border-white/10 mb-8 inline-flex items-center gap-2">
          <Wordmark size="xl" />
        </div>

        <h2 className="font-sans text-4xl sm:text-6xl md:text-7xl font-extrabold text-[#171717] dark:text-[#F7F5F0] tracking-tight leading-[1.05] mb-6">
          Make room <br />
          <span className="relative inline-block">
            <span>for great ideas.</span>
            <span className="absolute left-0 bottom-1 w-full h-3 bg-[#FFCA08] -z-0 rounded-sm" />
          </span>
        </h2>

        <p className="max-w-xl text-base sm:text-lg text-[#171717]/70 dark:text-[#F7F5F0]/70 font-medium mb-10">
          Capture without friction. Explore with KaTeX and Mermaid. Connect your knowledge network with zero telemetry.
        </p>

        {/* Action CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-md mb-12">
          <button
            onClick={onLaunchWorkspace}
            className="group w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-full bg-[#171717] dark:bg-[#FFCA08] text-[#F7F5F0] dark:text-[#171717] font-bold text-base hover:scale-105 active:scale-95 transition-all shadow-lg"
          >
            <span>Launch ln(e) Workspace</span>
            <span className="w-6 h-6 rounded-full bg-[#FFCA08] dark:bg-[#171717] text-[#171717] dark:text-[#FFCA08] flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
              <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </span>
          </button>

          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-[#F7F5F0] dark:bg-[#20201D] border border-[#171717]/15 dark:border-white/15 text-[#171717] dark:text-[#F7F5F0] font-semibold text-sm hover:border-[#171717] transition-all"
          >
            <Github className="w-4 h-4" />
            <span>View Source</span>
          </a>
        </div>

        {/* Guarantees */}
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs font-mono text-[#171717]/60 dark:text-white/60">
          <span>• 100% Free & Open Source</span>
          <span>• Local Filesystem</span>
          <span>• Zero Telemetry</span>
          <span>• Standard Markdown</span>
        </div>
      </div>
    </section>
  );
};
