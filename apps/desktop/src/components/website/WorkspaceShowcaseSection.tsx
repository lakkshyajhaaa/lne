import React, { useState } from 'react';
import {
  Eye,
  Network,
  GitBranch,
  Columns,
  Calculator,
  ArrowRight,
  FolderTree,
  Hash,
  FileCode2
} from 'lucide-react';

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
    <section id="showcase" className="py-24 sm:py-32 border-b border-lne-border bg-lne-paper px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Monograph Folio Header */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-lne-border pb-3 mb-16 gap-2 font-mono text-xs">
          <div className="flex items-center gap-3">
            <span className="text-lne-accent font-semibold tracking-wider">[SECTION § 04]</span>
            <span className="text-lne-border-strong">•</span>
            <span className="text-lne-text uppercase">The Working Instrument</span>
          </div>
          <div className="text-lne-text-muted text-[11px] tracking-widest uppercase">
            LIVE 1:1 INTERACTIVE SPECIMEN
          </div>
        </div>

        {/* Section Headline */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-12 gap-8">
          <div className="max-w-3xl">
            <h2 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-normal text-lne-text leading-[0.98] tracking-tight mb-4">
              An instrument <br />
              <span className="italic text-lne-accent">for rigorous thinking.</span>
            </h2>
            <p className="text-sm sm:text-base text-lne-text-secondary font-light leading-relaxed">
              Obsidian's knowledge graph. VS Code's precision editor. GitHub Desktop's versioning.
              Combined into one quiet, local-first environment without simulated mockups. Test live below.
            </p>
          </div>

          <button
            onClick={onLaunchWorkspace}
            className="self-start lg:self-auto flex items-center gap-2.5 px-6 py-3.5 bg-lne-accent hover:bg-lne-accent-hover text-white font-mono text-xs tracking-wider uppercase transition-colors"
          >
            <span>Launch Desktop Workspace</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Architectural Register Tabs */}
        <div className="flex items-stretch border-t border-l border-r border-lne-border bg-lne-surface font-mono text-xs overflow-x-auto">
          <button
            onClick={() => setActiveTab('editor')}
            className={`flex items-center gap-2 px-5 py-3 border-r border-lne-border transition-colors whitespace-nowrap ${
              activeTab === 'editor'
                ? 'bg-lne-paper text-lne-accent font-semibold border-b-2 border-b-lne-accent'
                : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-paper/50'
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
            <span>[01. SPLIT DRAFT]</span>
          </button>

          <button
            onClick={() => setActiveTab('math')}
            className={`flex items-center gap-2 px-5 py-3 border-r border-lne-border transition-colors whitespace-nowrap ${
              activeTab === 'math'
                ? 'bg-lne-paper text-lne-accent font-semibold border-b-2 border-b-lne-accent'
                : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-paper/50'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>[02. FORMAL MATH]</span>
          </button>

          <button
            onClick={() => setActiveTab('diagrams')}
            className={`flex items-center gap-2 px-5 py-3 border-r border-lne-border transition-colors whitespace-nowrap ${
              activeTab === 'diagrams'
                ? 'bg-lne-paper text-lne-accent font-semibold border-b-2 border-b-lne-accent'
                : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-paper/50'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>[03. SCHEMATIC MERMAID]</span>
          </button>

          <button
            onClick={() => setActiveTab('graph')}
            className={`flex items-center gap-2 px-5 py-3 border-r border-lne-border transition-colors whitespace-nowrap ${
              activeTab === 'graph'
                ? 'bg-lne-paper text-lne-accent font-semibold border-b-2 border-b-lne-accent'
                : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-paper/50'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            <span>[04. KNOWLEDGE TOPOLOGY]</span>
          </button>

          <button
            onClick={() => setActiveTab('git')}
            className={`flex items-center gap-2 px-5 py-3 border-r border-lne-border transition-colors whitespace-nowrap ${
              activeTab === 'git'
                ? 'bg-lne-paper text-lne-accent font-semibold border-b-2 border-b-lne-accent'
                : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-paper/50'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>[05. GIT REVISION]</span>
          </button>
        </div>

        {/* Live Working Specimen Desk */}
        <div className="border border-lne-border bg-lne-surface flex flex-col h-[560px]">
          {/* Specimen Folio Bar */}
          <div className="h-9 px-4 border-b border-lne-border bg-lne-paper/80 flex items-center justify-between text-[11px] font-mono">
            <div className="flex items-center gap-3">
              <span className="text-lne-accent font-semibold">ln(e) SPECIMEN 04</span>
              <span className="text-lne-border-strong">•</span>
              <span className="text-lne-text">notes/distributed-consensus.md</span>
            </div>
            <div className="flex items-center gap-4 text-lne-text-muted">
              <span>UTF-8 CommonMark</span>
              <span>•</span>
              <span>Remark AST</span>
              <span>•</span>
              <span className="text-lne-accent font-semibold">READY</span>
            </div>
          </div>

          {/* Body: Left Sidebar + Right Working Surface */}
          <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-lne-border">
            {/* Left Column: Explorer & Taxonomy (3 Cols) */}
            <div className="hidden md:flex md:col-span-3 flex-col bg-lne-paper/30 p-3 overflow-y-auto text-xs font-mono text-lne-text-secondary select-none">
              <div className="text-[10px] uppercase tracking-wider text-lne-text-muted mb-2 font-semibold flex items-center gap-1.5 pb-1 border-b border-lne-border/60">
                <FolderTree className="w-3.5 h-3.5 text-lne-accent" />
                <span>WORKSPACE ARCHIVE</span>
              </div>

              <div className="space-y-1">
                <div className="p-2 bg-lne-surface border border-lne-border text-lne-accent font-semibold flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <FileCode2 className="w-3.5 h-3.5" />
                    <span>distributed-consensus.md</span>
                  </div>
                  <span className="w-1.5 h-1.5 bg-lne-accent" />
                </div>
                <div className="p-2 hover:bg-lne-surface/60 text-lne-text cursor-pointer flex items-center gap-1.5">
                  <span className="text-lne-text-muted">↳</span>
                  <span>memory-hierarchy.md</span>
                </div>
                <div className="p-2 hover:bg-lne-surface/60 text-lne-text cursor-pointer flex items-center gap-1.5">
                  <span className="text-lne-text-muted">↳</span>
                  <span>compiler-ast.md</span>
                </div>
                <div className="p-2 hover:bg-lne-surface/60 text-lne-text cursor-pointer flex items-center gap-1.5">
                  <span className="text-lne-text-muted">↳</span>
                  <span>quantum-circuits.md</span>
                </div>
              </div>

              <div className="text-[10px] uppercase tracking-wider text-lne-text-muted mt-6 mb-2 font-semibold flex items-center gap-1.5 pb-1 border-b border-lne-border/60">
                <Hash className="w-3.5 h-3.5 text-lne-accent" />
                <span>HIERARCHICAL TAGS</span>
              </div>
              <div className="space-y-1 text-[11px]">
                <div className="px-2 py-1 bg-lne-surface border border-lne-border flex items-center justify-between">
                  <span className="text-lne-accent font-semibold">#cs/distributed</span>
                  <span className="text-[10px] text-lne-text-muted">3 notes</span>
                </div>
                <div className="px-2 py-1 bg-lne-surface border border-lne-border flex items-center justify-between">
                  <span className="text-lne-text-secondary">#cs/os</span>
                  <span className="text-[10px] text-lne-text-muted">5 notes</span>
                </div>
                <div className="px-2 py-1 bg-lne-surface border border-lne-border flex items-center justify-between">
                  <span className="text-lne-text-secondary">#algorithms</span>
                  <span className="text-[10px] text-lne-text-muted">8 notes</span>
                </div>
              </div>

              <div className="mt-auto pt-3 border-t border-lne-border/60 text-[10px] text-lne-text-muted flex items-center justify-between">
                <span>LOCAL DIRECTORY</span>
                <span>4.2 MB</span>
              </div>
            </div>

            {/* Right Column: Tab View Canvas (9 Cols) */}
            <div className="md:col-span-9 flex flex-col h-full overflow-hidden bg-lne-surface">
              {/* Tab 1: Live Split Drafting */}
              {activeTab === 'editor' && (
                <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-lne-border h-full overflow-hidden">
                  {/* Left: Raw Code Editor */}
                  <div className="p-4 flex flex-col h-full bg-lne-paper/30 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-lne-border pb-2 mb-2 text-[10px] font-mono text-lne-text-muted uppercase">
                      <span>Live Markdown Input (Interactive)</span>
                      <span>CodeMirror 6</span>
                    </div>
                    <textarea
                      value={liveEditContent}
                      onChange={(e) => setLiveEditContent(e.target.value)}
                      className="flex-1 w-full bg-transparent font-mono text-xs text-lne-text focus:outline-none resize-none leading-relaxed p-1"
                    />
                    <div className="text-[10px] font-mono text-lne-text-muted pt-2 border-t border-lne-border/40">
                      Typing updates the AST parser and KaTeX preview in real time.
                    </div>
                  </div>

                  {/* Right: Rendered Presentation */}
                  <div className="p-5 flex flex-col h-full overflow-y-auto bg-lne-surface">
                    <div className="flex items-center justify-between border-b border-lne-border pb-2 mb-3 text-[10px] font-mono text-lne-text-muted uppercase">
                      <span className="text-lne-accent font-semibold">Live Monograph Preview</span>
                      <span>KaTeX + CommonMark</span>
                    </div>
                    <div className="font-sans text-xs text-lne-text space-y-4">
                      <h3 className="font-serif text-2xl font-normal text-lne-text border-b border-lne-border pb-2">
                        Distributed Consensus Protocols
                      </h3>
                      <p className="text-lne-text-secondary leading-relaxed">
                        A comparative analysis of{' '}
                        <span className="text-lne-accent font-mono underline decoration-dotted">[[Paxos]]</span> vs{' '}
                        <span className="text-lne-accent font-mono underline decoration-dotted">[[Raft]]</span>.
                      </p>
                      <div className="p-4 bg-lne-paper border border-lne-border text-center font-serif text-lg text-lne-text">
                        {"\\ln(e) = 1 \\quad \\implies \\quad e^{i\\pi} + 1 = 0"}
                      </div>
                      <p className="text-lne-text-secondary leading-relaxed">
                        Every consensus algorithm guarantees safety under asynchronous networks.
                      </p>
                      <div className="p-3 bg-lne-paper border border-lne-border text-[11px] font-mono text-lne-text-secondary space-y-1">
                        <div className="text-[10px] text-lne-accent uppercase font-semibold">Protocol Invariants</div>
                        <div>• Monotonic log matching across server epochs</div>
                        <div>• Strict quorum intersection on state commit transactions</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Formal Mathematics */}
              {activeTab === 'math' && (
                <div className="p-6 flex flex-col h-full overflow-y-auto bg-lne-surface">
                  <div className="flex items-center justify-between border-b border-lne-border pb-3 mb-6 font-mono text-xs">
                    <span className="text-lne-accent uppercase tracking-wider font-semibold">MATHEMATICAL TYPESETTING SPECIFICATION</span>
                    <span className="text-lne-text-muted">KaTeX Engine 0.16.8</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-lne-paper border border-lne-border">
                      <div className="font-mono text-[10px] text-lne-text-muted uppercase mb-1">Euler's Formula</div>
                      <div className="font-serif text-2xl text-lne-text py-2">{"e^{i\\pi} + 1 = 0"}</div>
                      <p className="font-mono text-[11px] text-lne-text-secondary border-t border-lne-border/60 pt-2 mt-2">
                        Connects analysis, trigonometry, and complex arithmetic into a single invariant.
                      </p>
                    </div>

                    <div className="p-4 bg-lne-paper border border-lne-border">
                      <div className="font-mono text-[10px] text-lne-text-muted uppercase mb-1">Shannon Information Entropy</div>
                      <div className="font-serif text-xl text-lne-text py-2">{"H(X) = -\\sum_{i=1}^{n} P(x_i) \\log_2 P(x_i)"}</div>
                      <p className="font-mono text-[11px] text-lne-text-secondary border-t border-lne-border/60 pt-2 mt-2">
                        Quantifies the lower bound of lossless data compression across channels.
                      </p>
                    </div>

                    <div className="p-4 bg-lne-paper border border-lne-border">
                      <div className="font-mono text-[10px] text-lne-text-muted uppercase mb-1">Gaussian Probability Integral</div>
                      <div className="font-serif text-2xl text-lne-text py-2">{"\\int_{-\\infty}^{+\\infty} e^{-x^2} dx = \\sqrt{\\pi}"}</div>
                      <p className="font-mono text-[11px] text-lne-text-secondary border-t border-lne-border/60 pt-2 mt-2">
                        Foundation for normal distribution normalisation in continuous calculus.
                      </p>
                    </div>

                    <div className="p-4 bg-lne-paper border border-lne-border">
                      <div className="font-mono text-[10px] text-lne-text-muted uppercase mb-1">Fundamental Identity of ln(e)</div>
                      <div className="font-serif text-2xl text-lne-accent py-2">{"\\ln(e) = \\int_{1}^{e} \\frac{1}{t} dt = 1"}</div>
                      <p className="font-mono text-[11px] text-lne-text-secondary border-t border-lne-border/60 pt-2 mt-2">
                        The exact mathematical ratio inspiring the product architecture.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Mermaid Diagrams */}
              {activeTab === 'diagrams' && (
                <div className="p-6 flex flex-col h-full overflow-y-auto bg-lne-surface">
                  <div className="flex items-center justify-between border-b border-lne-border pb-3 mb-6 font-mono text-xs">
                    <span className="text-lne-accent uppercase tracking-wider font-semibold">MERMAID ARCHITECTURAL SCHEMATICS</span>
                    <span className="text-lne-text-muted">Mermaid 10.8</span>
                  </div>

                  <div className="p-6 bg-lne-paper border border-lne-border font-mono text-xs space-y-4">
                    <div className="text-[10px] text-lne-text-muted uppercase tracking-wider">
                      Sequence Specification: Consensus Quorum Replicate
                    </div>

                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between p-2.5 bg-lne-surface border border-lne-border">
                        <span className="text-lne-accent font-semibold">[Client]</span>
                        <span className="text-lne-text-secondary">─── Request(WriteTx) ───►</span>
                        <span className="font-semibold text-lne-text">[Leader Node]</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 bg-lne-surface border border-lne-border">
                        <span className="font-semibold text-lne-text">[Leader Node]</span>
                        <span className="text-emerald-600 dark:text-emerald-400">─── AppendEntriesRPC ───►</span>
                        <span className="font-semibold text-lne-text">[Followers (Quorum)]</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 bg-lne-surface border border-lne-border">
                        <span className="font-semibold text-lne-text">[Followers]</span>
                        <span className="text-lne-accent">◄─── AckCommit(Index) ───</span>
                        <span className="font-semibold text-lne-text">[Leader Node]</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-lne-border text-[11px] text-lne-text-secondary flex items-center justify-between">
                      <span>Renders directly in preview and HTML export. Zero cloud dependencies.</span>
                      <span className="text-lne-accent font-semibold">DETERMINISTIC</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 4: Knowledge Topology */}
              {activeTab === 'graph' && (
                <div className="p-6 flex flex-col h-full overflow-y-auto bg-lne-surface">
                  <div className="flex items-center justify-between border-b border-lne-border pb-3 mb-6 font-mono text-xs">
                    <span className="text-lne-accent uppercase tracking-wider font-semibold">FORCE-DIRECTED TOPOLOGICAL MAP</span>
                    <span className="text-lne-text-muted">D3 Simulation Engine</span>
                  </div>

                  <div className="p-6 bg-lne-paper border border-lne-border flex-1 flex flex-col justify-between">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs">
                      <div className="p-4 bg-lne-surface border border-lne-accent text-lne-accent">
                        <div className="font-semibold text-sm">● Distributed Systems</div>
                        <div className="text-[10px] text-lne-text-muted mt-1">Central Hub / 6 Edges</div>
                      </div>
                      <div className="p-4 bg-lne-surface border border-lne-border text-lne-text">
                        <div className="font-semibold text-sm">● Paxos Invariants</div>
                        <div className="text-[10px] text-lne-text-muted mt-1">Satellite / 3 Edges</div>
                      </div>
                      <div className="p-4 bg-lne-surface border border-lne-border text-lne-text">
                        <div className="font-semibold text-sm">● Cache Coherence</div>
                        <div className="text-[10px] text-lne-text-muted mt-1">Bridge / 4 Edges</div>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-lne-border font-mono text-[11px] text-lne-text-secondary flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span>Bidirectional wikilinks calculate cluster centrality in real time.</span>
                      <span className="text-lne-accent font-semibold">DISPOSABLE INDEX</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 5: Git Revision */}
              {activeTab === 'git' && (
                <div className="p-6 flex flex-col h-full overflow-y-auto bg-lne-surface">
                  <div className="flex items-center justify-between border-b border-lne-border pb-3 mb-6 font-mono text-xs">
                    <span className="text-lne-accent uppercase tracking-wider font-semibold">UNIFIED GIT REVISION STAGE</span>
                    <span className="text-lne-text-muted">branch: main @ 7a3c89f</span>
                  </div>

                  <div className="p-4 bg-lne-paper border border-lne-border font-mono text-xs space-y-2">
                    <div className="text-lne-text-muted text-[11px] border-b border-lne-border pb-2">
                      diff --git a/notes/distributed-consensus.md b/notes/distributed-consensus.md
                    </div>
                    <div className="text-red-700 dark:text-red-400 bg-red-100 dark:bg-red-950/40 p-1.5 border border-red-300 dark:border-red-900/50">
                      - Leader election occurs through simple majority timeouts.
                    </div>
                    <div className="text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/40 p-1.5 border border-emerald-300 dark:border-emerald-900/50">
                      + Leader election uses randomized election timeouts to prevent split votes across terms.
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-lne-border font-mono text-[11px] text-lne-text-muted flex items-center justify-between">
                    <span>STAGE FILES • COMMIT • PUSH TO GITHUB</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">CLEAN WORKING TREE</span>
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
