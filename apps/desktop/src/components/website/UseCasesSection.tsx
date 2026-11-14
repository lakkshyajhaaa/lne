import React from 'react';
import { Terminal, GraduationCap, Microscope, BookOpen, Check } from 'lucide-react';

export const UseCasesSection: React.FC = () => {
  const personas = [
    {
      icon: Terminal,
      pillColor: 'bg-[#FFCA08] text-[#171717]',
      role: 'Software Engineers',
      scenario: 'System Architecture & RFCs',
      quote:
        '“I draft distributed systems RFCs with live Mermaid sequence diagrams, stage the docs directly to my git branch, and review diffs inside the editor.”',
      features: ['Native Git Staging', 'Mermaid Diagrams', 'Integrated Terminal', 'CLI Automation'],
    },
    {
      icon: GraduationCap,
      pillColor: 'bg-[#F47B58] text-white',
      role: 'Computer Science Students',
      scenario: 'Lectures, Proofs & Algorithms',
      quote:
        '“Lecture equations look like real textbooks without taking my hands off the keyboard. The knowledge graph shows how Operating Systems relates to Compilers.”',
      features: ['Instant KaTeX Math', 'Bidirectional Wikilinks', 'Hierarchical Tags', 'Code Highlighting'],
    },
    {
      icon: Microscope,
      pillColor: 'bg-[#B6DD91] text-[#2E5516]',
      role: 'Researchers & Academics',
      scenario: 'Literature & Hypothesis Synthesis',
      quote:
        '“Ten years of research papers stored as pure Markdown files on my hard drive that I can grep, back up with Git, and explore with graph topology.”',
      features: ['Local-First Autonomy', 'Backlinks & Mentions', 'FTS5 BM25 Search', 'Disposable Cache'],
    },
    {
      icon: BookOpen,
      pillColor: 'bg-[#B8DDE0] text-[#194C52]',
      role: 'Technical Writers',
      scenario: 'Documentation & Publications',
      quote:
        '“A distraction-free writing environment that lets me build document outlines, refactor note titles safely across the whole vault, and export cleanly.”',
      features: ['Document Outline', 'Safe Wikilink Refactoring', 'Note Templates', 'HTML & Markdown Export'],
    },
  ];

  return (
    <section id="use-cases" className="py-20 sm:py-28 border-b border-[#171717]/10 dark:border-white/10 bg-[#FFFFFF] dark:bg-[#1A1A18] px-6 lg:px-10 transition-colors duration-200">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5ECCC] dark:bg-[#252522] border border-[#171717]/10 dark:border-white/10 text-xs font-semibold text-[#171717] dark:text-[#F5ECCC] mb-4">
              <span className="w-2 h-2 rounded-full bg-[#FF5B18]" />
              <span>Who it is for</span>
            </div>
            <h2 className="font-sans text-3xl sm:text-5xl font-extrabold text-[#171717] dark:text-[#F7F5F0] tracking-tight leading-tight">
              Crafted for technical minds.
            </h2>
          </div>

          <p className="max-w-md text-base text-[#171717]/70 dark:text-[#F7F5F0]/70 font-medium">
            Whether you are designing a distributed network, completing a research thesis, or writing developer docs, ln(e) stays out of your way.
          </p>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {personas.map((p) => {
            const Icon = p.icon;
            return (
              <div
                key={p.role}
                className="group p-7 sm:p-8 rounded-3xl bg-[#F7F5F0] dark:bg-[#20201D] border-2 border-[#171717]/10 dark:border-white/10 hover:border-[#171717] dark:hover:border-white/30 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold font-sans ${p.pillColor}`}>
                      {p.role}
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#2A2A26] border border-[#171717]/10 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-[#171717] dark:text-[#F7F5F0]" />
                    </div>
                  </div>

                  <div className="text-xs font-mono font-semibold text-[#171717]/60 dark:text-white/60 mb-2">
                    {p.scenario}
                  </div>

                  <p className="text-sm sm:text-base text-[#171717] dark:text-[#F7F5F0] leading-relaxed mb-6 font-medium">
                    {p.quote}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#171717]/10 dark:border-white/10 flex flex-wrap items-center gap-2">
                  {p.features.map((f) => (
                    <span
                      key={f}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#2A2A26] border border-[#171717]/10 text-xs font-sans text-[#171717]/80 dark:text-white/80"
                    >
                      <Check className="w-3 h-3 text-[#F47B58]" />
                      <span>{f}</span>
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
