import React, { useState } from 'react';
import { Network, CheckCircle2 } from 'lucide-react';
import { renderMath } from '@lne/renderer';

interface ProgressionStep {
  id: string;
  step: string;
  title: string;
  subtitle: string;
  description: string;
  codeSnippet: string;
  previewTitle: string;
  badgeColor: string;
  previewContent: React.ReactNode;
}

export const ProgressionSection: React.FC = () => {
  const [activeStepIndex, setActiveStepIndex] = useState(0);

  const steps: ProgressionStep[] = [
    {
      id: 'step-1',
      step: '01',
      title: 'The Raw Impulse',
      subtitle: 'Zero friction note capture',
      description:
        'Thoughts do not start structured. They start as a question, an unverified formula, or a quick snippet during a debugging session. Capture it immediately in an unfiled note.',
      badgeColor: 'bg-[#FFCA08] text-[#171717]',
      codeSnippet: `Can we model cache coherence using thermodynamic entropy?
State transitions in L1 multi-core caches might follow
isothermal laws.
Next: formulate transition probabilities and test.`,
      previewTitle: 'scratchpad.md',
      previewContent: (
        <div className="space-y-3 font-sans text-sm">
          <p className="text-[#171717] dark:text-[#F7F5F0] leading-relaxed">
            Can we model cache coherence using thermodynamic entropy? State transitions in L1 multi-core caches might follow isothermal laws.
          </p>
          <div className="p-3 rounded-xl bg-[#F5ECCC]/80 dark:bg-[#2A2A26] border border-[#171717]/10 dark:border-white/10 font-mono text-xs text-[#171717]/70 dark:text-[#F7F5F0]/70">
            → Next: formulate transition probabilities and test.
          </div>
        </div>
      ),
    },
    {
      id: 'step-2',
      step: '02',
      title: 'Rigorous Elaboration',
      subtitle: 'Live math equations & diagrams',
      description:
        'Develop your conjecture into a formal technical document. Type LaTeX math inline or as display equations, and define flowcharts and state machines using Mermaid.',
      badgeColor: 'bg-[#F47B58] text-white',
      codeSnippet: `## Formal Formulation

By Shannon-Boltzmann state distributions:
$$S = -k_B \\sum_{i=1}^{n} p_i \\ln(p_i)$$

\`\`\`mermaid
stateDiagram-v2
  [*] --> Modified: Write Hit
  Modified --> Shared: Remote Read
  Shared --> Invalid: Remote Write
\`\`\``,
      previewTitle: 'cache-entropy.md',
      previewContent: (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-[#F7F5F0] dark:bg-[#252522] border border-[#171717]/10 dark:border-white/10 text-center">
            <div
              className="text-base font-serif"
              dangerouslySetInnerHTML={{
                __html: renderMath('S = -k_B \\sum_{i=1}^{n} p_i \\ln(p_i)', true),
              }}
            />
          </div>
          <div className="p-3 rounded-xl bg-[#B8DDE0]/30 dark:bg-[#1E2D30] border border-[#B8DDE0] text-xs font-mono text-[#194C52] dark:text-[#B8DDE0] flex items-center justify-between">
            <span>[Modified] ── Remote Read ──► [Shared]</span>
            <span className="font-bold">MESI FSM</span>
          </div>
        </div>
      ),
    },
    {
      id: 'step-3',
      step: '03',
      title: 'Connected Synthesis',
      subtitle: 'Bidirectional links & knowledge graph',
      description:
        'Link concepts effortlessly using [[wikilinks]]. ln(e) maintains an automatic bidirectional backlink index and visualizes relationship clusters in an interactive knowledge graph.',
      badgeColor: 'bg-[#B6DD91] text-[#2E5516]',
      codeSnippet: `Tags: #hardware/cpu #distributed #thermodynamics

Relates to:
- [[MESI-Protocol-Specification]]
- [[Statistical-Mechanics]]
- [[Distributed-Consensus-Invariance]]`,
      previewTitle: 'knowledge-graph.view',
      previewContent: (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <span className="px-2.5 py-1 rounded-full bg-[#B6DD91]/50 text-[#2E5516] dark:text-[#B6DD91] text-xs font-mono font-medium">
              #hardware/cpu
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#FFCA08]/50 text-[#171717] dark:text-[#FFCA08] text-xs font-mono font-medium">
              #thermodynamics
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#F5ECCC]/80 dark:bg-[#2A2A26] border border-[#171717]/10 text-xs font-mono space-y-1.5 text-[#171717] dark:text-[#F7F5F0]">
            <div className="flex items-center gap-2">
              <Network className="w-3.5 h-3.5 text-[#F47B58]" />
              <span className="font-bold underline text-[#FF5B18]">[[MESI-Protocol]]</span>
              <span className="text-[#171717]/50 text-[10px]">← 4 backlinks</span>
            </div>
            <div className="flex items-center gap-2">
              <Network className="w-3.5 h-3.5 text-[#F47B58]" />
              <span className="font-bold underline text-[#FF5B18]">[[Statistical-Mechanics]]</span>
              <span className="text-[#171717]/50 text-[10px]">← 2 backlinks</span>
            </div>
          </div>
        </div>
      ),
    },
  ];

  const currentStep = steps[activeStepIndex];

  return (
    <section id="workflow" className="w-full bg-[#F7F5F0] dark:bg-[#171717] px-6 lg:px-10 py-20 sm:py-28 border-b border-[#171717]/10 dark:border-white/10 transition-colors duration-200">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5ECCC] dark:bg-[#252522] border border-[#171717]/10 dark:border-white/10 text-xs font-semibold text-[#171717] dark:text-[#F5ECCC] mb-4">
            <span className="w-2 h-2 rounded-full bg-[#FFCA08]" />
            <span>Workflow Progression</span>
          </div>
          <h2 className="font-sans text-3xl sm:text-5xl font-extrabold text-[#171717] dark:text-[#F7F5F0] tracking-tight leading-tight">
            From raw spark to connected theory.
          </h2>
          <p className="mt-3 text-base sm:text-lg text-[#171717]/70 dark:text-[#F7F5F0]/70 max-w-2xl font-medium">
            Watch how a single thought evolves seamlessly into rigorous technical documentation without ever leaving the workspace.
          </p>
        </div>

        {/* Tactile Progression Selector Tabs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          {steps.map((s, idx) => {
            const isActive = idx === activeStepIndex;
            return (
              <button
                key={s.id}
                onClick={() => setActiveStepIndex(idx)}
                className={`p-5 rounded-2xl text-left border-2 transition-all ${
                  isActive
                    ? 'bg-[#FFFFFF] dark:bg-[#20201D] border-[#171717] dark:border-white shadow-md -translate-y-0.5'
                    : 'bg-[#FFFFFF]/60 dark:bg-[#20201D]/60 border-[#171717]/10 dark:border-white/10 hover:border-[#171717]/30'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center font-mono font-bold text-xs ${s.badgeColor}`}>
                    {s.step}
                  </span>
                  {isActive && <CheckCircle2 className="w-4 h-4 text-[#FF5B18]" />}
                </div>
                <div className="font-sans font-bold text-base text-[#171717] dark:text-[#F7F5F0] mb-1">
                  {s.title}
                </div>
                <div className="text-xs text-[#171717]/65 dark:text-[#F7F5F0]/65 font-medium">
                  {s.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* Live Step Transformation Canvas */}
        <div className="rounded-3xl border-2 border-[#171717] dark:border-white/20 bg-[#FFFFFF] dark:bg-[#1E1E1C] p-6 sm:p-10 shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left: Explanation */}
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 font-mono text-xs font-bold text-[#FF5B18]">
                <span>STAGE {currentStep.step}</span>
                <span>•</span>
                <span>{currentStep.title}</span>
              </div>
              <h3 className="font-sans text-2xl sm:text-3xl font-extrabold text-[#171717] dark:text-[#F7F5F0]">
                {currentStep.subtitle}
              </h3>
              <p className="text-sm sm:text-base text-[#171717]/75 dark:text-[#F7F5F0]/75 leading-relaxed">
                {currentStep.description}
              </p>
            </div>

            {/* Right: Code & Preview split card */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Raw Markdown Source Card */}
              <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#252522] border border-[#171717]/10 dark:border-white/10 p-4 font-mono text-xs flex flex-col justify-between">
                <div className="flex items-center justify-between pb-2 mb-3 border-b border-[#171717]/10 dark:border-white/10 text-[11px] text-[#171717]/60 dark:text-[#F7F5F0]/60">
                  <span className="font-bold">Raw Markdown</span>
                  <span>UTF-8</span>
                </div>
                <pre className="whitespace-pre-wrap text-[#171717] dark:text-[#F7F5F0] text-[11px] leading-relaxed">
                  {currentStep.codeSnippet}
                </pre>
                <div className="mt-4 pt-2 border-t border-[#171717]/10 text-[10px] text-[#171717]/50">
                  Source of truth
                </div>
              </div>

              {/* Rendered Output Card */}
              <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#20201D] border-2 border-[#171717]/15 dark:border-white/15 p-4 flex flex-col justify-between shadow-sm">
                <div className="flex items-center justify-between pb-2 mb-3 border-b border-[#171717]/10 dark:border-white/10 text-[11px]">
                  <span className="font-bold text-[#171717] dark:text-[#F7F5F0]">{currentStep.previewTitle}</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                </div>
                {currentStep.previewContent}
                <div className="mt-4 pt-2 border-t border-[#171717]/10 text-[10px] text-emerald-600 dark:text-emerald-400 font-mono font-medium">
                  ✓ Instant real-time render
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
