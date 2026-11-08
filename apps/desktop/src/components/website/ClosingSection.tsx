import React from 'react';
import { ArrowRight, Github } from 'lucide-react';
import { Wordmark } from '../brand/Wordmark.js';

interface ClosingSectionProps {
  onLaunchWorkspace: () => void;
}

export const ClosingSection: React.FC<ClosingSectionProps> = ({ onLaunchWorkspace }) => {
  return (
    <section className="py-28 sm:py-36 border-b border-lne-border bg-lne-paper px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
      <div className="max-w-4xl mx-auto flex flex-col items-center">
        {/* Typographic Wordmark in warm butter pill */}
        <div className="p-3 rounded-2xl bg-brand-butter dark:bg-lne-elevated mb-8 shadow-tactile-sm">
          <Wordmark size="2xl" showAnnotation />
        </div>

        {/* Closing Climax Statement in Instrument Serif */}
        <h2 className="font-serif text-5xl sm:text-7xl md:text-8xl font-normal text-lne-text leading-[0.98] tracking-tight mb-8">
          Make room <br />
          <span className="italic text-brand-coral">for thought.</span>
        </h2>

        {/* Narrative */}
        <p className="max-w-xl text-base sm:text-xl text-lne-text-secondary font-light leading-relaxed mb-10">
          Start writing, sketching, deriving, and connecting in a workspace that respects your intelligence and your sovereignty.
        </p>

        {/* Primary and Secondary CTA Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4 w-full max-w-md mb-12">
          <button
            onClick={onLaunchWorkspace}
            className="flex-1 min-w-[200px] flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl bg-lne-accent hover:bg-lne-accent-hover text-white text-sm font-medium tracking-wide shadow-tactile-lg transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0"
          >
            <span>Launch Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 px-5 py-4 rounded-xl bg-lne-surface hover:bg-lne-elevated border border-lne-border text-sm font-mono text-lne-text transition-all shadow-tactile-sm"
          >
            <Github className="w-4 h-4 text-brand-coral" />
            <span>GitHub</span>
          </a>
        </div>

        {/* Footer Guarantee */}
        <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-mono text-lne-text-muted">
          <span>• Free & Open Source (MIT)</span>
          <span>• 100% Local-First</span>
          <span>• Zero Vendor Lock-In</span>
          <span>• Markdown Sovereign</span>
        </div>
      </div>
    </section>
  );
};
