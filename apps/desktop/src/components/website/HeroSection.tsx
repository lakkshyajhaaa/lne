import React, { useState } from 'react';
import { ArrowRight, Github, Terminal, Sparkles, Check, Copy } from 'lucide-react';
import { GenerativeCanvas } from '../brand/GenerativeCanvas.js';

interface HeroSectionProps {
  onLaunchWorkspace: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onLaunchWorkspace }) => {
  const [copiedCli, setCopiedCli] = useState(false);
  const [rawThought, setRawThought] = useState('Entropy in distributed nodes: S = -k_B \\sum p_i \\ln(p_i) with [[Raft]] consensus');

  const handleCopyCli = () => {
    navigator.clipboard.writeText('npm install -g @lne/cli && lne init');
    setCopiedCli(true);
    setTimeout(() => setCopiedCli(false), 2000);
  };

  return (
    <section className="relative min-h-[92vh] flex flex-col justify-between overflow-hidden border-b border-lne-border bg-lne-paper px-4 sm:px-6 lg:px-8 pt-12 pb-16">
      {/* Background Generative Mathematical Canvas */}
      <GenerativeCanvas intensity="subtle" nodeCount={42} />

      {/* Top Editorial Metadata Banner */}
      <div className="relative z-10 max-w-7xl mx-auto w-full flex items-center justify-between text-[11px] font-mono text-lne-text-muted border-b border-lne-border pb-4">
        <div className="flex items-center gap-3">
          <span className="uppercase tracking-widest text-lne-accent font-semibold">THE INTELLECTUAL CREATIVE STUDIO</span>
          <span>•</span>
          <span className="hidden sm:inline">SPECIFICATION REF: 2026.11</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden md:inline">LOCAL-FIRST • MARKDOWN SOURCE OF TRUTH</span>
          <span className="px-2 py-0.5 rounded bg-lne-surface border border-lne-border text-lne-text-secondary">
            ln(e) = 1
          </span>
        </div>
      </div>

      {/* Central Hero Headline & Proposition */}
      <div className="relative z-10 max-w-5xl mx-auto w-full my-auto py-12 text-center flex flex-col items-center">
        {/* Typographic Wordmark & Tagline Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-lne-surface/80 border border-lne-border mb-8 shadow-sm backdrop-blur-sm">
          <span className="w-2 h-2 rounded-full bg-lne-accent animate-ping" />
          <span className="text-xs font-mono text-lne-text-secondary tracking-wide">
            Your knowledge. Your files. Your workspace.
          </span>
        </div>

        {/* Primary Headline in Instrument Serif */}
        <h1 className="font-serif text-5xl sm:text-7xl md:text-8xl lg:text-9xl font-normal tracking-tight text-lne-text leading-[0.98] sm:leading-[0.94] mb-8">
          A space for ideas <br className="hidden sm:inline" />
          <span className="italic font-normal text-lne-accent">to take shape.</span>
        </h1>

        {/* Narrative Subhead */}
        <p className="max-w-2xl text-base sm:text-xl text-lne-text-secondary font-sans font-light leading-relaxed mb-10">
          Capture thoughts, develop ideas, explore connections and build knowledge in one thoughtfully designed,
          local-first workspace. Markdown native, mathematically expressive, and developer integrated.
        </p>

        {/* Call-to-Action Group */}
        <div className="flex flex-wrap items-center justify-center gap-4 w-full max-w-md">
          {/* Launch Workspace */}
          <button
            onClick={onLaunchWorkspace}
            className="flex-1 min-w-[200px] flex items-center justify-center gap-2.5 px-6 py-3.5 rounded bg-lne-accent hover:bg-lne-accent-hover text-white text-sm font-medium tracking-wide shadow-md transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0"
          >
            <span>Launch Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {/* GitHub Action */}
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 px-5 py-3.5 rounded bg-lne-surface hover:bg-lne-elevated border border-lne-border hover:border-lne-border-strong text-sm font-mono text-lne-text transition-all duration-200"
          >
            <Github className="w-4 h-4 text-lne-text-secondary" />
            <span>GitHub</span>
          </a>
        </div>

        {/* Standalone CLI Quick Copy */}
        <div className="mt-8 flex items-center gap-2.5 px-4 py-2 rounded bg-lne-surface/80 border border-lne-border text-xs font-mono text-lne-text-secondary shadow-sm">
          <Terminal className="w-3.5 h-3.5 text-lne-accent" />
          <span className="select-all">$ npm i -g @lne/cli && lne init</span>
          <button
            onClick={handleCopyCli}
            className="p-1 hover:text-lne-text transition-colors"
            title="Copy CLI command"
          >
            {copiedCli ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Interactive Micro-Sparker Preview Teaser */}
      <div className="relative z-10 max-w-4xl mx-auto w-full mt-6 bg-lne-surface/90 border border-lne-border rounded-lg shadow-xl backdrop-blur-md overflow-hidden text-xs">
        {/* Window Chrome Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-lne-border bg-lne-elevated/40">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-400/70" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/70" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/70" />
            <span className="ml-2 font-mono text-[11px] text-lne-text-muted">idea-canvas.md • preview</span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[10px] text-lne-text-muted">
            <Sparkles className="w-3 h-3 text-lne-accent" />
            <span>Try typing below to see instantaneous formulation</span>
          </div>
        </div>

        {/* Split Input / Formatted Render */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-lne-border p-4 gap-4">
          {/* Raw Thought Input */}
          <div className="flex flex-col gap-2">
            <div className="text-[10px] font-mono text-lne-text-muted uppercase tracking-wider flex items-center justify-between">
              <span>Raw Fragment (Input)</span>
              <span>Markdown</span>
            </div>
            <textarea
              value={rawThought}
              onChange={(e) => setRawThought(e.target.value)}
              rows={3}
              className="w-full bg-transparent font-mono text-xs text-lne-text border-none focus:outline-none resize-none leading-relaxed"
              placeholder="Jot down a fleeting thought, equation or link..."
            />
          </div>

          {/* Formatted Output Preview */}
          <div className="flex flex-col gap-2 pl-0 md:pl-2">
            <div className="text-[10px] font-mono text-lne-text-muted uppercase tracking-wider flex items-center justify-between">
              <span>Structured Expression (Live Result)</span>
              <span className="text-lne-accent">ln(e) engine</span>
            </div>
            <div className="font-sans text-xs text-lne-text leading-relaxed bg-lne-paper/60 p-2.5 rounded border border-lne-border">
              <span className="font-semibold text-lne-accent">Concept: </span>
              <span>{rawThought}</span>
              <div className="mt-2 pt-2 border-t border-lne-border/60 flex items-center gap-3 font-mono text-[10px] text-lne-text-muted">
                <span className="text-emerald-500">✓ KaTeX verified</span>
                <span className="text-blue-400">✓ Wikilink resolved</span>
                <span className="text-purple-400">✓ Graph node generated</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
