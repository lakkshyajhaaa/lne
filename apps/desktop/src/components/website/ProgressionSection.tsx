import React, { useState } from 'react';
import { ArrowRight, CornerDownRight, Network } from 'lucide-react';

interface Stage {
  plateNumber: string;
  stageCode: string;
  title: string;
  subtitle: string;
  manifesto: string;
  sourceLabel: string;
  sourceCode: string;
  renderedNode: React.ReactNode;
}

export const ProgressionSection: React.FC = () => {
  const [activeStageIndex, setActiveStageIndex] = useState(0);

  const stages: Stage[] = [
    {
      plateNumber: 'PLATE 03.1',
      stageCode: 'STAGE-I / IMPULSE',
      title: 'The Raw Fragment',
      subtitle: 'Zero-friction impulse capture without taxonomy friction',
      manifesto:
        'Thoughts do not arrive as indexed hierarchies. They begin as an observation during a debugging session, a half-remembered formula, or a question. Capture without filing.',
      sourceLabel: 'unfiled-buffer.md',
      sourceCode: `Can we model cache coherence using thermodynamic entropy?
State changes in multi-core L1 caches might follow
isothermal transitions. Check MESI protocol states.
Next: formulate transition probabilities.`,
      renderedNode: (
        <div className="font-mono text-xs text-lne-text space-y-3">
          <div className="flex items-center justify-between border-b border-lne-border pb-2 text-[10px] text-lne-text-muted">
            <span className="text-lne-accent tracking-wider font-semibold">[BUFFER // UNFILED IMPULSE]</span>
            <span>LINE COUNT: 4</span>
          </div>
          <p className="text-lne-text leading-relaxed font-sans text-sm">
            Can we model cache coherence using thermodynamic entropy? State changes in multi-core L1 caches might follow
            isothermal transitions. Check MESI protocol states.
          </p>
          <div className="pt-2 text-[11px] text-lne-text-secondary border-t border-lne-border/50 font-mono">
            → Next: formulate transition probabilities.
          </div>
        </div>
      ),
    },
    {
      plateNumber: 'PLATE 03.2',
      stageCode: 'STAGE-II / TAXONOMY',
      title: 'Emergent Structure',
      subtitle: 'Hierarchy unfolds organically through CommonMark semantics',
      manifesto:
        'As the thought solidifies, structure emerges naturally. Headings establish hierarchy, YAML frontmatter records state, and nested lists delineate invariants.',
      sourceLabel: 'cache-entropy.md',
      sourceCode: `---
title: Cache Coherence Entropy
tags: [cs/architecture, distributed]
status: working-draft
---

# MESI Coherence State Transitions
Evaluating entropy loss across invalidated cache lines:

- Modified (M)  → Exclusive dirty copy
- Exclusive (E) → Exclusive clean copy
- Shared (S)    → Multi-node read access
- Invalid (I)   → Stale / invalidated line`,
      renderedNode: (
        <div className="font-sans text-xs text-lne-text space-y-3">
          <div className="flex items-center gap-1.5 font-mono text-[10px]">
            <span className="px-1.5 py-0.5 bg-lne-elevated border border-lne-border text-lne-accent">#cs/architecture</span>
            <span className="px-1.5 py-0.5 bg-lne-elevated border border-lne-border text-lne-text-muted">#distributed</span>
            <span className="ml-auto text-lne-text-muted uppercase">Status: working-draft</span>
          </div>
          <h4 className="font-serif text-xl font-normal text-lne-text border-b border-lne-border pb-2">
            MESI Coherence State Transitions
          </h4>
          <p className="text-lne-text-secondary text-xs">
            Evaluating entropy loss across invalidated cache lines:
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
            <div className="p-2 bg-lne-paper border border-lne-border">
              <span className="text-lne-accent font-semibold">Modified (M)</span>
              <div className="text-[10px] text-lne-text-muted mt-0.5">Exclusive dirty copy</div>
            </div>
            <div className="p-2 bg-lne-paper border border-lne-border">
              <span className="text-lne-text font-semibold">Exclusive (E)</span>
              <div className="text-[10px] text-lne-text-muted mt-0.5">Exclusive clean copy</div>
            </div>
            <div className="p-2 bg-lne-paper border border-lne-border">
              <span className="text-lne-text font-semibold">Shared (S)</span>
              <div className="text-[10px] text-lne-text-muted mt-0.5">Multi-node read</div>
            </div>
            <div className="p-2 bg-lne-paper border border-lne-border">
              <span className="text-lne-accent font-semibold">Invalid (I)</span>
              <div className="text-[10px] text-lne-text-muted mt-0.5">Stale invalidated line</div>
            </div>
          </div>
        </div>
      ),
    },
    {
      plateNumber: 'PLATE 03.3',
      stageCode: 'STAGE-III / FORMALISM',
      title: 'Technical Expression',
      subtitle: 'Rigorous mathematical notation and native system schematics',
      manifesto:
        'Technical concepts demand exact notation. Inline and display KaTeX equations render with publishing-house precision. Mermaid state diagrams chart transition topology.',
      sourceLabel: 'entropy-derivation.md',
      sourceCode: `### State Entropy Formulation
$$S_{cache} = -k_B \\sum_{i \\in \\{M,E,S,I\\}} p_i \\ln(p_i)$$

\`\`\`mermaid
stateDiagram-v2
  [*] --> Invalid
  Invalid --> Shared : BusRd
  Shared --> Modified : BusRdX
  Modified --> Invalid : BusInval
\`\`\``,
      renderedNode: (
        <div className="font-sans text-xs text-lne-text space-y-4">
          <div>
            <div className="font-mono text-[10px] text-lne-text-muted uppercase mb-1.5 flex items-center justify-between">
              <span>KaTeX Mathematical Formulation</span>
              <span className="text-lne-accent font-semibold">DISPLAY MODE</span>
            </div>
            <div className="p-3 bg-lne-paper border border-lne-border text-center font-serif text-base text-lne-text">
              {"S_{cache} = -k_B \\sum_{i \\in \\{M,E,S,I\\}} p_i \\ln(p_i)"}
            </div>
          </div>
          <div>
            <div className="font-mono text-[10px] text-lne-text-muted uppercase mb-1.5 flex items-center justify-between">
              <span>Mermaid Protocol State Diagram</span>
              <span className="text-lne-accent font-semibold">STATE-V2</span>
            </div>
            <div className="p-3 bg-lne-paper border border-lne-border font-mono text-[11px] text-lne-text-secondary space-y-1.5">
              <div className="flex items-center justify-between border-b border-lne-border/50 pb-1">
                <span>[Invalid] ──BusRd──► [Shared]</span>
                <span className="text-[10px] text-lne-text-muted">Read Miss</span>
              </div>
              <div className="flex items-center justify-between border-b border-lne-border/50 pb-1">
                <span>[Shared] ──BusRdX──► [Modified]</span>
                <span className="text-[10px] text-lne-accent">Write Claim</span>
              </div>
              <div className="flex items-center justify-between">
                <span>[Modified] ──BusInval──► [Invalid]</span>
                <span className="text-[10px] text-lne-text-muted">Snoop Invalidation</span>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      plateNumber: 'PLATE 03.4',
      stageCode: 'STAGE-IV / TOPOLOGY',
      title: 'Connected Knowledge',
      subtitle: 'Wikilinks, bidirectional backlinks, and relational topology',
      manifesto:
        'Isolated notes are forgotten notes. Wikilinks establish associative pathways. Bidirectional backlinks reveal inbound references. The knowledge graph surfaces unexpected clusters.',
      sourceLabel: 'network-synthesis.md',
      sourceCode: `See [[Memory Hierarchy]] and [[Distributed Systems]].
Contrasting with [[Consensus Protocols#Paxos]].

Backlinks:
← Referenced in [[Operating Systems Architecture#L1 Coherence]]
← Referenced in [[Database Internals#Write-Ahead Log]]`,
      renderedNode: (
        <div className="font-sans text-xs text-lne-text space-y-3">
          <div className="flex items-center gap-2 font-mono text-[10px] text-lne-accent font-semibold border-b border-lne-border pb-1.5">
            <Network className="w-3.5 h-3.5" />
            <span>BIDIRECTIONAL INBOUND BACKLINKS (2 NODES)</span>
          </div>
          <div className="space-y-2 font-mono text-[11px]">
            <div className="p-2.5 bg-lne-paper border border-lne-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-lne-text-muted">←</span>
                <span className="text-lne-accent font-semibold underline decoration-dotted">
                  [[Operating Systems Architecture]]
                </span>
              </div>
              <span className="text-[10px] text-lne-text-muted">§ 04.2 / Line 114</span>
            </div>
            <div className="p-2.5 bg-lne-paper border border-lne-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-lne-text-muted">←</span>
                <span className="text-lne-accent font-semibold underline decoration-dotted">
                  [[Database Internals]]
                </span>
              </div>
              <span className="text-[10px] text-lne-text-muted">§ 08.1 / Line 49</span>
            </div>
          </div>
          <div className="p-2 bg-lne-paper border border-lne-border text-[10px] font-mono text-lne-text-muted flex items-center justify-between">
            <span>GRAPH TOPOLOGY NODE CLUSTER</span>
            <span className="text-lne-accent font-semibold">DEGREE: 5 EDGES</span>
          </div>
        </div>
      ),
    },
  ];

  const currentStage = stages[activeStageIndex];

  return (
    <section id="progression" className="py-24 sm:py-32 border-b border-lne-border bg-lne-paper px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Monograph Folio Header */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-lne-border pb-3 mb-16 gap-2 font-mono text-xs">
          <div className="flex items-center gap-3">
            <span className="text-lne-accent font-semibold tracking-wider">[SECTION § 03]</span>
            <span className="text-lne-border-strong">•</span>
            <span className="text-lne-text uppercase">The Metamorphosis of Thought</span>
          </div>
          <div className="text-lne-text-muted text-[11px] tracking-widest uppercase">
            IMPULSE → STRUCTURE → FORMALISM → TOPOLOGY
          </div>
        </div>

        {/* Asymmetric Section Headline */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-16 items-baseline">
          <div className="lg:col-span-8">
            <h2 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-normal text-lne-text leading-[0.98] tracking-tight">
              Ideas take shape. <br />
              <span className="italic text-lne-accent">Plate by deliberate plate.</span>
            </h2>
          </div>
          <div className="lg:col-span-4">
            <p className="text-sm sm:text-base text-lne-text-secondary font-light leading-relaxed">
              ln(e) does not enforce artificial categorisation before ideas are understood. Watch a raw mental fragment
              evolve into a rigorous, interconnected piece of scholarship.
            </p>
          </div>
        </div>

        {/* Direction A: Architectural Monograph Register & Plate Spread */}
        <div className="grid grid-cols-1 lg:grid-cols-12 border border-lne-border bg-lne-surface">
          {/* Left Register: 4 Stages with hairline borders */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-lne-border flex flex-col divide-y divide-lne-border bg-lne-paper/40">
            <div className="p-4 bg-lne-paper border-b border-lne-border font-mono text-[10px] text-lne-text-muted uppercase tracking-wider flex items-center justify-between">
              <span>FOLIO INDEX</span>
              <span>4 STAGES</span>
            </div>

            {stages.map((st, idx) => {
              const isActive = activeStageIndex === idx;
              return (
                <button
                  key={st.plateNumber}
                  onClick={() => setActiveStageIndex(idx)}
                  className={`p-5 text-left transition-all duration-150 flex flex-col justify-between group relative ${
                    isActive
                      ? 'bg-lne-surface text-lne-text'
                      : 'hover:bg-lne-surface/50 text-lne-text-secondary'
                  }`}
                >
                  {/* Left Terracotta Hairline Indicator */}
                  {isActive && (
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-lne-accent" />
                  )}

                  <div className="flex items-center justify-between font-mono text-[11px] mb-2">
                    <span className={isActive ? 'text-lne-accent font-semibold' : 'text-lne-text-muted'}>
                      {st.plateNumber}
                    </span>
                    <span className="text-[10px] font-mono text-lne-text-muted tracking-wider">
                      {st.stageCode}
                    </span>
                  </div>

                  <div className="font-serif text-xl sm:text-2xl text-lne-text font-normal group-hover:text-lne-accent transition-colors">
                    {st.title}
                  </div>

                  <p className="font-sans text-xs text-lne-text-secondary mt-1.5 line-clamp-2 leading-relaxed">
                    {st.subtitle}
                  </p>

                  <div className="mt-4 pt-2 border-t border-lne-border/40 flex items-center justify-between font-mono text-[10px] text-lne-text-muted">
                    <span>INSPECT SPECIMEN</span>
                    <ArrowRight className={`w-3 h-3 transition-transform ${isActive ? 'translate-x-1 text-lne-accent' : ''}`} />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Area: Monograph Specimen Plate */}
          <div className="lg:col-span-8 flex flex-col bg-lne-surface">
            {/* Specimen Masthead */}
            <div className="p-6 sm:p-8 border-b border-lne-border bg-lne-elevated/20 flex flex-col sm:flex-row sm:items-baseline justify-between gap-4">
              <div>
                <div className="font-mono text-[10px] text-lne-accent uppercase tracking-widest mb-1.5 flex items-center gap-2">
                  <span>{currentStage.plateNumber}</span>
                  <span>•</span>
                  <span>{currentStage.stageCode}</span>
                </div>
                <h3 className="font-serif text-2xl sm:text-3xl text-lne-text font-normal">
                  {currentStage.title}
                </h3>
                <div className="font-sans text-xs text-lne-text-secondary mt-1">
                  {currentStage.subtitle}
                </div>
              </div>

              <div className="max-w-xs font-sans text-xs text-lne-text-secondary font-light leading-relaxed border-l-0 sm:border-l border-lne-border sm:pl-4">
                {currentStage.manifesto}
              </div>
            </div>

            {/* Specimen Double Plate: Raw CommonMark vs Rendered Form */}
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-lne-border flex-1">
              {/* Left Sub-Plate: Plain Text CommonMark */}
              <div className="p-6 bg-lne-paper/30 flex flex-col">
                <div className="flex items-center justify-between pb-2 mb-3 border-b border-lne-border font-mono text-[10px] text-lne-text-muted uppercase">
                  <div className="flex items-center gap-1.5">
                    <CornerDownRight className="w-3 h-3 text-lne-accent" />
                    <span>SOURCE TEXT</span>
                  </div>
                  <span>{currentStage.sourceLabel}</span>
                </div>

                <div className="flex-1 bg-lne-surface border border-lne-border p-4 font-mono text-xs text-lne-text whitespace-pre-wrap leading-relaxed select-text min-h-[220px]">
                  {currentStage.sourceCode}
                </div>

                <div className="mt-3 font-mono text-[10px] text-lne-text-muted flex items-center justify-between">
                  <span>FORMAT: CommonMark UTF-8</span>
                  <span>SOVEREIGN DISK FILE</span>
                </div>
              </div>

              {/* Right Sub-Plate: Rendered Presentation */}
              <div className="p-6 bg-lne-surface flex flex-col">
                <div className="flex items-center justify-between pb-2 mb-3 border-b border-lne-border font-mono text-[10px] text-lne-text-muted uppercase">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-lne-accent" />
                    <span className="text-lne-accent font-semibold">RENDERED ESSAY</span>
                  </div>
                  <span>PRECISION OUTPUT</span>
                </div>

                <div className="flex-1 p-4 bg-lne-paper/60 border border-lne-border flex flex-col justify-center min-h-[220px]">
                  {currentStage.renderedNode}
                </div>

                <div className="mt-3 font-mono text-[10px] text-lne-text-muted flex items-center justify-between">
                  <span>ENGINE: Remark + KaTeX + Mermaid</span>
                  <span className="text-lne-accent font-semibold">LIVE REACTION</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
