import React from 'react';
import { WebsiteNav } from './WebsiteNav.js';
import { HeroSection } from './HeroSection.js';
import { PhilosophySection } from './PhilosophySection.js';
import { ProgressionSection } from './ProgressionSection.js';
import { WorkspaceShowcaseSection } from './WorkspaceShowcaseSection.js';
import { ArchitectureSection } from './ArchitectureSection.js';
import { UseCasesSection } from './UseCasesSection.js';
import { OwnershipSection } from './OwnershipSection.js';
import { ClosingSection } from './ClosingSection.js';
import { WebsiteFooter } from './WebsiteFooter.js';

interface WebsiteViewProps {
  onLaunchWorkspace: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const WebsiteView: React.FC<WebsiteViewProps> = ({
  onLaunchWorkspace,
  theme,
  onToggleTheme,
}) => {
  return (
    <div className="min-h-screen w-full bg-lne-paper text-lne-text font-sans selection:bg-lne-accent/20 selection:text-lne-accent flex flex-col transition-colors duration-200">
      {/* Sticky Header Nav */}
      <WebsiteNav
        onLaunchWorkspace={onLaunchWorkspace}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      {/* Main Content Sections */}
      <main className="flex-1 flex flex-col">
        {/* 01. Hero */}
        <HeroSection onLaunchWorkspace={onLaunchWorkspace} />

        {/* 02. Philosophy */}
        <PhilosophySection />

        {/* 03. Progression: Ideas Take Shape */}
        <ProgressionSection />

        {/* 04. Meet the Workspace */}
        <WorkspaceShowcaseSection onLaunchWorkspace={onLaunchWorkspace} />

        {/* 05. Powerful Underneath (Architecture) */}
        <ArchitectureSection />

        {/* 06. Applications & Use Cases */}
        <UseCasesSection />

        {/* 07. Ownership & Open Source */}
        <OwnershipSection />

        {/* 08. Closing Climax */}
        <ClosingSection onLaunchWorkspace={onLaunchWorkspace} />
      </main>

      {/* Editorial Footer */}
      <WebsiteFooter />
    </div>
  );
};
