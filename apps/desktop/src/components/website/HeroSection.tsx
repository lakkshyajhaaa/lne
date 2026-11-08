import React, { useState } from 'react';
import { ArrowRight, ArrowUpRight, Copy, Check, FileText, Network } from 'lucide-react';

interface HeroSectionProps {
  onLaunchWorkspace: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onLaunchWorkspace }) => {
  const [copiedCli, setCopiedCli] = useState(false);

  const handleCopyCli = () => {
    navigator.clipboard.writeText('npm install -g @lne/cli && lne init');
    setCopiedCli(true);
    setTimeout(() => setCopiedCli(false), 2000);
  };

  return (
    <section className="relative w-full border-b border-lne-border bg-lne-paper px-6 lg:px-12 pt-12 pb-20 transition-colors duration-200">
      <div className="max-w-7xl mx-auto">
        {/* Top Monograph Rule & Coordinates */}
        <div className="flex items-baseline justify-between border-b border-lne-border pb-3 mb-12 text-[10px] font-mono text-lne-text-muted uppercase tracking-widest">
          <div className="flex items-center gap-3">
            <span className="text-lne-accent font-semibold">[PLATE 01.0]</span>
            <span>MONOGRAPH HERO</span>
            <span>•</span>
            <span className="hidden sm:inline">STRUCTURAL SPECIMEN</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden md:inline">ZÜRICH • CAMBRIDGE • TOKYO</span>
            <span>[47°22′N 8°32′E]</span>
          </div>
        </div>

        {/* Asymmetrical 5:7 Monograph Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column (5 Cols): The Architectural Manifesto */}
          <div className="lg:col-span-5 flex flex-col justify-between pt-2">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-lne-accent mb-6 font-semibold">
                [01 / PROPOSITION]
              </div>

              <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-normal text-lne-text tracking-tight leading-[0.98] mb-8">
                Ideas rarely arrive <br />
                <span className="italic font-normal text-lne-accent">in an organised form.</span>
              </h1>

              <div className="space-y-4 font-sans text-sm sm:text-base text-lne-text-secondary leading-relaxed font-light mb-10">
                <p>
                  They begin as fragments: an equation scrawled on scrap paper, an architectural conjecture, a code snippet,
                  an unfinished thought.
                </p>
                <p>
                  Traditional software forces you to classify a folder, select a template, or fit into a rigid schema
                  before you have even had the opportunity to think.
                </p>
                <p className="font-serif italic text-lg sm:text-xl text-lne-text pt-2 border-t border-lne-border">
                  “Capture without friction. Explore without boundaries. Connect when it makes sense.”
                </p>
              </div>
            </div>

            {/* Structured Monograph Action Links */}
            <div className="space-y-3 pt-6 border-t border-lne-border">
              <button
                onClick={onLaunchWorkspace}
                className="group flex items-center justify-between w-full p-3.5 border border-lne-border hover:border-lne-accent bg-lne-surface hover:bg-lne-elevated text-xs font-mono uppercase tracking-wider text-lne-text transition-all duration-150"
              >
                <span className="flex items-center gap-2">
                  <span className="text-lne-accent font-bold">───</span>
                  <span>Enter ln(e) Workspace</span>
                </span>
                <ArrowRight className="w-4 h-4 text-lne-accent group-hover:translate-x-1 transition-transform" />
              </button>

              <div className="flex items-center justify-between gap-3">
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 flex items-center justify-between p-3 border border-lne-border hover:border-lne-border-strong bg-lne-paper text-xs font-mono uppercase tracking-wider text-lne-text-secondary hover:text-lne-text transition-colors"
                >
                  <span>Source on GitHub</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-lne-text-muted" />
                </a>

                {/* Quiet CLI quick copy */}
                <button
                  onClick={handleCopyCli}
                  className="p-3 border border-lne-border hover:border-lne-border-strong bg-lne-paper text-xs font-mono text-lne-text-secondary hover:text-lne-text flex items-center gap-2 transition-colors"
                  title="Copy CLI install command"
                >
                  <span>$ lne init</span>
                  {copiedCli ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-lne-text-muted" />}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column (7 Cols): Grounded Working Specimen Plate */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="border border-lne-border bg-lne-surface shadow-xs overflow-hidden">
              {/* Monograph Plate Header */}
              <div className="px-5 py-3 border-b border-lne-border bg-lne-paper/80 flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-lne-accent rounded-full" />
                  <span className="font-semibold text-lne-text">distributed-consensus.md</span>
                  <span className="text-lne-text-muted hidden sm:inline">• UTF-8 Plain Markdown</span>
                </div>
                <div className="text-[10px] text-lne-text-muted uppercase tracking-wider">
                  Working Specimen
                </div>
              </div>

              {/* Monograph Plate Body */}
              <div className="p-6 sm:p-8 space-y-6 select-text font-sans">
                {/* YAML Frontmatter Block */}
                <div className="p-3 bg-lne-paper/70 border border-lne-border font-mono text-xs text-lne-text-secondary leading-relaxed">
                  <div className="text-[10px] uppercase text-lne-text-muted tracking-wider mb-1">Frontmatter Properties</div>
                  <div className="text-lne-text font-medium">title: Thermodynamic State Invariance in Asynchronous Consensus</div>
                  <div>tags: [cs/systems, distributed, thermodynamics]</div>
                  <div>anchors: [[Paxos]], [[Raft Protocol]], [[Memory Hierarchy]]</div>
                </div>

                {/* Section Title & Prose */}
                <div>
                  <h2 className="font-serif text-2xl sm:text-3xl text-lne-text font-normal mb-3">
                    1. Information Entropy Formulation
                  </h2>
                  <p className="text-xs sm:text-sm text-lne-text-secondary leading-relaxed font-light">
                    Every consensus protocol can be formally interpreted as an entropy reduction cycle over
                    uncommitted state machines. By mapping message transitions to Shannon-Boltzmann state distributions:
                  </p>
                </div>

                {/* Live Mathematical Formula in Instrument Serif / KaTeX */}
                <div className="p-4 bg-lne-paper border border-lne-border text-center font-serif text-lg sm:text-xl text-lne-text tracking-wide">
                  {"S = -k_B \\sum_{i=1}^{n} p_i \\ln(p_i) \\quad \\implies \\quad \\ln(e) = 1.0"}
                </div>

                {/* Live Architectural Diagram Specification */}
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-lne-text-muted mb-2 font-semibold flex items-center gap-1.5">
                    <FileText className="w-3 h-3 text-lne-accent" />
                    <span>Figure 1.1 — Replicated Log Commit Topology (Mermaid Vector)</span>
                  </div>

                  <div className="p-4 bg-lne-paper border border-lne-border text-xs font-mono text-lne-text-secondary space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-lne-border/60 pb-2">
                      <span className="px-2 py-0.5 bg-lne-surface border border-lne-border font-semibold text-lne-text">[Leader Node]</span>
                      <span className="text-lne-accent text-[11px]">─── AppendEntries(Term, LogIdx) ───►</span>
                      <span className="px-2 py-0.5 bg-lne-surface border border-lne-border font-semibold text-lne-text">[Quorum Follower]</span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                      <span className="text-emerald-700 dark:text-emerald-400">✓ Invariant: Monotonic Leader Log Matching</span>
                      <span className="text-lne-text-muted">Latency: 0.42ms</span>
                    </div>
                  </div>
                </div>

                {/* Bidirectional Relational Context */}
                <div className="pt-3 border-t border-lne-border flex items-center justify-between font-mono text-xs text-lne-text-secondary">
                  <div className="flex items-center gap-2">
                    <Network className="w-3.5 h-3.5 text-lne-accent" />
                    <span className="text-lne-accent">[[Operating Systems]]</span>
                    <span className="text-lne-text-muted">← 4 backlinks</span>
                  </div>
                  <span className="text-[10px] text-lne-text-muted">SQLite FTS5 BM25 Ranked</span>
                </div>
              </div>

              {/* Monograph Plate Footer Caption */}
              <div className="px-5 py-3 border-t border-lne-border bg-lne-paper/80 flex items-center justify-between text-[10px] font-mono text-lne-text-muted">
                <span>PLATE 01.0 — REAL-TIME AST COMPILATION</span>
                <span>ZERO VENDOR LOCK-IN</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
