import React from 'react';
import { Database, ShieldCheck, GitBranch, Cpu, Terminal, FileCode2 } from 'lucide-react';

export const ArchitectureSection: React.FC = () => {
  const architecturalComponents = [
    {
      id: '01',
      title: 'Markdown as Single Source of Truth',
      badge: 'CommonMark Standard',
      badgeColor: 'bg-[#FFCA08] text-[#171717]',
      icon: FileCode2,
      description:
        'Documents remain ordinary .md files on your local drive. Open, edit, or grep them in ln(e), vim, VS Code, or terminal with zero proprietary containers.',
      guarantee: '100% Portable',
    },
    {
      id: '02',
      title: 'Embedded BM25 Full-Text Search',
      badge: 'SQLite FTS5',
      badgeColor: 'bg-[#B8DDE0] text-[#194C52]',
      icon: Database,
      description:
        'Term-frequency Okapi BM25 scoring with prefix matching (concurr*), exact phrase quoting, and instant disposable index rebuilds in milliseconds.',
      guarantee: '< 5ms Query Latency',
    },
    {
      id: '03',
      title: 'Unified AST & CodeMirror 6',
      badge: 'Remark Pipeline',
      badgeColor: 'bg-[#F47B58] text-white',
      icon: Cpu,
      description:
        'Incremental parsing engine protecting code fences from formula collision, extracting YAML frontmatter, resolving wikilink graphs, and building outlines in real time.',
      guarantee: 'Zero AST Collision',
    },
    {
      id: '04',
      title: 'Native Git Version Control',
      badge: 'Git Plumbing',
      badgeColor: 'bg-[#B6DD91] text-[#2E5516]',
      icon: GitBranch,
      description:
        'Stage files individually, inspect side-by-side split diffs, manage branches, and push directly to GitHub, GitLab, or local bare remotes.',
      guarantee: 'Standard Git Repos',
    },
    {
      id: '05',
      title: 'Sandboxed Plugin Architecture',
      badge: 'Capability-Based Security',
      badgeColor: 'bg-[#F5ECCC] text-[#171717]',
      icon: ShieldCheck,
      description:
        'Community extensions declare strict capability boundaries (fs:read, fs:write, ui:statusbar, renderer) enforced at runtime for total system safety.',
      guarantee: 'Sandboxed Isolation',
    },
    {
      id: '06',
      title: 'Interactive PTY & Headless CLI',
      badge: 'ConPTY / POSIX',
      badgeColor: 'bg-[#FF5B18] text-white',
      icon: Terminal,
      description:
        'Integrated terminal pane with shell persistence alongside the standalone @lne/cli (lne init, lne new, lne search, lne export) for seamless workflow scripting.',
      guarantee: 'Scriptable & Automatable',
    },
  ];

  return (
    <section id="architecture" className="w-full bg-[#F7F5F0] dark:bg-[#171717] px-6 lg:px-10 py-20 sm:py-28 border-b border-[#171717]/10 dark:border-white/10 transition-colors duration-200">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5ECCC] dark:bg-[#252522] border border-[#171717]/10 dark:border-white/10 text-xs font-semibold text-[#171717] dark:text-[#F5ECCC] mb-4">
            <span className="w-2 h-2 rounded-full bg-[#F47B58]" />
            <span>Architecture & Engine</span>
          </div>
          <h2 className="font-sans text-3xl sm:text-5xl font-extrabold text-[#171717] dark:text-[#F7F5F0] tracking-tight leading-tight">
            Engineered for longevity and speed.
          </h2>
          <p className="mt-3 text-base sm:text-lg text-[#171717]/70 dark:text-[#F7F5F0]/70 max-w-2xl font-medium">
            No proprietary databases, no vendor lock-in, and no closed sync protocols. ln(e) is designed on open standards that will remain readable decades from now.
          </p>
        </div>

        {/* 6 Architecture Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {architecturalComponents.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="group p-6 rounded-3xl bg-[#FFFFFF] dark:bg-[#20201D] border-2 border-[#171717]/10 dark:border-white/10 hover:border-[#171717] dark:hover:border-white/40 hover:-translate-y-1 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-mono font-semibold ${item.badgeColor}`}>
                      {item.badge}
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-[#F7F5F0] dark:bg-[#2A2A26] border border-[#171717]/10 dark:border-white/10 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-[#171717] dark:text-[#F7F5F0]" />
                    </div>
                  </div>

                  <h3 className="font-sans text-lg font-bold text-[#171717] dark:text-[#F7F5F0] mb-2.5">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#171717]/70 dark:text-[#F7F5F0]/70 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#171717]/10 dark:border-white/10 flex items-center justify-between text-xs font-mono">
                  <span className="text-[#171717]/50 dark:text-white/50">Guarantee</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {item.guarantee}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
