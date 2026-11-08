import React from 'react';
import { Terminal, GraduationCap, Microscope, BookOpen } from 'lucide-react';

export const UseCasesSection: React.FC = () => {
  const personas = [
    {
      icon: <Terminal className="w-5 h-5 text-brand-coral" />,
      tagColor: 'bg-brand-coral-soft/50 text-brand-coral border-brand-coral/30',
      role: 'Software Engineers',
      scenario: 'System Architecture & RFCs',
      quote:
        '“I draft distributed systems RFCs with live Mermaid sequence diagrams, stage the docs directly to my git branch, and export to clean HTML for the team.”',
      features: ['Native Git Staging', 'Mermaid Diagrams', 'Integrated Terminal', 'CLI Automation'],
    },
    {
      icon: <GraduationCap className="w-5 h-5 text-brand-lemon" />,
      tagColor: 'bg-brand-lemon-soft text-amber-900 dark:text-brand-lemon border-brand-lemon/40',
      role: 'Computer Science Students',
      scenario: 'Lectures, Proofs & Algorithms',
      quote:
        '“Equations in lecture finally look like real textbooks without leaving my keyboard. The knowledge graph shows how Operating Systems relates to Compilers.”',
      features: ['Instant KaTeX Math', 'Bidirectional Wikilinks', 'Hierarchical Tags', 'Code Highlighting'],
    },
    {
      icon: <Microscope className="w-5 h-5 text-brand-sage" />,
      tagColor: 'bg-brand-sage-soft text-emerald-800 dark:text-brand-sage border-brand-sage/40',
      role: 'Researchers & Academics',
      scenario: 'Literature & Hypothesis Synthesis',
      quote:
        '“Zero vendor lock-in. 10 years of research papers stored as ordinary text files that I can grep, backup, and explore with graph topology.”',
      features: ['Local-First Autonomy', 'Backlinks & Unlinked Mentions', 'FTS5 BM25 Search', 'Disposable Cache'],
    },
    {
      icon: <BookOpen className="w-5 h-5 text-brand-powder-deep" />,
      tagColor: 'bg-brand-powder-soft text-blue-900 dark:text-blue-300 border-brand-powder/50',
      role: 'Technical Writers',
      scenario: 'Documentation & Publications',
      quote:
        '“A distraction-free writing environment that lets me build document outlines, refactor note titles safely across the whole vault, and export cleanly.”',
      features: ['Document Outline', 'Safe Wikilink Refactoring', 'Note Templates', 'HTML & Markdown Export'],
    },
  ];

  return (
    <section id="use-cases" className="py-24 sm:py-32 border-b border-lne-border bg-lne-paper px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-lne-border pb-3 mb-16 gap-2 font-mono text-xs">
          <div className="flex items-center gap-3">
            <span className="text-lne-accent font-semibold tracking-wider">[SECTION § 06]</span>
            <span className="text-lne-border-strong">•</span>
            <span className="text-lne-text uppercase">Disciplines in Practice</span>
          </div>
          <span className="text-lne-text-muted text-[11px] tracking-widest uppercase">
            DESIGNED FOR CURIOUS MINDS
          </span>
        </div>

        {/* Section Title */}
        <div className="max-w-3xl mb-16">
          <h2 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-normal text-lne-text leading-[0.98] tracking-tight mb-4">
            Your workspace, <br />
            <span className="italic text-lne-accent">your way.</span>
          </h2>
          <p className="text-base sm:text-lg text-lne-text-secondary font-light leading-relaxed">
            Whether proving mathematical lemmas, mapping microservices, or building a lifelong technical archive,
            ln(e) adapts to your cognitive workflow without friction.
          </p>
        </div>

        {/* Personas Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {personas.map((p) => (
            <div
              key={p.role}
              className="p-8 rounded-2xl bg-lne-surface border border-lne-border hover:border-lne-accent transition-all duration-200 flex flex-col justify-between shadow-tactile-sm"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3.5">
                    <div className="p-3 rounded-xl bg-lne-paper border border-lne-border shadow-tactile-sm">{p.icon}</div>
                    <div>
                      <h3 className="font-serif text-2xl font-normal text-lne-text">{p.role}</h3>
                      <div className="font-mono text-xs text-lne-text-muted mt-0.5">{p.scenario}</div>
                    </div>
                  </div>
                </div>

                <p className="font-serif text-xl italic text-lne-text-secondary leading-relaxed mb-6 font-normal">
                  {p.quote}
                </p>
              </div>

              <div className="pt-4 border-t border-lne-border flex flex-wrap gap-2 font-mono text-[11px]">
                {p.features.map((f) => (
                  <span key={f} className={`px-2.5 py-1 rounded-full border ${p.tagColor} font-medium`}>
                    {f}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
