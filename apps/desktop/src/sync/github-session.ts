import { GitHubRepoTarget, GitHubUser } from '@lne/git-adapter';

const TOKEN_STORAGE_KEY = 'lne_github_token';
const USER_STORAGE_KEY = 'lne_github_user';
const REPO_STORAGE_KEY = 'lne_github_repo';
const OAUTH_STATE_KEY = 'lne_github_oauth_state';

export interface StoredGitHubSession {
  token: string;
  user: GitHubUser | null;
  repo: GitHubRepoTarget | null;
}

export interface GitHubOAuthRuntimeConfig {
  clientId: string | null;
  exchangeUrl: string;
  enabled: boolean;
}

export function getGitHubOAuthConfig(): GitHubOAuthRuntimeConfig {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
  const clientId = env.VITE_GITHUB_CLIENT_ID?.trim() || null;
  const exchangeUrl = env.VITE_GITHUB_OAUTH_EXCHANGE_URL?.trim() || '/api/github/oauth';
  return {
    clientId,
    exchangeUrl,
    enabled: Boolean(clientId && exchangeUrl),
  };
}

export function loadStoredGitHubSession(): StoredGitHubSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY) || localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) return null;

    const rawUser = sessionStorage.getItem(USER_STORAGE_KEY) || localStorage.getItem(USER_STORAGE_KEY);
    const rawRepo = localStorage.getItem(REPO_STORAGE_KEY) || sessionStorage.getItem(REPO_STORAGE_KEY);

    return {
      token,
      user: rawUser ? (JSON.parse(rawUser) as GitHubUser) : null,
      repo: rawRepo ? (JSON.parse(rawRepo) as GitHubRepoTarget) : null,
    };
  } catch {
    return null;
  }
}

export function saveStoredGitHubAuth(token: string, user: GitHubUser, rememberToken = false): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    if (rememberToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

export function saveStoredGitHubRepo(repo: GitHubRepoTarget | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (repo) {
      localStorage.setItem(REPO_STORAGE_KEY, JSON.stringify(repo));
    } else {
      localStorage.removeItem(REPO_STORAGE_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

export function clearStoredGitHubSession(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(USER_STORAGE_KEY);
    sessionStorage.removeItem(REPO_STORAGE_KEY);
    sessionStorage.removeItem(OAUTH_STATE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem(REPO_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function createOAuthStateToken(): string {
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  const state = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  if (typeof window !== 'undefined') {
    sessionStorage.setItem(OAUTH_STATE_KEY, state);
  }
  return state;
}

export function verifyAndConsumeOAuthState(state: string | null): boolean {
  if (typeof window === 'undefined' || !state) return false;
  const expected = sessionStorage.getItem(OAUTH_STATE_KEY);
  sessionStorage.removeItem(OAUTH_STATE_KEY);
  return Boolean(expected && expected === state);
}
