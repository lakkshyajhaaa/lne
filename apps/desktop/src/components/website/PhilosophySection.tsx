import React from 'react';
import { Brain, Compass, Terminal, ShieldCheck } from 'lucide-react';

export const PhilosophySection: React.FC = () => {
  const principles = [
    {
      num: '01',
      title: 'Fragments Before Structure',
      description:
        'Thoughts begin as loose notes, code snippets, and half-formed equations. ln(e) lets you capture freely without forcing you into folders or database schemas before you are ready.',
      accent: 'bg-[#FFCA08]',
      badgeColor: 'text-[#171717] bg-[#FFCA08]',
      icon: Brain,
    },
    {
      num: '02',
      title: 'Math, Diagrams, and Code as Equals',
      description:
        'Technical thinking requires more than plain text. Render live KaTeX mathematical expressions, visual Mermaid diagrams, and syntax-highlighted code seamlessly side-by-side.',
      accent: 'bg-[#F47B58]',
      badgeColor: 'text-white bg-[#F47B58]',
      icon: Terminal,
    },
    {
      num: '03',
      title: 'Emergent Knowledge Networks',
      description:
        'Connect ideas naturally with [[wikilinks]]. Bi-directional backlinks, hierarchical #tags, and interactive force-directed graph views emerge automatically as your notes grow.',
      accent: 'bg-[#B6DD91]',
      badgeColor: 'text-[#2E5516] bg-[#B6DD91]',
      icon: Compass,
    },
    {
      num: '04',
      title: 'Zero Lock-in, 100% Local-First',
      description:
        'Your notes remain standard Markdown files on your own filesystem. Built-in Git version control, embedded SQLite indexing, zero telemetry, and complete offline freedom.',
      accent: 'bg-[#B8DDE0]',
      badgeColor: 'text-[#194C52] bg-[#B8DDE0]',
      icon: ShieldCheck,
    },
  ];

  return (
    <section id="philosophy" className="w-full bg-[#FFFFFF] dark:bg-[#1A1A18] px-6 lg:px-10 py-20 sm:py-28 border-b border-[#171717]/10 dark:border-white/10 transition-colors duration-200">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5ECCC] dark:bg-[#252522] border border-[#171717]/10 dark:border-white/10 text-xs font-semibold text-[#171717] dark:text-[#F5ECCC] mb-4">
              <span className="w-2 h-2 rounded-full bg-[#FF5B18]" />
              <span>Core Philosophy</span>
            </div>
            <h2 className="font-sans text-3xl sm:text-5xl font-extrabold text-[#171717] dark:text-[#F7F5F0] tracking-tight leading-tight">
              Software should adapt to your mind, <br className="hidden sm:inline" />
              not the other way around.
            </h2>
          </div>

          <p className="max-w-md text-base sm:text-lg text-[#171717]/70 dark:text-[#F7F5F0]/70 font-medium">
            Designed for engineers, researchers, and technical writers who value clarity, speed, and tactile focus over rigid SaaS taxonomies.
          </p>
        </div>

        {/* 4 Tactile Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {principles.map((p) => {
            const Icon = p.icon;
            return (
              <div
                key={p.num}
                className="group relative p-6 sm:p-7 rounded-3xl bg-[#F7F5F0] dark:bg-[#20201D] border-2 border-[#171717]/10 dark:border-white/10 hover:border-[#171717] dark:hover:border-white/40 hover:-translate-y-1 hover:shadow-lg transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center font-mono font-bold text-xs ${p.badgeColor}`}>
                      {p.num}
                    </span>
                    <div className="w-10 h-10 rounded-2xl bg-[#FFFFFF] dark:bg-[#2A2A26] border border-[#171717]/10 dark:border-white/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Icon className="w-5 h-5 text-[#171717] dark:text-[#F7F5F0]" />
                    </div>
                  </div>

                  <h3 className="font-sans text-xl font-bold text-[#171717] dark:text-[#F7F5F0] mb-3">
                    {p.title}
                  </h3>
                  <p className="text-sm text-[#171717]/70 dark:text-[#F7F5F0]/70 leading-relaxed">
                    {p.description}
                  </p>
                </div>

                <div className="mt-8 pt-4 border-t border-[#171717]/10 dark:border-white/10 flex items-center justify-between text-xs font-mono text-[#171717]/50 dark:text-[#F7F5F0]/50">
                  <span>First Principles</span>
                  <span className="w-2 h-2 rounded-full bg-[#171717]/20 dark:bg-white/20 group-hover:bg-[#FF5B18] transition-colors" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
