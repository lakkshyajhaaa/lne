import React, { useState } from 'react';
import {
  Github,
  X,
  Lock,
  Globe,
  Plus,
  Check,
  RefreshCw,
  LogOut,
  KeyRound,
  FolderGit2,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { GitHubRepo } from '@lne/git-adapter';
import { useWorkspace } from '../context/WorkspaceContext.js';

interface GitHubModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GitHubModal: React.FC<GitHubModalProps> = ({ isOpen, onClose }) => {
  const {
    githubUser,
    githubRepos,
    connectedGitHubRepo,
    isGitHubBusy,
    githubError,
    oauthEnabled,
    connectGitHubWithToken,
    startGitHubOAuthLogin,
    refreshGitHubRepos,
    createAndConnectGitHubRepo,
    selectGitHubRepo,
    disconnectGitHub,
  } = useWorkspace();

  const [tokenInput, setTokenInput] = useState('');
  const [rememberToken, setRememberToken] = useState(false);
  const [newRepoName, setNewRepoName] = useState('lne-notes');
  const [newRepoDesc, setNewRepoDesc] = useState('ln(e) technical knowledge workspace');
  const [isPrivateRepo, setIsPrivateRepo] = useState(true);
  const [pushInitialFiles, setPushInitialFiles] = useState(true);
  const [repoFilter, setRepoFilter] = useState('');
  const [localFeedback, setLocalFeedback] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleTokenConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    setLocalError(null);
    setLocalFeedback(null);
    try {
      const user = await connectGitHubWithToken(tokenInput.trim(), rememberToken);
      setTokenInput('');
      setLocalFeedback(`Signed in as @${user.login}. Create or select a repository below.`);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'GitHub login failed');
    }
  };

  const handleCreateRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRepoName.trim()) return;
    setLocalError(null);
    setLocalFeedback(null);
    try {
      const created = await createAndConnectGitHubRepo({
        name: newRepoName.trim(),
        description: newRepoDesc.trim(),
        isPrivate: isPrivateRepo,
        initialSync: pushInitialFiles ? 'push' : 'none',
      });
      setLocalFeedback(`Created and connected ${created.fullName} (${created.defaultBranch})`);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Could not create repository');
    }
  };

  const handleSelectRepo = async (repo: GitHubRepo, syncAction: 'pull' | 'push' | 'none') => {
    setLocalError(null);
    setLocalFeedback(null);
    try {
      await selectGitHubRepo(repo, syncAction);
      setLocalFeedback(`Connected to ${repo.fullName} (${repo.defaultBranch})`);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Could not connect repository');
    }
  };

  const filteredRepos = githubRepos.filter((r) =>
    r.fullName.toLowerCase().includes(repoFilter.trim().toLowerCase())
  );

  const displayedError = localError || githubError;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[90vh] bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] rounded-2xl shadow-[0_16px_48px_rgba(0,0,0,0.18)] dark:shadow-[0_16px_48px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden text-xs">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <div className="flex items-center gap-2 text-[var(--ws-text-primary)] font-medium text-sm">
            <Github className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
            <span>GitHub sync & repository setup</span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center hover:bg-[var(--ws-raised)] text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] rounded-lg ws-transition"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4 overflow-y-auto bg-[var(--ws-surface)]">
          {displayedError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[var(--ws-negative)] flex items-start gap-2 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              <span>{displayedError}</span>
            </div>
          )}

          {localFeedback && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[var(--ws-positive)] text-xs">
              {localFeedback}
            </div>
          )}

          {!githubUser ? (
            <>
              <div className="p-3 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] text-[var(--ws-text-secondary)] leading-relaxed">
                Connect your <span className="text-[var(--ws-text-primary)] font-medium">GitHub account</span> so workspace notes sync directly to your personal repositories.
              </div>

              {/* Option 1: GitHub OAuth */}
              <div className="p-4 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[var(--ws-text-primary)] text-xs">Option 1: Sign in with GitHub (OAuth)</span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[var(--ws-text-muted)]">
                    {oauthEnabled ? 'Configured' : 'Requires OAuth env vars'}
                  </span>
                </div>
                <p className="text-xs text-[var(--ws-text-secondary)]">
                  {oauthEnabled
                    ? 'Redirects through GitHub OAuth using the stateless token-exchange endpoint.'
                    : 'Set VITE_GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to enable OAuth login.'}
                </p>
                <button
                  type="button"
                  onClick={startGitHubOAuthLogin}
                  disabled={!oauthEnabled || isGitHubBusy}
                  className="self-start h-8 flex items-center gap-2 px-3 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium ws-transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Github className="w-4 h-4" strokeWidth={1.5} />
                  <span>Sign in with GitHub</span>
                </button>
              </div>

              {/* Option 2: Personal Access Token */}
              <form
                onSubmit={handleTokenConnect}
                className="p-4 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-medium text-[var(--ws-text-primary)] text-xs flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                    Option 2: Personal access token (browser only)
                  </span>
                  <a
                    href="https://github.com/settings/tokens/new?scopes=repo&description=ln(e)+Workspace"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[var(--ws-accent)] hover:border-[var(--ws-accent)] ws-transition"
                  >
                    <span>Generate token</span>
                    <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </a>
                </div>
                <p className="text-xs text-[var(--ws-text-secondary)]">
                  Generate a token with <code className="font-mono">repo</code> scope, then paste it below.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="password"
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder="ghp_ or github_pat_"
                    className="flex-1 h-9 bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-lg px-3 text-xs text-[var(--ws-text-primary)] font-mono outline-none focus:border-[var(--ws-accent)]"
                  />
                  <button
                    type="submit"
                    disabled={isGitHubBusy || !tokenInput.trim()}
                    className="h-9 px-4 rounded-lg bg-[var(--ws-accent)] hover:bg-[var(--ws-accent-hover)] text-white dark:text-[#0f0f10] font-medium ws-transition disabled:opacity-50 shrink-0"
                  >
                    {isGitHubBusy ? 'Connecting' : 'Connect token'}
                  </button>
                </div>
                <label className="flex items-center gap-2 text-xs text-[var(--ws-text-secondary)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberToken}
                    onChange={(e) => setRememberToken(e.target.checked)}
                    className="accent-[var(--ws-accent)]"
                  />
                  <span>Remember token in this browser</span>
                </label>
              </form>
            </>
          ) : (
            <>
              <div className="p-3 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={githubUser.avatarUrl}
                    alt={githubUser.login}
                    className="w-9 h-9 rounded-lg border border-[var(--ws-border)] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-medium text-[var(--ws-text-primary)] text-xs truncate">
                      {githubUser.name || githubUser.login}{' '}
                      <span className="font-mono text-[var(--ws-text-muted)]">@{githubUser.login}</span>
                    </div>
                    <div className="text-[11px] font-mono text-[var(--ws-text-secondary)] truncate">
                      {connectedGitHubRepo
                        ? `${connectedGitHubRepo.owner}/${connectedGitHubRepo.repo} (${connectedGitHubRepo.branch})`
                        : 'No repository selected'}
                    </div>
                  </div>
                </div>

                <button
                  onClick={disconnectGitHub}
                  className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-[var(--ws-surface)] hover:bg-[var(--ws-raised)] border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-negative)] font-medium ws-transition shrink-0"
                >
                  <LogOut className="w-4 h-4" strokeWidth={1.5} />
                  <span>Disconnect</span>
                </button>
              </div>

              {!connectedGitHubRepo && (
                <div className="p-4 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border-strong)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-medium text-[var(--ws-text-primary)] text-xs">
                      Quick setup
                    </div>
                    <p className="text-xs text-[var(--ws-text-secondary)] mt-0.5">
                      Creates a private <code className="font-mono text-[var(--ws-accent)]">lne-notes</code> repository and pushes your workspace.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isGitHubBusy}
                    onClick={async () => {
                      setLocalError(null);
                      setLocalFeedback(null);
                      try {
                        const created = await createAndConnectGitHubRepo({
                          name: 'lne-notes',
                          description: 'ln(e) technical knowledge workspace',
                          isPrivate: true,
                          initialSync: 'push',
                        });
                        setLocalFeedback(`Created and synced ${created.fullName}`);
                      } catch (err) {
                        setLocalError(err instanceof Error ? err.message : 'Quick setup failed');
                      }
                    }}
                    className="h-8 px-3 rounded-lg bg-[var(--ws-accent)] hover:bg-[var(--ws-accent-hover)] text-white dark:text-[#0f0f10] font-medium ws-transition shrink-0 disabled:opacity-50"
                  >
                    {isGitHubBusy ? 'Setting up' : 'Create & sync'}
                  </button>
                </div>
              )}

              <form
                onSubmit={handleCreateRepo}
                className="p-4 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[var(--ws-text-primary)] text-xs flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                    Create repository
                  </span>
                  <div className="flex items-center gap-1 bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-lg p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setIsPrivateRepo(true)}
                      className={`flex items-center gap-1 px-2 py-0.5 rounded-[6px] ws-transition ${
                        isPrivateRepo
                          ? 'bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] font-medium'
                          : 'text-[var(--ws-text-secondary)]'
                      }`}
                    >
                      <Lock className="w-3 h-3" strokeWidth={1.5} />
                      <span>Private</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPrivateRepo(false)}
                      className={`flex items-center gap-1 px-2 py-0.5 rounded-[6px] ws-transition ${
                        !isPrivateRepo
                          ? 'bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] font-medium'
                          : 'text-[var(--ws-text-secondary)]'
                      }`}
                    >
                      <Globe className="w-3 h-3" strokeWidth={1.5} />
                      <span>Public</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newRepoName}
                    onChange={(e) => setNewRepoName(e.target.value)}
                    placeholder="Repository name"
                    className="h-9 bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-lg px-3 text-xs text-[var(--ws-text-primary)] font-mono outline-none focus:border-[var(--ws-accent)]"
                  />
                  <input
                    type="text"
                    value={newRepoDesc}
                    onChange={(e) => setNewRepoDesc(e.target.value)}
                    placeholder="Description (optional)"
                    className="h-9 bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-lg px-3 text-xs text-[var(--ws-text-primary)] outline-none focus:border-[var(--ws-accent)]"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="flex items-center gap-2 text-xs text-[var(--ws-text-secondary)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={pushInitialFiles}
                      onChange={(e) => setPushInitialFiles(e.target.checked)}
                      className="accent-[var(--ws-accent)]"
                    />
                    <span>Push workspace files after creation</span>
                  </label>

                  <button
                    type="submit"
                    disabled={isGitHubBusy || !newRepoName.trim()}
                    className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium ws-transition disabled:opacity-50"
                  >
                    <FolderGit2 className="w-4 h-4" strokeWidth={1.5} />
                    <span>{isGitHubBusy ? 'Creating' : 'Create & connect'}</span>
                  </button>
                </div>
              </form>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--ws-text-muted)] tabular-nums">
                    Existing repositories ({filteredRepos.length})
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={repoFilter}
                      onChange={(e) => setRepoFilter(e.target.value)}
                      placeholder="Filter repos"
                      className="h-7 bg-[var(--ws-bg)] border border-[var(--ws-border)] rounded-lg px-2.5 text-xs text-[var(--ws-text-primary)] outline-none focus:border-[var(--ws-accent)]"
                    />
                    <button
                      onClick={() => refreshGitHubRepos()}
                      disabled={isGitHubBusy}
                      className="w-7 h-7 flex items-center justify-center rounded-lg border border-[var(--ws-border)] hover:bg-[var(--ws-raised)] text-[var(--ws-text-secondary)] ws-transition"
                      title="Refresh repositories"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isGitHubBusy ? 'animate-spin' : ''}`} strokeWidth={1.5} />
                    </button>
                  </div>
                </div>

                <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                  {filteredRepos.length > 0 ? (
                    filteredRepos.map((repo) => {
                      const isConnected =
                        connectedGitHubRepo?.owner === repo.ownerLogin &&
                        connectedGitHubRepo?.repo === repo.name;
                      return (
                        <div
                          key={repo.id}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                            isConnected
                              ? 'bg-[var(--ws-raised)] border-[var(--ws-accent)]'
                              : 'bg-[var(--ws-bg)] border-[var(--ws-border)]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 font-medium text-[var(--ws-text-primary)] text-xs">
                              {repo.private ? (
                                <Lock className="w-3.5 h-3.5 text-[var(--ws-text-muted)] shrink-0" strokeWidth={1.5} />
                              ) : (
                                <Globe className="w-3.5 h-3.5 text-[var(--ws-text-muted)] shrink-0" strokeWidth={1.5} />
                              )}
                              <span className="truncate font-mono">{repo.fullName}</span>
                              <a
                                href={repo.htmlUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)]"
                                title="Open on GitHub"
                              >
                                <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                              </a>
                            </div>
                            <div className="text-[11px] font-mono text-[var(--ws-text-muted)] mt-0.5">
                              branch: {repo.defaultBranch}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => handleSelectRepo(repo, 'pull')}
                              disabled={isGitHubBusy}
                              className="h-7 px-2.5 rounded-lg bg-[var(--ws-surface)] hover:bg-[var(--ws-raised)] border border-[var(--ws-border)] text-[var(--ws-text-primary)] font-medium text-xs ws-transition"
                            >
                              Pull
                            </button>
                            <button
                              onClick={() => handleSelectRepo(repo, 'none')}
                              disabled={isGitHubBusy}
                              className="h-7 px-3 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium text-xs ws-transition"
                            >
                              {isConnected ? 'Connected' : 'Connect'}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-6 text-[var(--ws-text-muted)]">
                      No matching repositories found
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end px-6 py-4 border-t border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <button
            onClick={onClose}
            className="h-8 flex items-center gap-1.5 px-4 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium ws-transition text-xs"
          >
            <Check className="w-4 h-4" strokeWidth={1.5} />
            <span>Done</span>
          </button>
        </div>
      </div>
    </div>
  );
};
