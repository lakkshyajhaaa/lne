import React, { useState } from 'react';
import {
  FileCode,
  Network,
  GitBranch,
  Columns,
  Calculator,
  ArrowRight,
  CheckCircle,
} from 'lucide-react';
import { renderMath } from '@lne/renderer';

interface WorkspaceShowcaseSectionProps {
  onLaunchWorkspace: () => void;
}

export const WorkspaceShowcaseSection: React.FC<WorkspaceShowcaseSectionProps> = ({
  onLaunchWorkspace,
}) => {
  const [activeTab, setActiveTab] = useState<'editor' | 'math' | 'diagrams' | 'graph' | 'git'>('editor');
  const [liveEditContent, setLiveEditContent] = useState(
    `# Distributed Consensus Protocols

A comparative analysis of [[Paxos]] vs [[Raft]].

$$\\ln(e) = 1 \\quad \\implies \\quad e^{i\\pi} + 1 = 0$$

Every consensus algorithm guarantees safety under asynchronous networks.
Invariants:
- Monotonic log matching
- Quorum intersection on state commits`
  );

  return (
    <section id="features" className="py-20 sm:py-28 border-b border-[#171717]/10 dark:border-white/10 bg-[#FFFFFF] dark:bg-[#1A1A18] px-6 lg:px-10 transition-colors duration-200">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5ECCC] dark:bg-[#252522] border border-[#171717]/10 dark:border-white/10 text-xs font-semibold text-[#171717] dark:text-[#F5ECCC] mb-4">
              <span className="w-2 h-2 rounded-full bg-[#B6DD91]" />
              <span>Interactive Feature Showcase</span>
            </div>
            <h2 className="font-sans text-3xl sm:text-5xl font-extrabold text-[#171717] dark:text-[#F7F5F0] tracking-tight leading-tight">
              An instrument built for serious thinking.
            </h2>
          </div>

          <p className="max-w-md text-base text-[#171717]/70 dark:text-[#F7F5F0]/70 font-medium">
            CodeMirror 6 precision editing, real-time math, dynamic Mermaid diagrams, and bi-directional graph navigation — all fully integrated.
          </p>
        </div>

        {/* Feature Specimen Container */}
        <div className="rounded-3xl border-2 border-[#171717] dark:border-white/20 bg-[#F7F5F0] dark:bg-[#1E1E1C] shadow-xl overflow-hidden">
          {/* Top Bar with Tactile Tabs */}
          <div className="px-6 py-4 bg-[#F5ECCC] dark:bg-[#262624] border-b-2 border-[#171717] dark:border-white/20 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#F47B58] border border-black/20" />
              <span className="w-3 h-3 rounded-full bg-[#FFCA08] border border-black/20" />
              <span className="w-3 h-3 rounded-full bg-[#B6DD91] border border-black/20" />
              <span className="ml-3 font-sans font-bold text-sm text-[#171717] dark:text-[#F7F5F0]">
                Workspace Specimen
              </span>
            </div>

            {/* Tactile Tab Pills */}
            <div className="flex flex-wrap items-center gap-1.5 bg-[#FFFFFF]/80 dark:bg-[#171717]/80 p-1 rounded-full border border-black/10 dark:border-white/10">
              <button
                onClick={() => setActiveTab('editor')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activeTab === 'editor'
                    ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717]'
                    : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717]'
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                <span>Split Editor</span>
              </button>

              <button
                onClick={() => setActiveTab('math')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activeTab === 'math'
                    ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717]'
                    : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717]'
                }`}
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>KaTeX Math</span>
              </button>

              <button
                onClick={() => setActiveTab('diagrams')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activeTab === 'diagrams'
                    ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717]'
                    : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717]'
                }`}
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>Mermaid</span>
              </button>

              <button
                onClick={() => setActiveTab('graph')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activeTab === 'graph'
                    ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717]'
                    : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717]'
                }`}
              >
                <Network className="w-3.5 h-3.5" />
                <span>Knowledge Graph</span>
              </button>

              <button
                onClick={() => setActiveTab('git')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activeTab === 'git'
                    ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717]'
                    : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717]'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>Local Git</span>
              </button>
            </div>
          </div>

          {/* Interactive Workspace Body */}
          <div className="p-6 sm:p-8">
            {activeTab === 'editor' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Live Input Editor Column */}
                <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#171717] border border-[#171717]/15 dark:border-white/15 p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between pb-2 mb-3 border-b border-[#171717]/10 dark:border-white/10 text-xs font-mono text-[#171717]/60 dark:text-white/60">
                      <span>CodeMirror 6 Input (Interactive)</span>
                      <span>UTF-8</span>
                    </div>
                    <textarea
                      value={liveEditContent}
                      onChange={(e) => setLiveEditContent(e.target.value)}
                      rows={9}
                      className="w-full bg-transparent font-mono text-xs text-[#171717] dark:text-[#F7F5F0] focus:outline-none resize-none leading-relaxed"
                      placeholder="Type markdown or formulas here..."
                    />
                  </div>
                  <div className="pt-2 border-t border-[#171717]/10 dark:border-white/10 text-[11px] font-mono text-[#171717]/50 dark:text-white/50 flex items-center justify-between">
                    <span>Try editing the text above</span>
                    <span className="text-[#FF5B18] font-semibold">Live AST sync</span>
                  </div>
                </div>

                {/* Rendered Preview Column */}
                <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#171717] border border-[#171717]/15 dark:border-white/15 p-5 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-[#171717]/10 dark:border-white/10 text-xs font-sans font-bold text-[#171717] dark:text-[#F7F5F0]">
                      <span>Live Rendered Preview</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#B6DD91]/50 text-[#2E5516] font-mono text-[10px]">Synchronized</span>
                    </div>
                    <h3 className="font-sans text-xl font-bold text-[#171717] dark:text-[#F7F5F0]">
                      Distributed Consensus Protocols
                    </h3>
                    <p className="text-xs text-[#171717]/80 dark:text-[#F7F5F0]/80 leading-relaxed">
                      A comparative analysis of <span className="underline font-semibold text-[#FF5B18]">[[Paxos]]</span> vs <span className="underline font-semibold text-[#FF5B18]">[[Raft]]</span>.
                    </p>
                    <div className="p-3 rounded-xl bg-[#F7F5F0] dark:bg-[#20201D] border border-[#171717]/10 text-center">
                      <div
                        className="text-sm font-serif"
                        dangerouslySetInnerHTML={{
                          __html: renderMath('\\ln(e) = 1 \\quad \\implies \\quad e^{i\\pi} + 1 = 0', true),
                        }}
                      />
                    </div>
                    <ul className="text-xs space-y-1 list-disc list-inside text-[#171717]/80 dark:text-[#F7F5F0]/80">
                      <li>Monotonic log matching</li>
                      <li>Quorum intersection on state commits</li>
                    </ul>
                  </div>
                  <div className="pt-3 border-t border-[#171717]/10 dark:border-white/10 text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                    ✓ In-memory reactive render
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'math' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-[#FFFFFF] dark:bg-[#20201D] border border-[#171717]/10 text-center">
                    <div className="text-xs font-mono text-[#171717]/60 dark:text-white/60 mb-2">Euler's Identity</div>
                    <div
                      className="text-sm font-serif py-2"
                      dangerouslySetInnerHTML={{
                        __html: renderMath('e^{i\\pi} + 1 = 0', true),
                      }}
                    />
                  </div>
                  <div className="p-4 rounded-2xl bg-[#FFFFFF] dark:bg-[#20201D] border border-[#171717]/10 text-center">
                    <div className="text-xs font-mono text-[#171717]/60 dark:text-white/60 mb-2">Gaussian Integral</div>
                    <div
                      className="text-sm font-serif py-2"
                      dangerouslySetInnerHTML={{
                        __html: renderMath('\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}', true),
                      }}
                    />
                  </div>
                  <div className="p-4 rounded-2xl bg-[#FFFFFF] dark:bg-[#20201D] border border-[#171717]/10 text-center">
                    <div className="text-xs font-mono text-[#171717]/60 dark:text-white/60 mb-2">Entropy Invariant</div>
                    <div
                      className="text-sm font-serif py-2"
                      dangerouslySetInnerHTML={{
                        __html: renderMath('H(X) = -\\sum p(x) \\log_2 p(x)', true),
                      }}
                    />
                  </div>
                </div>
                <p className="text-xs font-mono text-center text-[#171717]/70 dark:text-white/70">
                  Full KaTeX LaTeX compatibility. Supports display math ($$...$$) and inline math ($...$).
                </p>
              </div>
            )}

            {activeTab === 'diagrams' && (
              <div className="p-6 rounded-2xl bg-[#FFFFFF] dark:bg-[#20201D] border border-[#171717]/10 space-y-4">
                <div className="text-xs font-mono font-bold text-[#171717] dark:text-[#F7F5F0]">
                  Mermaid 10.9 Live Syntax Rendering
                </div>
                <div className="flex flex-wrap items-center justify-center gap-4 py-6">
                  <div className="px-4 py-2.5 rounded-xl bg-[#F5ECCC] border border-[#171717]/15 font-mono text-xs font-bold text-[#171717]">
                    Client Editor
                  </div>
                  <span className="font-mono text-xs font-bold text-[#FF5B18]">─── AST Parse ───►</span>
                  <div className="px-4 py-2.5 rounded-xl bg-[#B8DDE0] border border-[#171717]/15 font-mono text-xs font-bold text-[#194C52]">
                    SQLite BM25
                  </div>
                  <span className="font-mono text-xs font-bold text-[#FF5B18]">─── Resolve ───►</span>
                  <div className="px-4 py-2.5 rounded-xl bg-[#B6DD91] border border-[#171717]/15 font-mono text-xs font-bold text-[#2E5516]">
                    Knowledge Graph
                  </div>
                </div>
                <div className="text-xs font-mono text-center text-[#171717]/60 dark:text-white/60">
                  Mermaid diagrams render without network requests or external dependencies.
                </div>
              </div>
            )}

            {activeTab === 'graph' && (
              <div className="p-6 rounded-2xl bg-[#FFFFFF] dark:bg-[#20201D] border border-[#171717]/10 space-y-4">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-bold text-[#171717] dark:text-[#F7F5F0]">Interactive D3 Force Graph</span>
                  <span className="text-[#FF5B18]">Auto-clustered by tags</span>
                </div>
                <div className="h-44 rounded-xl bg-[#F7F5F0] dark:bg-[#171717] border border-[#171717]/10 flex items-center justify-center gap-6">
                  <div className="px-3 py-1.5 rounded-full bg-[#FFCA08] font-mono text-xs font-bold text-[#171717] shadow-sm">
                    [[Raft-Consensus]]
                  </div>
                  <span className="text-[#171717]/40">⟷</span>
                  <div className="px-3 py-1.5 rounded-full bg-[#F47B58] font-mono text-xs font-bold text-white shadow-sm">
                    [[Distributed-Systems]]
                  </div>
                  <span className="text-[#171717]/40">⟷</span>
                  <div className="px-3 py-1.5 rounded-full bg-[#B6DD91] font-mono text-xs font-bold text-[#2E5516] shadow-sm">
                    [[State-Machines]]
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'git' && (
              <div className="p-6 rounded-2xl bg-[#FFFFFF] dark:bg-[#20201D] border border-[#171717]/10 space-y-4 font-mono text-xs">
                <div className="flex items-center justify-between border-b border-[#171717]/10 pb-2">
                  <span className="font-bold text-[#171717] dark:text-[#F7F5F0]">Git Status & Version Control</span>
                  <span className="text-emerald-600 dark:text-emerald-400">Branch: main (clean)</span>
                </div>
                <div className="space-y-2 text-[#171717]/80 dark:text-white/80">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-[#F7F5F0] dark:bg-[#171717]">
                    <span>commit 4a6246b — Phase 4 platform reliability completed</span>
                    <span className="text-[#171717]/50">HEAD</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-[#F7F5F0] dark:bg-[#171717]">
                    <span>commit 8e170fc — Knowledge graph force engine integrated</span>
                    <span className="text-[#171717]/50">main</span>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Action Strip */}
            <div className="mt-8 pt-5 border-t border-[#171717]/10 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs font-medium text-[#171717]/70 dark:text-[#F7F5F0]/70 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span>Zero latency. Runs 100% on your local machine.</span>
              </div>

              <button
                onClick={onLaunchWorkspace}
                className="group inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-[#171717] dark:bg-[#FFCA08] text-[#F7F5F0] dark:text-[#171717] text-xs sm:text-sm font-bold hover:scale-105 transition-all"
              >
                <span>Try the full workspace now</span>
                <span className="w-5 h-5 rounded-full bg-[#FFCA08] dark:bg-[#171717] text-[#171717] dark:text-[#FFCA08] flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="w-3 h-3 stroke-[2.5]" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
