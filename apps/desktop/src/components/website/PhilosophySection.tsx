import React from 'react';

export const PhilosophySection: React.FC = () => {
  return (
    <section id="philosophy" className="py-24 sm:py-32 border-b border-lne-border bg-lne-paper px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Section Header & Coordinate Annotation */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-lne-border pb-4 mb-16 gap-2">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-lne-accent font-semibold tracking-widest uppercase">01 / PHILOSOPHY</span>
            <span className="text-lne-border-strong">•</span>
            <span className="font-mono text-xs text-lne-text-muted">THE GENESIS OF THOUGHT</span>
          </div>
          <span className="font-mono text-[11px] text-lne-text-muted">
            UNFORCED STRUCTURE • LOCAL-FIRST AUTONOMY
          </span>
        </div>

        {/* Asymmetrical Editorial Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          {/* Left Column: Big Editorial Statement */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-lne-text leading-[1.08] tracking-tight mb-8">
                Ideas rarely arrive <br />
                <span className="italic text-lne-accent">in an organised form.</span>
              </h2>

              <p className="font-serif text-xl sm:text-2xl text-lne-text-secondary italic leading-relaxed mb-6">
                “Capture without friction. Explore without boundaries. Connect when it makes sense.”
              </p>
            </div>

            {/* Marginal Annotation Card */}
            <div className="mt-8 p-5 rounded-lg border border-lne-border bg-lne-surface/60 font-mono text-xs text-lne-text-secondary leading-relaxed">
              <div className="text-[10px] uppercase tracking-wider text-lne-accent font-semibold mb-2">
                [OBSERVATION 01]
              </div>
              Traditional software forces you to classify a folder, define a hierarchy, or select a template before you have even written a single sentence. ln(e) respects the natural, messy gestation of human thought.
            </div>
          </div>

          {/* Right Column: Three Thoughtfully Designed Pillars */}
          <div className="lg:col-span-7 flex flex-col gap-10">
            {/* Pillar 1 */}
            <div className="border-t border-lne-border pt-6 group">
              <div className="flex items-baseline justify-between mb-2">
                <span className="font-mono text-xs text-lne-accent font-semibold">01.01</span>
                <span className="font-mono text-[11px] text-lne-text-muted uppercase">Natural Gestation</span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl text-lne-text font-normal mb-3 group-hover:text-lne-accent transition-colors">
                Fragments Before Frameworks
              </h3>
              <p className="font-sans text-sm sm:text-base text-lne-text-secondary leading-relaxed">
                A fleeting observation, a mathematical conjecture, an incomplete algorithm, an architectural diagram.
                Some thoughts are immediately useful. Others remain untouched for months. ln(e) allows fragments to exist
                freely in plain Markdown without demanding immediate categorization.
              </p>
            </div>

            {/* Pillar 2 */}
            <div className="border-t border-lne-border pt-6 group">
              <div className="flex items-baseline justify-between mb-2">
                <span className="font-mono text-xs text-lne-accent font-semibold">01.02</span>
                <span className="font-mono text-[11px] text-lne-text-muted uppercase">Technical Fidelity</span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl text-lne-text font-normal mb-3 group-hover:text-lne-accent transition-colors">
                Native Technical Expression
              </h3>
              <p className="font-sans text-sm sm:text-base text-lne-text-secondary leading-relaxed">
                Rigorous thinking requires exact notation. Equations rendered through native KaTeX LaTeX engines.
                Complex architectures drawn with live Mermaid text diagrams. Code blocks with grammar-aware syntax
                highlighting. No screenshot workarounds. Editable, searchable, and version-controlled.
              </p>
            </div>

            {/* Pillar 3 */}
            <div className="border-t border-lne-border pt-6 group">
              <div className="flex items-baseline justify-between mb-2">
                <span className="font-mono text-xs text-lne-accent font-semibold">01.03</span>
                <span className="font-mono text-[11px] text-lne-text-muted uppercase">Sovereignty</span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl text-lne-text font-normal mb-3 group-hover:text-lne-accent transition-colors">
                Absolute Personal Ownership
              </h3>
              <p className="font-sans text-sm sm:text-base text-lne-text-secondary leading-relaxed">
                Your knowledge belongs to you. Every note is an ordinary, open Markdown file on your local filesystem.
                No proprietary binary database schemas, no cloud dependencies, no vendor lock-in. Powered by Git
                branching and instant full-text search indexing that can be rebuilt in seconds.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
