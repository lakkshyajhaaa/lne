import React from 'react';
import { Lock, HardDrive, Share2, Github, RefreshCw } from 'lucide-react';

export const OwnershipSection: React.FC = () => {
  return (
    <section id="ownership" className="py-24 sm:py-32 border-b border-lne-border bg-lne-paper px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-lne-border pb-3 mb-16 gap-2 font-mono text-xs">
          <div className="flex items-center gap-3">
            <span className="text-lne-accent font-semibold tracking-wider">[SECTION § 07]</span>
            <span className="text-lne-border-strong">•</span>
            <span className="text-lne-text uppercase">Data Sovereignty & Open Source</span>
          </div>
          <span className="text-lne-text-muted text-[11px] tracking-widest uppercase">
            LOCAL-FIRST • ZERO VENDOR LOCK-IN
          </span>
        </div>

        {/* Big Editorial Manifesto */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-7">
            <h2 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-normal text-lne-text leading-[0.98] tracking-tight mb-8">
              Your knowledge belongs to you. <br />
              <span className="italic text-lne-accent">Forever portable.</span>
            </h2>

            <div className="space-y-5 text-base sm:text-lg text-lne-text-secondary font-light leading-relaxed">
              <p>
                In an era where personal notes and intellectual output are held hostage by proprietary cloud
                databases and subscription paywalls, ln(e) takes an uncompromising stance:
              </p>
              <p className="font-serif italic text-2xl text-lne-text font-normal border-l-2 border-brand-coral pl-4 my-2">
                If the application disappears tomorrow, your notes must remain 100% readable and editable with any standard text editor.
              </p>
              <p>
                No hidden binary schemas. No mandatory cloud accounts. No telemetry tracking. Your filesystem is your database.
              </p>
            </div>

            {/* GitHub Callout Bar */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-lne-surface hover:bg-lne-elevated border border-lne-border hover:border-lne-accent text-xs font-mono text-lne-text transition-all shadow-tactile-sm"
              >
                <Github className="w-4 h-4 text-brand-coral" />
                <span>Star on GitHub (MIT License)</span>
              </a>
              <span className="text-xs font-mono text-lne-text-muted">100% Free & Open Source</span>
            </div>
          </div>

          {/* Right Column: 4 Guarantees */}
          <div className="lg:col-span-5 grid grid-cols-1 gap-4 font-mono text-xs">
            <div className="p-5 rounded-2xl bg-lne-surface border border-lne-border shadow-tactile-sm">
              <div className="flex items-center gap-2.5 text-brand-coral font-semibold mb-1.5">
                <HardDrive className="w-4 h-4" />
                <span>1. Plain CommonMark Filesystem</span>
              </div>
              <p className="text-lne-text-secondary leading-relaxed font-sans text-xs">
                Standard UTF-8 Markdown (.md) stored in regular directories on your device.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-lne-surface border border-lne-border shadow-tactile-sm">
              <div className="flex items-center gap-2.5 text-brand-lemon font-semibold mb-1.5">
                <RefreshCw className="w-4 h-4 text-amber-500" />
                <span className="text-lne-text">2. Disposable Index Caches</span>
              </div>
              <p className="text-lne-text-secondary leading-relaxed font-sans text-xs">
                SQLite FTS5 BM25 search indices and graph caches can be deleted and rebuilt at will.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-lne-surface border border-lne-border shadow-tactile-sm">
              <div className="flex items-center gap-2.5 text-brand-sage font-semibold mb-1.5">
                <Share2 className="w-4 h-4 text-emerald-600 dark:text-brand-sage" />
                <span className="text-lne-text">3. Native Git Versioning</span>
              </div>
              <p className="text-lne-text-secondary leading-relaxed font-sans text-xs">
                Version control using standard Git repositories, compatible with GitHub, GitLab, and Gitea.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-lne-surface border border-lne-border shadow-tactile-sm">
              <div className="flex items-center gap-2.5 text-brand-powder-deep font-semibold mb-1.5">
                <Lock className="w-4 h-4 text-blue-600 dark:text-blue-300" />
                <span className="text-lne-text">4. Complete Offline Autonomy</span>
              </div>
              <p className="text-lne-text-secondary leading-relaxed font-sans text-xs">
                Zero network dependency for editing, mathematical rendering, diagramming, or searching.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
