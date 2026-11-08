import React from 'react';
import { Database, ShieldCheck, GitBranch, Cpu, Terminal, FileCode2 } from 'lucide-react';

export const ArchitectureSection: React.FC = () => {
  const architecturalComponents = [
    {
      id: '01',
      icon: <FileCode2 className="w-5 h-5 text-lne-accent" />,
      title: 'Filesystem as Single Source of Truth',
      specification: 'RFC 7763 / CommonMark',
      description:
        'Documents are ordinary .md and .markdown files on disk. Edit them in ln(e), VS Code, vim, or obsidian without conversion or proprietary binary lock-in.',
    },
    {
      id: '02',
      icon: <Database className="w-5 h-5 text-lne-accent" />,
      title: 'SQLite FTS5 BM25 Search Engine',
      specification: 'Okapi BM25 Ranking Engine',
      description:
        'Full-text search with term frequency-inverse document frequency weighting, prefix wildcards (concurr*), exact phrase quoting ("..."), and rebuildable .lne/index.json cache.',
    },
    {
      id: '03',
      icon: <Cpu className="w-5 h-5 text-lne-accent" />,
      title: 'Unified Markdown AST Parser',
      specification: 'CodeMirror 6 + Remark AST',
      description:
        'High-performance lexical tokenization protecting fenced code blocks from LaTeX and wikilink collision, parsing YAML frontmatter and hierarchical tag trees.',
    },
    {
      id: '04',
      icon: <GitBranch className="w-5 h-5 text-lne-accent" />,
      title: 'Native Git Staging & Diffing',
      specification: 'Unified Diff Spec / Git Plumbing',
      description:
        'Line-by-line visual diffs, ahead/behind sync counters, branch checkout, atomic commit history, and remote synchronization.',
    },
    {
      id: '05',
      icon: <ShieldCheck className="w-5 h-5 text-lne-accent" />,
      title: 'Sandboxed Plugin Host',
      specification: 'Capability-Based Security',
      description:
        'Community extensions declare strict permission scopes (fs:read, fs:write, ui-statusbar, custom-renderer) enforced at runtime boundaries.',
    },
    {
      id: '06',
      icon: <Terminal className="w-5 h-5 text-lne-accent" />,
      title: 'Multi-Session Terminal & CLI',
      specification: 'POSIX / Windows PowerShell',
      description:
        'Interactive shell sessions with working directory awareness, command history, and standalone lne CLI (lne init, lne new, lne search, lne export).',
    },
  ];

  return (
    <section id="architecture" className="py-24 sm:py-32 border-b border-lne-border bg-lne-paper px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-lne-border pb-4 mb-16 gap-2">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-lne-accent font-semibold tracking-widest uppercase">04 / ARCHITECTURE</span>
            <span className="text-lne-border-strong">•</span>
            <span className="font-mono text-xs text-lne-text-muted">SYSTEM SPECIFICATIONS</span>
          </div>
          <span className="font-mono text-[11px] text-lne-text-muted">
            CLEAN BOUNDARIES • DISPOSABLE INDEXES
          </span>
        </div>

        {/* Section Title */}
        <div className="max-w-3xl mb-16">
          <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-lne-text leading-[1.08] tracking-tight mb-4">
            Powerful underneath. <br />
            <span className="italic text-lne-accent">Engineered for endurance.</span>
          </h2>
          <p className="text-base sm:text-lg text-lne-text-secondary font-light leading-relaxed">
            Designed around modular subsystems with strict boundaries. Every index, graph, and cache is fully disposable;
            your local Markdown files remain sovereign forever.
          </p>
        </div>

        {/* Technical Subsystems Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {architecturalComponents.map((item) => (
            <div
              key={item.id}
              className="p-6 rounded-lg bg-lne-surface border border-lne-border hover:border-lne-accent transition-all duration-200 flex flex-col justify-between group shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2 rounded bg-lne-paper border border-lne-border">{item.icon}</div>
                  <span className="font-mono text-xs text-lne-text-muted">{item.id}</span>
                </div>
                <h3 className="font-serif text-xl text-lne-text font-normal mb-1.5 group-hover:text-lne-accent transition-colors">
                  {item.title}
                </h3>
                <div className="font-mono text-[10px] text-lne-accent uppercase tracking-wider mb-3">
                  {item.specification}
                </div>
                <p className="font-sans text-xs sm:text-sm text-lne-text-secondary leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="mt-6 pt-3 border-t border-lne-border/60 flex items-center justify-between font-mono text-[10px] text-lne-text-muted">
                <span>VERIFIED SUBSYSTEM</span>
                <span className="text-emerald-500 font-semibold">PASS</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
