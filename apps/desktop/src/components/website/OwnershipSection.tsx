import React from 'react';
import { HardDrive, Lock, RefreshCw, Github, ArrowUpRight, ShieldCheck } from 'lucide-react';

export const OwnershipSection: React.FC = () => {
  const guarantees = [
    {
      icon: HardDrive,
      badge: 'Local-First',
      badgeColor: 'bg-[#FFCA08] text-[#171717]',
      title: 'Local Disk Storage',
      description: 'Your notes are saved directly into your filesystem folders. No remote cloud dependency to read or write.',
    },
    {
      icon: RefreshCw,
      badge: 'Zero Lock-in',
      badgeColor: 'bg-[#F47B58] text-white',
      title: 'Standard CommonMark',
      description: 'Zero proprietary formatting. Open your vault in VS Code, Obsidian, or Neovim at any time.',
    },
    {
      icon: Lock,
      badge: 'Privacy',
      badgeColor: 'bg-[#B6DD91] text-[#2E5516]',
      title: 'Zero Tracking or Telemetry',
      description: 'No telemetry pings, no analytic scripts, and no surveillance. Your research stays strictly on your computer.',
    },
    {
      icon: ShieldCheck,
      badge: 'Open Source',
      badgeColor: 'bg-[#B8DDE0] text-[#194C52]',
      title: 'MIT Licensed',
      description: 'Auditable code, community-driven development, and permanent longevity under open source licenses.',
    },
  ];

  return (
    <section id="ownership" className="py-20 sm:py-28 border-b border-[#171717]/10 dark:border-white/10 bg-[#F7F5F0] dark:bg-[#171717] px-6 lg:px-10 transition-colors duration-200">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left: Manifesto & Star Button */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5ECCC] dark:bg-[#252522] border border-[#171717]/10 dark:border-white/10 text-xs font-semibold text-[#171717] dark:text-[#F5ECCC] mb-5">
              <span className="w-2 h-2 rounded-full bg-[#B6DD91]" />
              <span>Data Sovereignty</span>
            </div>

            <h2 className="font-sans text-3xl sm:text-5xl font-extrabold text-[#171717] dark:text-[#F7F5F0] tracking-tight leading-tight mb-6">
              Your knowledge belongs to you. <br />
              <span className="relative inline-block mt-1">
                <span>Forever portable.</span>
                <span className="absolute left-0 bottom-1 w-full h-3 bg-[#B6DD91]/60 -z-0 rounded-sm" />
              </span>
            </h2>

            <div className="space-y-4 text-base text-[#171717]/75 dark:text-[#F7F5F0]/75 leading-relaxed font-medium mb-8">
              <p>
                In an era where personal notes and intellectual output are held hostage behind subscription paywalls and proprietary cloud formats, ln(e) takes an uncompromising stance:
              </p>
              <div className="p-4 rounded-2xl bg-[#FFFFFF] dark:bg-[#20201D] border-2 border-[#171717]/10 text-sm font-semibold text-[#171717] dark:text-[#F7F5F0]">
                “If ln(e) disappears tomorrow, every note, equation, and diagram must remain 100% readable in any standard text editor.”
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-center gap-2.5 px-5 py-3 rounded-full bg-[#171717] dark:bg-[#FFCA08] text-[#F7F5F0] dark:text-[#171717] text-sm font-bold hover:scale-105 transition-all shadow-sm"
              >
                <Github className="w-4 h-4" />
                <span>Star on GitHub</span>
                <ArrowUpRight className="w-4 h-4 opacity-70 group-hover:translate-x-0.5 transition-transform" />
              </a>
              <span className="text-xs font-mono text-[#171717]/60 dark:text-white/60">
                MIT Licensed • 100% Free
              </span>
            </div>
          </div>

          {/* Right: 4 Guarantees Grid */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {guarantees.map((g) => {
              const Icon = g.icon;
              return (
                <div
                  key={g.title}
                  className="p-5 sm:p-6 rounded-3xl bg-[#FFFFFF] dark:bg-[#20201D] border-2 border-[#171717]/10 dark:border-white/10 hover:border-[#171717] dark:hover:border-white/30 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold font-sans ${g.badgeColor}`}>
                        {g.badge}
                      </span>
                      <Icon className="w-4 h-4 text-[#171717] dark:text-[#F7F5F0]" />
                    </div>
                    <h3 className="font-sans font-bold text-base text-[#171717] dark:text-[#F7F5F0] mb-2">
                      {g.title}
                    </h3>
                    <p className="text-xs text-[#171717]/70 dark:text-[#F7F5F0]/70 leading-relaxed">
                      {g.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
