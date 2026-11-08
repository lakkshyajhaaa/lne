import React from 'react';
import { Lock, HardDrive, Share2, Github, RefreshCw } from 'lucide-react';

export const OwnershipSection: React.FC = () => {
  return (
    <section id="ownership" className="py-24 sm:py-32 border-b border-lne-border bg-lne-paper px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-lne-border pb-4 mb-16 gap-2">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-lne-accent font-semibold tracking-widest uppercase">06 / SOVEREIGNTY</span>
            <span className="text-lne-border-strong">•</span>
            <span className="font-mono text-xs text-lne-text-muted">OPEN SOURCE GUARANTEE</span>
          </div>
          <span className="font-mono text-[11px] text-lne-text-muted">
            LOCAL-FIRST • ZERO VENDOR LOCK-IN
          </span>
        </div>

        {/* Big Editorial Manifesto */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-7">
            <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-lne-text leading-[1.08] tracking-tight mb-8">
              Your knowledge belongs to you. <br />
              <span className="italic text-lne-accent">Forever portable.</span>
            </h2>

            <div className="space-y-4 text-base sm:text-lg text-lne-text-secondary font-light leading-relaxed">
              <p>
                In an era where personal notes and intellectual output are increasingly held hostage by proprietary cloud
                databases and subscription paywalls, ln(e) takes an uncompromising stance:
              </p>
              <p className="font-serif italic text-xl text-lne-text">
                If the company disappears tomorrow, your notes must remain 100% readable and editable with any standard text editor.
              </p>
              <p>
                No hidden binary schemas. No mandatory sync accounts. No forced telemetry. Your filesystem is your database.
              </p>
            </div>

            {/* GitHub Callout Bar */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded bg-lne-surface hover:bg-lne-elevated border border-lne-border hover:border-lne-border-strong text-xs font-mono text-lne-text transition-all"
              >
                <Github className="w-4 h-4 text-lne-accent" />
                <span>Star on GitHub (MIT License)</span>
              </a>
              <span className="text-xs font-mono text-lne-text-muted">100% Free & Open Source</span>
            </div>
          </div>

          {/* Right Column: 4 Guarantees */}
          <div className="lg:col-span-5 grid grid-cols-1 gap-4 font-mono text-xs">
            <div className="p-5 rounded-lg bg-lne-surface border border-lne-border">
              <div className="flex items-center gap-2.5 text-lne-accent font-semibold mb-1.5">
                <HardDrive className="w-4 h-4" />
                <span>1. Plain Filesystem</span>
              </div>
              <p className="text-lne-text-secondary leading-relaxed">
                Standard UTF-8 Markdown (.md) stored in regular directories on your device.
              </p>
            </div>

            <div className="p-5 rounded-lg bg-lne-surface border border-lne-border">
              <div className="flex items-center gap-2.5 text-lne-accent font-semibold mb-1.5">
                <RefreshCw className="w-4 h-4" />
                <span>2. Disposable Caches</span>
              </div>
              <p className="text-lne-text-secondary leading-relaxed">
                SQLite FTS5 BM25 search indices and graph caches can be deleted and rebuilt at will.
              </p>
            </div>

            <div className="p-5 rounded-lg bg-lne-surface border border-lne-border">
              <div className="flex items-center gap-2.5 text-lne-accent font-semibold mb-1.5">
                <Share2 className="w-4 h-4" />
                <span>3. Real Git Versioning</span>
              </div>
              <p className="text-lne-text-secondary leading-relaxed">
                Version control using standard Git repositories, compatible with GitHub, GitLab, and Gitea.
              </p>
            </div>

            <div className="p-5 rounded-lg bg-lne-surface border border-lne-border">
              <div className="flex items-center gap-2.5 text-lne-accent font-semibold mb-1.5">
                <Lock className="w-4 h-4" />
                <span>4. Offline Autonomy</span>
              </div>
              <p className="text-lne-text-secondary leading-relaxed">
                Zero network dependency for editing, mathematical rendering, diagramming, or searching.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
