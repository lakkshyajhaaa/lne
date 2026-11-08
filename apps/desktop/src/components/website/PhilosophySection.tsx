import React from 'react';

export const PhilosophySection: React.FC = () => {
  return (
    <section id="manifesto" className="w-full border-b border-lne-border bg-lne-paper px-6 lg:px-12 py-24 transition-colors duration-200">
      <div className="max-w-7xl mx-auto">
        {/* Section Monograph Header */}
        <div className="flex items-baseline justify-between border-b border-lne-border pb-3 mb-16 text-[10px] font-mono text-lne-text-muted uppercase tracking-widest">
          <div className="flex items-center gap-3">
            <span className="text-lne-accent font-semibold">[PLATE 02.0]</span>
            <span>CRITICAL ESSAY</span>
            <span>•</span>
            <span>THE GESTATION OF THOUGHT</span>
          </div>
          <span className="hidden sm:inline">FIRST PRINCIPLES • AN INSTRUMENT FOR THINKING</span>
        </div>

        {/* Editorial Essay Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          {/* Left Column: Big Statement & Marginalia (5 Cols) */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-lne-text tracking-tight leading-[1.05] mb-8">
                Software should never <br />
                <span className="italic font-normal text-lne-accent">demand structure</span> <br />
                before you have thought.
              </h2>

              <p className="font-serif italic text-xl text-lne-text-secondary leading-relaxed mb-8">
                “Most ideas begin as fragments. A mathematical expression, an unanswered question, an unfinished code block.
                Traditional productivity software treats this ambiguity as a defect to be categorized away.”
              </p>
            </div>

            {/* Marginal Annotation Plate */}
            <div className="border border-lne-border p-5 bg-lne-surface text-xs font-mono text-lne-text-secondary leading-relaxed space-y-2">
              <div className="text-[10px] uppercase tracking-wider text-lne-accent font-semibold">
                [MARGIN NOTE 02.1 / ON COGNITIVE FRICTION]
              </div>
              <p>
                When an application forces a user to choose a folder path, tag taxonomy, or database template before
                a sentence has been written, it introduces micro-friction that interrupts the fragile flow of intellectual creation.
              </p>
            </div>
          </div>

          {/* Right Column: Three Structural Principles (7 Cols) */}
          <div className="lg:col-span-7 flex flex-col divide-y divide-lne-border">
            {/* Principle 01 */}
            <div className="py-8 first:pt-0 group">
              <div className="flex items-baseline justify-between mb-2">
                <span className="font-mono text-xs text-lne-accent font-semibold">§ 02.1</span>
                <span className="font-mono text-[10px] text-lne-text-muted uppercase tracking-wider">Cognitive Purity</span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl text-lne-text font-normal mb-3 group-hover:text-lne-accent transition-colors">
                Fragments Before Frameworks
              </h3>
              <p className="font-sans text-xs sm:text-sm text-lne-text-secondary leading-relaxed font-light">
                Capture thoughts in unconstrained raw buffers. Notes can remain untitled, unorganized, and isolated for days
                or months. The structure is available when you need it; it is never imposed when you do not.
              </p>
            </div>

            {/* Principle 02 */}
            <div className="py-8 group">
              <div className="flex items-baseline justify-between mb-2">
                <span className="font-mono text-xs text-lne-accent font-semibold">§ 02.2</span>
                <span className="font-mono text-[10px] text-lne-text-muted uppercase tracking-wider">Technical Depth</span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl text-lne-text font-normal mb-3 group-hover:text-lne-accent transition-colors">
                Native Mathematical & Visual Rigor
              </h3>
              <p className="font-sans text-xs sm:text-sm text-lne-text-secondary leading-relaxed font-light">
                Intellectual work requires exact symbolic expression. Rather than pasting lossy screenshot images,
                equations render natively with KaTeX LaTeX notation, and system architectures compile from editable
                Mermaid text definitions directly in the document.
              </p>
            </div>

            {/* Principle 03 */}
            <div className="py-8 last:pb-0 group">
              <div className="flex items-baseline justify-between mb-2">
                <span className="font-mono text-xs text-lne-accent font-semibold">§ 02.3</span>
                <span className="font-mono text-[10px] text-lne-text-muted uppercase tracking-wider">Data Sovereignty</span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl text-lne-text font-normal mb-3 group-hover:text-lne-accent transition-colors">
                The Filesystem as Single Source of Truth
              </h3>
              <p className="font-sans text-xs sm:text-sm text-lne-text-secondary leading-relaxed font-light">
                Your knowledge belongs to you. Every note is an ordinary UTF-8 file on your physical hard drive.
                No opaque cloud blobs, no proprietary SQLite locks, no mandatory accounts. SQLite FTS5 indices
                and knowledge graphs are disposable caches that can be rebuilt in seconds.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
