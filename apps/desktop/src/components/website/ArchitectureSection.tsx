import React from 'react';
import { Database, ShieldCheck, GitBranch, Cpu, Terminal, FileCode2 } from 'lucide-react';

export const ArchitectureSection: React.FC = () => {
  const architecturalComponents = [
    {
      id: 'SYS-01',
      standard: 'RFC 7763 / COMMONMARK',
      title: 'Filesystem Single Source of Truth',
      icon: <FileCode2 className="w-4 h-4 text-lne-accent" />,
      description:
        'Documents are ordinary .md files on your local drive. Open, edit, and grep them in ln(e), vim, VS Code, or Obsidian without conversion schemas or vendor lock-in.',
      guarantee: 'ZERO PROPRIETARY ENCODING',
    },
    {
      id: 'SYS-02',
      standard: 'OKAPI BM25 / FTS5 ENGINE',
      title: 'Full-Text Search Engine',
      icon: <Database className="w-4 h-4 text-lne-accent" />,
      description:
        'SQLite-backed BM25 scoring with term-frequency inverse document weighting, prefix matching (concurr*), exact phrase quoting, and instant cache rebuildability.',
      guarantee: 'DISPOSABLE INDEX CACHE',
    },
    {
      id: 'SYS-03',
      standard: 'REMARK AST + CODEMIRROR 6',
      title: 'Unified Lexical AST Pipeline',
      icon: <Cpu className="w-4 h-4 text-lne-accent" />,
      description:
        'Incremental parser protecting code fences from formula collision, extracting YAML metadata, resolving wikilink graphs, and building real-time document outlines.',
      guarantee: 'O(N) STREAMING TOKENIZER',
    },
    {
      id: 'SYS-04',
      standard: 'UNIFIED DIFF / GIT PLUMBING',
      title: 'Native Git Staging & Diffing',
      icon: <GitBranch className="w-4 h-4 text-lne-accent" />,
      description:
        'Inspect split line-by-line diffs, stage files individually, manage branches, and commit directly to GitHub, GitLab, or local bare remotes.',
      guarantee: 'STANDARD GIT REPOSITORIES',
    },
    {
      id: 'SYS-05',
      standard: 'CAPABILITY-BASED ISOLATION',
      title: 'Sandboxed Plugin Architecture',
      icon: <ShieldCheck className="w-4 h-4 text-lne-accent" />,
      description:
        'Community extensions declare strict permission boundaries (fs:read, fs:write, ui:statusbar, custom-renderer) enforced at runtime boundaries.',
      guarantee: 'STRICT PERMISSION POLICIES',
    },
    {
      id: 'SYS-06',
      standard: 'POSIX PTY & WIN32 CONPTY',
      title: 'Integrated Shell & CLI Automation',
      icon: <Terminal className="w-4 h-4 text-lne-accent" />,
      description:
        'Interactive shell sessions with directory awareness alongside the standalone lne CLI (lne init, lne new, lne search, lne export) for headless scripting.',
      guarantee: 'HEADLESS CLI AUTOMATION',
    },
  ];

  return (
    <section id="architecture" className="py-24 sm:py-32 border-b border-lne-border bg-lne-paper px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Monograph Folio Header */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-lne-border pb-3 mb-16 gap-2 font-mono text-xs">
          <div className="flex items-center gap-3">
            <span className="text-lne-accent font-semibold tracking-wider">[SECTION § 05]</span>
            <span className="text-lne-border-strong">•</span>
            <span className="text-lne-text uppercase">Subsystems & Architecture</span>
          </div>
          <div className="text-lne-text-muted text-[11px] tracking-widest uppercase">
            STRICT BOUNDARIES • DISPOSABLE INDICES
          </div>
        </div>

        {/* Section Headline */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-16 items-baseline">
          <div className="lg:col-span-8">
            <h2 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-normal text-lne-text leading-[0.98] tracking-tight">
              Powerful underneath. <br />
              <span className="italic text-lne-accent">Engineered for endurance.</span>
            </h2>
          </div>
          <div className="lg:col-span-4">
            <p className="text-sm sm:text-base text-lne-text-secondary font-light leading-relaxed">
              Designed around modular subsystems with unambiguous boundaries. Every search index, graph edge, and cache
              is disposable; your local Markdown files remain sovereign forever.
            </p>
          </div>
        </div>

        {/* Direction A: Swiss Blueprint Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-lne-border bg-lne-surface">
          {architecturalComponents.map((item) => (
            <div
              key={item.id}
              className="p-8 border-b border-r border-lne-border flex flex-col justify-between group hover:bg-lne-paper/60 transition-colors"
            >
              <div>
                {/* Folio Metadata */}
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-lne-border font-mono text-[10px]">
                  <div className="flex items-center gap-2">
                    {item.icon}
                    <span className="text-lne-accent font-semibold tracking-wider">{item.id}</span>
                  </div>
                  <span className="text-lne-text-muted">{item.standard}</span>
                </div>

                {/* Subsystem Name in Instrument Serif */}
                <h3 className="font-serif text-2xl text-lne-text font-normal mb-3 group-hover:text-lne-accent transition-colors">
                  {item.title}
                </h3>

                {/* Description */}
                <p className="font-sans text-xs sm:text-sm text-lne-text-secondary leading-relaxed font-light">
                  {item.description}
                </p>
              </div>

              {/* Bottom Architectural Guarantee Stamp */}
              <div className="mt-8 pt-3 border-t border-lne-border/60 flex items-center justify-between font-mono text-[10px] text-lne-text-muted">
                <span>{item.guarantee}</span>
                <span className="text-lne-accent font-semibold">VERIFIED</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
