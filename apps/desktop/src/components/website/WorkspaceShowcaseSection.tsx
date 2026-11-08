import React, { useState } from 'react';
import {
  Eye,
  Network,
  GitBranch,
  Columns,
  Sparkles,
  ArrowRight,
  FolderTree,
  Hash
} from 'lucide-react';

interface WorkspaceShowcaseSectionProps {
  onLaunchWorkspace: () => void;
}

export const WorkspaceShowcaseSection: React.FC<WorkspaceShowcaseSectionProps> = ({
  onLaunchWorkspace,
}) => {
  const [activeTab, setActiveTab] = useState<'editor' | 'math' | 'diagrams' | 'graph' | 'git'>('editor');
  const [liveEditContent, setLiveEditContent] = useState(
    `# Distributed Consensus Algorithms\n\nA study of [[Paxos]] vs [[Raft]].\n\n$$\\ln(e) = 1 \\quad \\implies \\quad e^{i\\pi} + 1 = 0$$\n\nEvery consensus algorithm guarantees safety under asynchronous networks.`
  );

  return (
    <section id="showcase" className="py-24 sm:py-32 border-b border-lne-border bg-lne-paper px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-lne-border pb-4 mb-16 gap-2">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-lne-accent font-semibold tracking-widest uppercase">03 / SHOWCASE</span>
            <span className="text-lne-border-strong">•</span>
            <span className="font-mono text-xs text-lne-text-muted">MEET THE WORKSPACE</span>
          </div>
          <span className="font-mono text-[11px] text-lne-text-muted">
            LIVE DESKTOP ENGINE DEMONSTRATION
          </span>
        </div>

        {/* Section Title & Subtitle */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-12 gap-6">
          <div>
            <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-lne-text leading-[1.08] tracking-tight mb-4">
              An instrument <br />
              <span className="italic text-lne-accent">for rigorous thinking.</span>
            </h2>
            <p className="max-w-2xl text-base sm:text-lg text-lne-text-secondary font-light leading-relaxed">
              Experience the unified environment combining the best of Obsidian, VS Code, and GitHub Desktop.
              No simulated mockups — test live below.
            </p>
          </div>

          <button
            onClick={onLaunchWorkspace}
            className="self-start lg:self-auto flex items-center gap-2 px-5 py-3 rounded bg-lne-accent hover:bg-lne-accent-hover text-white text-xs font-medium tracking-wide shadow-sm transition-all"
          >
            <span>Open Full Application</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Feature Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 font-mono text-xs text-lne-text-secondary">
          <button
            onClick={() => setActiveTab('editor')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md border transition-all ${
              activeTab === 'editor'
                ? 'bg-lne-surface border-lne-accent text-lne-accent font-semibold shadow-sm'
                : 'bg-lne-surface/40 border-lne-border hover:text-lne-text'
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
            <span>Split Editor & Markdown</span>
          </button>

          <button
            onClick={() => setActiveTab('math')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md border transition-all ${
              activeTab === 'math'
                ? 'bg-lne-surface border-lne-accent text-lne-accent font-semibold shadow-sm'
                : 'bg-lne-surface/40 border-lne-border hover:text-lne-text'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>LaTeX & Mathematics</span>
          </button>

          <button
            onClick={() => setActiveTab('diagrams')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md border transition-all ${
              activeTab === 'diagrams'
                ? 'bg-lne-surface border-lne-accent text-lne-accent font-semibold shadow-sm'
                : 'bg-lne-surface/40 border-lne-border hover:text-lne-text'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Mermaid Architecture</span>
          </button>

          <button
            onClick={() => setActiveTab('graph')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md border transition-all ${
              activeTab === 'graph'
                ? 'bg-lne-surface border-lne-accent text-lne-accent font-semibold shadow-sm'
                : 'bg-lne-surface/40 border-lne-border hover:text-lne-text'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            <span>Knowledge Graph</span>
          </button>

          <button
            onClick={() => setActiveTab('git')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md border transition-all ${
              activeTab === 'git'
                ? 'bg-lne-surface border-lne-accent text-lne-accent font-semibold shadow-sm'
                : 'bg-lne-surface/40 border-lne-border hover:text-lne-text'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>Git Staging & Diff</span>
          </button>
        </div>

        {/* Live Interactive Workspace Demo Shell */}
        <div className="bg-lne-surface border border-lne-border rounded-xl shadow-2xl overflow-hidden flex flex-col h-[520px]">
          {/* Top Title Bar with Brand Wordmark */}
          <div className="h-10 px-4 border-b border-lne-border bg-lne-elevated/40 flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-lne-accent" />
              <span className="font-serif italic font-semibold text-lne-text">ln(e) workspace</span>
              <span className="text-lne-text-muted">/ Notes / Distributed Systems.md</span>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-lne-text-muted">
              <span>UTF-8</span>
              <span>•</span>
              <span>Markdown</span>
              <span>•</span>
              <span className="text-emerald-500 font-semibold">Ready</span>
            </div>
          </div>

          {/* Interactive Tab Content Panes */}
          <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-lne-border">
            {/* Left Mock Sidebar (3 Cols) */}
            <div className="hidden md:flex md:col-span-3 flex-col bg-lne-paper/40 p-3 overflow-y-auto text-xs font-mono text-lne-text-secondary select-none">
              <div className="text-[10px] uppercase tracking-wider text-lne-text-muted mb-2 font-semibold flex items-center gap-1.5">
                <FolderTree className="w-3.5 h-3.5" />
                <span>Explorer</span>
              </div>
              <div className="space-y-1">
                <div className="p-1.5 rounded bg-lne-surface border border-lne-border text-lne-accent font-semibold flex items-center justify-between">
                  <span>Distributed Systems.md</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-lne-accent" />
                </div>
                <div className="p-1.5 rounded hover:bg-lne-surface/50 text-lne-text cursor-pointer">
                  Memory Hierarchy.md
                </div>
                <div className="p-1.5 rounded hover:bg-lne-surface/50 text-lne-text cursor-pointer">
                  Compiler Design.md
                </div>
                <div className="p-1.5 rounded hover:bg-lne-surface/50 text-lne-text cursor-pointer">
                  Quantum Entanglement.md
                </div>
              </div>

              <div className="text-[10px] uppercase tracking-wider text-lne-text-muted mt-6 mb-2 font-semibold flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5" />
                <span>Taxonomy</span>
              </div>
              <div className="flex flex-wrap gap-1">
                <span className="px-1.5 py-0.5 rounded bg-lne-surface border border-lne-border text-[10px] text-lne-text-muted">#cs/os</span>
                <span className="px-1.5 py-0.5 rounded bg-lne-surface border border-lne-border text-[10px] text-lne-accent">#distributed</span>
                <span className="px-1.5 py-0.5 rounded bg-lne-surface border border-lne-border text-[10px] text-lne-text-muted">#algorithms</span>
              </div>
            </div>

            {/* Central Canvas (9 Cols) */}
            <div className="md:col-span-9 flex flex-col h-full overflow-hidden bg-lne-surface">
              {activeTab === 'editor' && (
                <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-lne-border h-full overflow-hidden">
                  {/* Editor Source */}
                  <div className="p-4 flex flex-col h-full bg-lne-paper/30 overflow-hidden">
                    <span className="text-[10px] font-mono text-lne-text-muted uppercase mb-2">Live Source Editor (Editable)</span>
                    <textarea
                      value={liveEditContent}
                      onChange={(e) => setLiveEditContent(e.target.value)}
                      className="flex-1 w-full bg-transparent font-mono text-xs text-lne-text focus:outline-none resize-none leading-relaxed"
                    />
                  </div>
                  {/* Live Render */}
                  <div className="p-5 flex flex-col h-full overflow-y-auto bg-lne-surface">
                    <span className="text-[10px] font-mono text-lne-text-muted uppercase mb-2">Live KaTeX & Prose Preview</span>
                    <div className="prose prose-sm font-sans text-xs text-lne-text space-y-3">
                      <h3 className="font-serif text-xl font-normal text-lne-text">Distributed Consensus Algorithms</h3>
                      <p className="text-lne-text-secondary leading-relaxed">
                        A study of <span className="text-lne-accent underline cursor-pointer">[[Paxos]]</span> vs{' '}
                        <span className="text-lne-accent underline cursor-pointer">[[Raft]]</span>.
                      </p>
                      <div className="p-3 bg-lne-paper rounded border border-lne-border text-center font-serif text-base">
                        {"ln(e) = 1  ⟹  e^(iπ) + 1 = 0"}
                      </div>
                      <p className="text-lne-text-secondary leading-relaxed">
                        Every consensus algorithm guarantees safety under asynchronous networks.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'math' && (
                <div className="p-6 flex flex-col h-full overflow-y-auto">
                  <h3 className="font-serif text-2xl text-lne-text font-normal mb-2">LaTeX Mathematics Engine</h3>
                  <p className="text-xs text-lne-text-secondary mb-6">
                    Full KaTeX integration with inline \( \$...$ \) and block \( \$$...$$ \) expressions.
                  </p>
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg bg-lne-paper border border-lne-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="font-mono text-xs text-lne-text-muted">Euler's Formula</span>
                      <span className="font-serif text-lg text-lne-accent">{"e^(iπ) + 1 = 0"}</span>
                    </div>
                    <div className="p-4 rounded-lg bg-lne-paper border border-lne-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="font-mono text-xs text-lne-text-muted">Shannon Information Entropy</span>
                      <span className="font-serif text-lg text-lne-accent">{"H(X) = -∑ P(x_i) log₂(P(x_i))"}</span>
                    </div>
                    <div className="p-4 rounded-lg bg-lne-paper border border-lne-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="font-mono text-xs text-lne-text-muted">Gaussian Integral</span>
                      <span className="font-serif text-lg text-lne-accent">{"∫ e^(-x²) dx = √π"}</span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'diagrams' && (
                <div className="p-6 flex flex-col h-full overflow-y-auto">
                  <h3 className="font-serif text-2xl text-lne-text font-normal mb-2">Mermaid Diagram Engine</h3>
                  <p className="text-xs text-lne-text-secondary mb-4">
                    Native sequence diagrams, state machines, flowcharts, class diagrams, and entity-relationship graphs.
                  </p>
                  <div className="p-4 bg-lne-paper rounded-lg border border-lne-border flex flex-col items-center justify-center min-h-[220px]">
                    <div className="font-mono text-xs text-lne-text-secondary space-y-2 text-center">
                      <div className="flex items-center gap-4">
                        <span className="p-2 rounded bg-lne-surface border border-lne-border font-semibold">[Client]</span>
                        <span className="text-lne-accent">──────── Propose(Value) ────────►</span>
                        <span className="p-2 rounded bg-lne-surface border border-lne-border font-semibold">[Leader Node]</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="p-2 rounded bg-lne-surface border border-lne-border font-semibold">[Leader Node]</span>
                        <span className="text-emerald-500">─── AppendEntries RPC (Log) ───►</span>
                        <span className="p-2 rounded bg-lne-surface border border-lne-border font-semibold">[Followers (Quorum)]</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="p-2 rounded bg-lne-surface border border-lne-border font-semibold">[Followers]</span>
                        <span className="text-purple-400">◄─────── Commit Acknowledgement ──────</span>
                        <span className="p-2 rounded bg-lne-surface border border-lne-border font-semibold">[Leader Node]</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'graph' && (
                <div className="p-6 flex flex-col h-full overflow-y-auto">
                  <h3 className="font-serif text-2xl text-lne-text font-normal mb-2">Interactive Force-Directed Knowledge Graph</h3>
                  <p className="text-xs text-lne-text-secondary mb-4">
                    Visualizes relationships, inbound backlinks, clusters, and orphan notes across your entire filesystem.
                  </p>
                  <div className="flex-1 bg-lne-paper rounded-lg border border-lne-border flex items-center justify-center p-6 relative">
                    <div className="grid grid-cols-3 gap-6 text-center font-mono text-xs">
                      <div className="p-3 bg-lne-surface rounded border border-lne-accent text-lne-accent shadow-sm">
                        <span>● Distributed Systems</span>
                        <div className="text-[10px] text-lne-text-muted mt-1">4 connections</div>
                      </div>
                      <div className="p-3 bg-lne-surface rounded border border-lne-border text-lne-text">
                        <span>● Raft Consensus</span>
                        <div className="text-[10px] text-lne-text-muted mt-1">2 connections</div>
                      </div>
                      <div className="p-3 bg-lne-surface rounded border border-lne-border text-lne-text">
                        <span>● Memory Coherence</span>
                        <div className="text-[10px] text-lne-text-muted mt-1">3 connections</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'git' && (
                <div className="p-6 flex flex-col h-full overflow-y-auto">
                  <h3 className="font-serif text-2xl text-lne-text font-normal mb-2">First-Class Git Integration</h3>
                  <p className="text-xs text-lne-text-secondary mb-4">
                    Stage individual files, inspect unified line-by-line diffs, create branches, and push to remotes.
                  </p>
                  <div className="p-4 bg-lne-paper rounded-lg border border-lne-border font-mono text-xs space-y-1">
                    <div className="text-lne-text-muted">diff --git a/Distributed.md b/Distributed.md</div>
                    <div className="text-red-500 bg-red-950/20 px-1">- Raft consensus guarantees leader safety under crash-faults.</div>
                    <div className="text-emerald-500 bg-emerald-950/20 px-1">+ Raft consensus guarantees leader safety and monotonic log matching.</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
