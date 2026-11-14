import React, { useState, useMemo } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Copy,
  Check,
  Network,
  Layers,
} from 'lucide-react';
import { renderMath } from '@lne/renderer';

interface HeroSectionProps {
  onLaunchWorkspace: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onLaunchWorkspace }) => {
  const [activeTab, setActiveTab] = useState<'notes' | 'diagram' | 'graph'>('notes');
  const [copiedCli, setCopiedCli] = useState(false);

  const handleCopyCli = () => {
    navigator.clipboard.writeText('npm install -g @lne/cli && lne init');
    setCopiedCli(true);
    setTimeout(() => setCopiedCli(false), 2000);
  };

  // Render authentic KaTeX formula
  const renderedFormula = useMemo(() => {
    try {
      return renderMath('\\int_{0}^{\\infty} e^{-x^2} \\, dx = \\frac{\\sqrt{\\pi}}{2} \\quad \\Longleftrightarrow \\quad \\ln(e) = 1.0', true);
    } catch {
      return 'ln(e) = 1.0';
    }
  }, []);

  return (
    <section className="relative w-full bg-[#F7F5F0] dark:bg-[#171717] px-6 lg:px-10 pt-10 sm:pt-16 pb-20 sm:pb-28 border-b border-[#171717]/10 dark:border-white/10 overflow-hidden transition-colors duration-200">
      {/* Playful Geometric Dot Arrangement Accent */}
      <div className="absolute top-6 right-8 w-40 h-40 bg-dot-grid-subtle opacity-40 pointer-events-none hidden lg:block rounded-3xl" />
      <div className="absolute bottom-10 left-6 w-32 h-32 bg-dot-grid-subtle opacity-30 pointer-events-none hidden md:block rounded-2xl" />

      <div className="max-w-7xl mx-auto">
        {/* Playful Eyebrow Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F5ECCC] dark:bg-[#252522] border border-[#171717]/10 dark:border-white/10 mb-8 sm:mb-10 text-xs font-semibold text-[#171717] dark:text-[#F5ECCC]">
          <span className="w-2 h-2 rounded-full bg-[#F47B58]" />
          <span>Playful in expression. Precise in execution.</span>
        </div>

        {/* 2-Column Desktop Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left Column (5 Cols on LG): Headline, Proposition, CTAs */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            <h1 className="font-sans text-4xl sm:text-6xl lg:text-[4rem] font-extrabold text-[#171717] dark:text-[#F7F5F0] tracking-tight leading-[1.05] mb-6">
              A space for ideas{' '}
              <span className="relative inline-block">
                <span className="relative z-10">to take shape.</span>
                <span className="absolute left-0 bottom-1 sm:bottom-2 w-full h-3 sm:h-4 bg-[#FFCA08] -z-0 rounded-sm transform -rotate-1" />
              </span>
            </h1>

            <p className="text-lg sm:text-xl font-medium text-[#171717]/80 dark:text-[#F7F5F0]/80 leading-relaxed mb-4">
              Write things down. Figure them out. Connect them later.
            </p>

            <p className="text-sm sm:text-base text-[#171717]/65 dark:text-[#F7F5F0]/65 leading-relaxed mb-8">
              ln(e) is an open-source, local-first technical workspace that brings together Markdown notes,
              real-time KaTeX math, Mermaid diagrams, bidirectional backlinks, and Git version control — with zero cloud lock-in.
            </p>

            {/* Tactile Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 mb-8">
              {/* Primary Launch App CTA */}
              <button
                onClick={onLaunchWorkspace}
                className="group inline-flex items-center justify-center gap-3 px-6 py-3.5 rounded-full bg-[#171717] dark:bg-[#FFCA08] text-[#F7F5F0] dark:text-[#171717] font-bold text-sm sm:text-base hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                <span>Launch Workspace</span>
                <span className="w-6 h-6 rounded-full bg-[#FFCA08] dark:bg-[#171717] text-[#171717] dark:text-[#FFCA08] flex items-center justify-center group-hover:translate-x-1 transition-transform">
                  <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                </span>
              </button>

              {/* Secondary GitHub Repo Link */}
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#FFFFFF] dark:bg-[#20201D] border border-[#171717]/15 dark:border-white/15 text-[#171717] dark:text-[#F7F5F0] font-semibold text-sm hover:border-[#171717] dark:hover:border-white hover:shadow-sm transition-all"
              >
                <span>View on GitHub</span>
                <ArrowUpRight className="w-4 h-4 opacity-70" />
              </a>
            </div>

            {/* Quick CLI snippet */}
            <div className="flex items-center gap-2 p-2 px-3.5 rounded-2xl bg-[#F5ECCC]/70 dark:bg-[#20201D] border border-[#171717]/10 dark:border-white/10 w-fit">
              <span className="font-mono text-xs text-[#171717]/60 dark:text-[#F7F5F0]/60">$</span>
              <code className="font-mono text-xs font-semibold text-[#171717] dark:text-[#F7F5F0]">
                npm i -g @lne/cli
              </code>
              <button
                onClick={handleCopyCli}
                className="ml-2 p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[#171717]/70 dark:text-[#F7F5F0]/70 hover:text-[#171717] dark:hover:text-white transition-colors"
                title="Copy install command"
              >
                {copiedCli ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Right Column (7 Cols on LG): Interactive Product Specimen Canvas */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border-2 border-[#171717] dark:border-white/20 bg-[#FFFFFF] dark:bg-[#1E1E1C] shadow-[0_12px_36px_-8px_rgba(23,23,23,0.12)] overflow-hidden transition-all">
              {/* Card Window Bar */}
              <div className="px-5 py-3.5 bg-[#F5ECCC] dark:bg-[#262624] border-b-2 border-[#171717] dark:border-white/20 flex flex-wrap items-center justify-between gap-3">
                {/* Tactile Mac / Window Controls */}
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-[#F47B58] border border-black/20" />
                  <span className="w-3 h-3 rounded-full bg-[#FFCA08] border border-black/20" />
                  <span className="w-3 h-3 rounded-full bg-[#B6DD91] border border-black/20" />
                  <span className="ml-2 font-mono text-xs font-bold text-[#171717] dark:text-[#F7F5F0]">
                    distributed-consensus.md
                  </span>
                </div>

                {/* Tactile Facet Tabs */}
                <div className="flex items-center gap-1 bg-[#FFFFFF]/80 dark:bg-[#171717]/80 p-1 rounded-full border border-black/10 dark:border-white/10">
                  <button
                    onClick={() => setActiveTab('notes')}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                      activeTab === 'notes'
                        ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] shadow-sm'
                        : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717]'
                    }`}
                  >
                    Math & Notes
                  </button>
                  <button
                    onClick={() => setActiveTab('diagram')}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                      activeTab === 'diagram'
                        ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] shadow-sm'
                        : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717]'
                    }`}
                  >
                    Diagram
                  </button>
                  <button
                    onClick={() => setActiveTab('graph')}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                      activeTab === 'graph'
                        ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] shadow-sm'
                        : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717]'
                    }`}
                  >
                    Graph
                  </button>
                </div>
              </div>

              {/* Specimen Content Area */}
              <div className="p-6 sm:p-8 min-h-[360px] flex flex-col justify-between">
                {activeTab === 'notes' && (
                  <div className="space-y-5 animate-fadeIn">
                    {/* Tags & Metadata Pill Row */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-[#B6DD91]/40 text-[#2E5516] dark:text-[#B6DD91] border border-[#B6DD91] text-xs font-mono font-medium">
                        #distributed-systems
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#B8DDE0]/50 text-[#194C52] dark:text-[#B8DDE0] border border-[#B8DDE0] text-xs font-mono font-medium">
                        #math/analysis
                      </span>
                      <span className="ml-auto text-xs font-mono text-[#171717]/50 dark:text-[#F7F5F0]/50">
                        Plain Markdown • UTF-8
                      </span>
                    </div>

                    {/* Prose with Wikilinks */}
                    <div className="space-y-2">
                      <h3 className="font-sans text-xl font-bold text-[#171717] dark:text-[#F7F5F0]">
                        Invariant Properties in Replicated State Machines
                      </h3>
                      <p className="text-sm text-[#171717]/80 dark:text-[#F7F5F0]/80 leading-relaxed">
                        To guarantee consensus without a central authority, each replica executes deterministic state transitions
                        linked to <span className="px-1.5 py-0.5 rounded bg-[#F5ECCC] dark:bg-[#2A2A26] font-mono text-xs font-semibold text-[#FF5B18] underline cursor-pointer">[[Paxos-Consensus]]</span> and{' '}
                        <span className="px-1.5 py-0.5 rounded bg-[#F5ECCC] dark:bg-[#2A2A26] font-mono text-xs font-semibold text-[#FF5B18] underline cursor-pointer">[[Raft-Log-Matching]]</span>.
                      </p>
                    </div>

                    {/* Live KaTeX Rendered Formula */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-[#F7F5F0] dark:bg-[#252522] border border-[#171717]/10 dark:border-white/10 text-center overflow-x-auto">
                      <div
                        className="text-base sm:text-lg text-[#171717] dark:text-[#F7F5F0]"
                        dangerouslySetInnerHTML={{ __html: renderedFormula }}
                      />
                    </div>

                    {/* Bidirectional Backlinks Footnote */}
                    <div className="pt-3 border-t border-[#171717]/10 dark:border-white/10 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 font-mono text-[#171717]/70 dark:text-[#F7F5F0]/70">
                        <Network className="w-3.5 h-3.5 text-[#F47B58]" />
                        <span>3 Bidirectional Backlinks connected</span>
                      </div>
                      <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-medium">
                        ✓ All links resolved
                      </span>
                    </div>
                  </div>
                )}

                {activeTab === 'diagram' && (
                  <div className="space-y-5 animate-fadeIn">
                    <div className="flex items-center justify-between border-b border-[#171717]/10 dark:border-white/10 pb-3">
                      <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#171717] dark:text-[#F7F5F0]">
                        <Layers className="w-4 h-4 text-[#FFCA08]" />
                        <span>Live Architecture Pipeline</span>
                      </div>
                      <span className="text-xs font-mono text-[#171717]/50 dark:text-white/50">Mermaid Rendered</span>
                    </div>

                    {/* Clean Visual Diagram Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-2xl bg-[#F5ECCC] dark:bg-[#2A2A26] border border-[#171717]/10 text-center">
                        <div className="w-7 h-7 rounded-full bg-[#171717] text-[#FFCA08] flex items-center justify-center mx-auto mb-2 font-mono text-xs font-bold">
                          01
                        </div>
                        <div className="text-xs font-bold text-[#171717] dark:text-[#F7F5F0]">Markdown AST</div>
                        <div className="text-[11px] text-[#171717]/65 dark:text-white/60 mt-1">Remark + Wikilinks</div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-[#B8DDE0]/50 dark:bg-[#1E2D30] border border-[#171717]/10 text-center">
                        <div className="w-7 h-7 rounded-full bg-[#194C52] text-white flex items-center justify-center mx-auto mb-2 font-mono text-xs font-bold">
                          02
                        </div>
                        <div className="text-xs font-bold text-[#171717] dark:text-[#F7F5F0]">SQLite FTS5</div>
                        <div className="text-[11px] text-[#171717]/65 dark:text-white/60 mt-1">Full-Text BM25 Index</div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-[#B6DD91]/50 dark:bg-[#202E1B] border border-[#171717]/10 text-center">
                        <div className="w-7 h-7 rounded-full bg-[#2E5516] text-white flex items-center justify-center mx-auto mb-2 font-mono text-xs font-bold">
                          03
                        </div>
                        <div className="text-xs font-bold text-[#171717] dark:text-[#F7F5F0]">Git & Filesystem</div>
                        <div className="text-[11px] text-[#171717]/65 dark:text-white/60 mt-1">Zero Lock-in Files</div>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F7F5F0] dark:bg-[#252522] border border-[#171717]/10 dark:border-white/10 text-xs font-mono text-[#171717]/80 dark:text-[#F7F5F0]/80 flex items-center justify-between">
                      <span>flowchart LR: AST → Indexed Cache → Local Disk</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Latency: &lt; 1ms</span>
                    </div>
                  </div>
                )}

                {activeTab === 'graph' && (
                  <div className="space-y-4 animate-fadeIn">
                    <div className="flex items-center justify-between border-b border-[#171717]/10 dark:border-white/10 pb-3">
                      <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#171717] dark:text-[#F7F5F0]">
                        <Network className="w-4 h-4 text-[#F47B58]" />
                        <span>Interactive Force-Directed Cluster</span>
                      </div>
                      <span className="text-xs font-mono text-[#171717]/50 dark:text-white/50">4 Nodes • 5 Edges</span>
                    </div>

                    {/* Visual Knowledge Graph Specimen */}
                    <div className="relative h-48 rounded-2xl bg-[#F7F5F0] dark:bg-[#252522] border border-[#171717]/10 dark:border-white/10 flex items-center justify-center overflow-hidden">
                      {/* Interactive decorative nodes */}
                      <div className="absolute top-6 left-12 px-3 py-1.5 rounded-full bg-[#FFCA08] text-[#171717] font-mono text-xs font-bold shadow-sm">
                        consensus.md
                      </div>
                      <div className="absolute bottom-8 left-20 px-3 py-1.5 rounded-full bg-[#B8DDE0] text-[#194C52] font-mono text-xs font-bold shadow-sm">
                        paxos.md
                      </div>
                      <div className="absolute top-10 right-16 px-3 py-1.5 rounded-full bg-[#F47B58] text-white font-mono text-xs font-bold shadow-sm">
                        raft.md
                      </div>
                      <div className="absolute bottom-10 right-14 px-3 py-1.5 rounded-full bg-[#B6DD91] text-[#2E5516] font-mono text-xs font-bold shadow-sm">
                        state-machine.md
                      </div>

                      {/* Connecting lines */}
                      <svg className="w-full h-full pointer-events-none stroke-[#171717]/25 dark:stroke-white/20 stroke-2">
                        <line x1="28%" y1="25%" x2="68%" y2="35%" strokeDasharray="4 4" />
                        <line x1="28%" y1="25%" x2="35%" y2="70%" />
                        <line x1="68%" y1="35%" x2="72%" y2="72%" />
                        <line x1="35%" y1="70%" x2="72%" y2="72%" strokeDasharray="4 4" />
                      </svg>
                    </div>

                    <div className="text-xs font-mono text-[#171717]/60 dark:text-[#F7F5F0]/60 text-center">
                      Auto-updates in real time as you write `[[wikilinks]]` in markdown.
                    </div>
                  </div>
                )}

                {/* Specimen Footer Strip */}
                <div className="mt-6 pt-4 border-t border-[#171717]/10 dark:border-white/10 flex flex-wrap items-center justify-between text-xs text-[#171717]/60 dark:text-[#F7F5F0]/60 gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>Real-time AST parsing</span>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-[11px]">
                    <span>100% Offline Capable</span>
                    <span>•</span>
                    <span>Zero Telemetry</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
