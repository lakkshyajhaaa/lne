import React, { useState } from 'react';
import { Network } from 'lucide-react';

interface Stage {
  number: string;
  title: string;
  tagline: string;
  description: string;
  badge: string;
  codePreview: string;
  renderedPreview: React.ReactNode;
}

export const ProgressionSection: React.FC = () => {
  const [activeStageIndex, setActiveStageIndex] = useState(0);

  const stages: Stage[] = [
    {
      number: '01',
      title: 'The Raw Fragment',
      tagline: 'Unconstrained, zero-friction capture',
      description:
        'A quick observation during a lecture or debugging session. No folder selection, no template enforcement. Just raw, unfiltered thought captured immediately.',
      badge: 'Input Phase',
      codePreview: `Can we model cache coherence using entropy?
State changes in multi-core L1 caches might follow
thermodynamic transitions. Check MESI protocol.`,
      renderedPreview: (
        <div className="font-mono text-xs text-lne-text space-y-2">
          <div className="p-3 bg-lne-surface rounded border border-lne-border">
            <span className="text-lne-text-muted text-[10px]">RAW BUFFER • UNFILED</span>
            <p className="mt-1 text-lne-text-secondary">
              Can we model cache coherence using entropy? State changes in multi-core L1 caches might follow thermodynamic transitions. Check MESI protocol.
            </p>
          </div>
        </div>
      ),
    },
    {
      number: '02',
      title: 'Emergent Structure',
      tagline: 'Hierarchy unfolds naturally in plain Markdown',
      description:
        'As the idea matures, headings, bulleted lists, and frontmatter metadata take shape naturally without breaking flow.',
      badge: 'Structural Phase',
      codePreview: `---
title: Cache Entropy & Coherence
tags: [cs/architecture, distributed]
status: draft
---

# Cache Entropy Formulation
Comparing MESI state transitions against Shannon entropy.

- Modified (M) → exclusive dirty copy
- Exclusive (E) → exclusive clean copy
- Shared (S) → multi-node read
- Invalid (I) → stale line`,
      renderedPreview: (
        <div className="font-sans text-xs text-lne-text space-y-2">
          <div className="p-3 bg-lne-surface rounded border border-lne-border">
            <div className="flex gap-1.5 mb-2">
              <span className="px-1.5 py-0.5 rounded bg-lne-elevated text-[10px] font-mono text-lne-accent">#cs/architecture</span>
              <span className="px-1.5 py-0.5 rounded bg-lne-elevated text-[10px] font-mono text-lne-text-muted">#distributed</span>
            </div>
            <h4 className="font-serif text-lg font-normal text-lne-text">Cache Entropy Formulation</h4>
            <p className="text-lne-text-secondary text-[11px] mt-1">Comparing MESI state transitions against Shannon entropy.</p>
            <ul className="mt-2 text-[11px] text-lne-text-secondary space-y-1 list-disc pl-4">
              <li><strong className="text-lne-text">Modified (M)</strong>: exclusive dirty copy</li>
              <li><strong className="text-lne-text">Shared (S)</strong>: multi-node read</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      number: '03',
      title: 'Technical Expression',
      tagline: 'Native LaTeX mathematics & Mermaid diagrams',
      description:
        'Equations and architectural state machines render in place. The document becomes a rigorous technical publication.',
      badge: 'Expressive Phase',
      codePreview: `### Mathematical Entropy Formulation
$$H(X) = -\\sum_{i=1}^n P(x_i) \\log_2 P(x_i)$$

\`\`\`mermaid
stateDiagram-v2
  [*] --> Invalid
  Invalid --> Shared : Read Miss
  Shared --> Modified : Write Hit
  Modified --> Invalid : Remote Invalidation
\`\`\``,
      renderedPreview: (
        <div className="font-sans text-xs text-lne-text space-y-3">
          <div className="p-3 bg-lne-surface rounded border border-lne-border">
            <div className="text-[10px] font-mono text-lne-accent font-semibold mb-1">KaTeX Native Formula</div>
            <div className="p-2.5 bg-lne-paper rounded border border-lne-border font-serif text-sm text-center">
              {"H(X) = -\\sum_{i=1}^{n} P(x_i) \\log_2 P(x_i)"}
            </div>
            <div className="mt-2 text-[10px] font-mono text-lne-accent font-semibold mb-1">Mermaid State Architecture</div>
            <div className="p-2 bg-lne-paper rounded border border-lne-border text-center font-mono text-[10px] text-lne-text-secondary">
              [Invalid] ──Read Miss──► [Shared] ──Write Hit──► [Modified]
            </div>
          </div>
        </div>
      ),
    },
    {
      number: '04',
      title: 'Connected Knowledge',
      tagline: 'Wikilinks, backlinks, and knowledge graph',
      description:
        'Using [[Wikilinks]], bidirectional backlinks link disparate notes together. An interactive knowledge graph reveals clusters and unexpected relationships.',
      badge: 'Relational Phase',
      codePreview: `See [[Distributed Systems]] and [[Memory Hierarchy]].
Related concepts: [[Consensus Protocols#Raft]].

Backlinks:
← Referenced in [[Operating Systems Architecture]]
← Referenced in [[Database Internals]]`,
      renderedPreview: (
        <div className="font-sans text-xs text-lne-text space-y-2">
          <div className="p-3 bg-lne-surface rounded border border-lne-border">
            <div className="flex items-center gap-1.5 text-lne-accent text-xs font-semibold mb-2">
              <Network className="w-3.5 h-3.5" />
              <span>Bidirectional Backlink Graph (2 Inbound Links)</span>
            </div>
            <div className="space-y-1.5 font-mono text-[11px]">
              <div className="p-1.5 bg-lne-paper rounded border border-lne-border flex items-center justify-between">
                <span className="text-lne-accent underline decoration-dotted">[[Operating Systems Architecture]]</span>
                <span className="text-[10px] text-lne-text-muted">Line 42</span>
              </div>
              <div className="p-1.5 bg-lne-paper rounded border border-lne-border flex items-center justify-between">
                <span className="text-lne-accent underline decoration-dotted">[[Database Internals]]</span>
                <span className="text-[10px] text-lne-text-muted">Line 88</span>
              </div>
            </div>
          </div>
        </div>
      ),
    },
  ];

  const currentStage = stages[activeStageIndex];

  return (
    <section id="progression" className="py-24 sm:py-32 border-b border-lne-border bg-lne-paper px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-lne-border pb-4 mb-16 gap-2">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-lne-accent font-semibold tracking-widest uppercase">02 / PROGRESSION</span>
            <span className="text-lne-border-strong">•</span>
            <span className="font-mono text-xs text-lne-text-muted">HOW THOUGHT EVOLVES</span>
          </div>
          <span className="font-mono text-[11px] text-lne-text-muted">
            FRAGMENT → STRUCTURE → EXPRESSION → CONNECTION
          </span>
        </div>

        {/* Section Intro */}
        <div className="max-w-3xl mb-12">
          <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-lne-text leading-[1.08] tracking-tight mb-4">
            Ideas take shape. <br />
            <span className="italic text-lne-accent">Step by deliberate step.</span>
          </h2>
          <p className="text-base sm:text-lg text-lne-text-secondary font-light leading-relaxed">
            From a fleeting mental fragment to a published, interconnected system of technical knowledge.
            Watch an idea transform through ln(e)'s unified layers.
          </p>
        </div>

        {/* Stage Navigation Pills */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10">
          {stages.map((st, idx) => (
            <button
              key={st.number}
              onClick={() => setActiveStageIndex(idx)}
              className={`p-4 rounded-lg border text-left transition-all duration-200 flex flex-col justify-between ${
                activeStageIndex === idx
                  ? 'bg-lne-surface border-lne-accent shadow-sm'
                  : 'bg-lne-surface/40 border-lne-border hover:border-lne-border-strong'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs text-lne-accent font-semibold">{st.number}</span>
                <span className="text-[10px] font-mono text-lne-text-muted uppercase">{st.badge}</span>
              </div>
              <div className="font-serif text-base sm:text-lg text-lne-text">{st.title}</div>
            </button>
          ))}
        </div>

        {/* Active Stage Interactive Showcase Card */}
        <div className="bg-lne-surface border border-lne-border rounded-xl shadow-lg overflow-hidden">
          {/* Stage Headline & Tagline Bar */}
          <div className="p-6 sm:p-8 border-b border-lne-border bg-lne-elevated/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="font-mono text-xs text-lne-accent uppercase tracking-wider mb-1">
                Stage {currentStage.number} — {currentStage.badge}
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl text-lne-text font-normal">{currentStage.title}</h3>
              <p className="font-sans text-xs sm:text-sm text-lne-text-secondary mt-1">{currentStage.tagline}</p>
            </div>
            <p className="max-w-md text-xs sm:text-sm text-lne-text-secondary font-light leading-relaxed sm:text-right">
              {currentStage.description}
            </p>
          </div>

          {/* Code vs Render Split */}
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-lne-border">
            {/* Raw Markdown Source */}
            <div className="p-6 bg-lne-paper/50">
              <div className="flex items-center justify-between mb-3 text-[11px] font-mono text-lne-text-muted">
                <span>Markdown Source (.md)</span>
                <span>Source of Truth</span>
              </div>
              <pre className="font-mono text-xs text-lne-text leading-relaxed whitespace-pre-wrap bg-lne-surface p-4 rounded border border-lne-border min-h-[200px]">
                {currentStage.codePreview}
              </pre>
            </div>

            {/* Live Rendered Presentation */}
            <div className="p-6 bg-lne-surface">
              <div className="flex items-center justify-between mb-3 text-[11px] font-mono text-lne-text-muted">
                <span>Rendered Presentation</span>
                <span className="text-lne-accent">Visual Layer</span>
              </div>
              <div className="min-h-[200px] flex flex-col justify-center">
                {currentStage.renderedPreview}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
