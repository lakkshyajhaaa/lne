import { IFilesystemAdapter } from '@lne/fs-adapter';
import { IGitAdapter } from '@lne/git-adapter';
import { SearchEngine } from '@lne/search';
import { exportToHtml } from '@lne/renderer';
import { parseDocument } from '@lne/parser';

export interface TerminalOutputLine {
  id: string;
  type: 'input' | 'output' | 'error' | 'success' | 'info';
  text: string;
}

export interface TerminalSession {
  id: string;
  name: string;
  shell: 'lne' | 'pwsh' | 'bash' | 'cmd';
  cwd: string;
  history: string[];
  historyIndex: number;
  output: TerminalOutputLine[];
}

export class TerminalSessionManager {
  private sessions = new Map<string, TerminalSession>();
  private activeSessionId: string;

  constructor(
    private fs: IFilesystemAdapter,
    private git: IGitAdapter,
    private searchEngine: SearchEngine,
    private onOpenFile: (path: string) => Promise<void>,
    private onRefresh: () => Promise<void>
  ) {
    const defaultSession: TerminalSession = {
      id: 'session-1',
      name: 'lne-shell 1',
      shell: 'lne',
      cwd: '/',
      history: [],
      historyIndex: -1,
      output: [
        { id: '1', type: 'info', text: 'ln(e) Developer Console — Type "help" or "lne --help" for commands.' },
        { id: '2', type: 'info', text: 'Workspace mounted at: /' },
      ],
    };
    this.sessions.set(defaultSession.id, defaultSession);
    this.activeSessionId = defaultSession.id;
  }

  public setGitAdapter(git: IGitAdapter): void {
    this.git = git;
  }

  public getSessions(): TerminalSession[] {
    return Array.from(this.sessions.values());
  }

  public getActiveSession(): TerminalSession {
    return this.sessions.get(this.activeSessionId)!;
  }

  public setActiveSession(id: string): void {
    if (this.sessions.has(id)) {
      this.activeSessionId = id;
    }
  }

  public createSession(shell: 'lne' | 'pwsh' | 'bash' | 'cmd' = 'lne'): TerminalSession {
    const id = `session-${Date.now()}`;
    const count = this.sessions.size + 1;
    const session: TerminalSession = {
      id,
      name: `${shell} ${count}`,
      shell,
      cwd: '/',
      history: [],
      historyIndex: -1,
      output: [
        { id: '1', type: 'info', text: `Connected to ${shell} session.` },
      ],
    };
    this.sessions.set(id, session);
    this.activeSessionId = id;
    return session;
  }

  public closeSession(id: string): void {
    if (this.sessions.size <= 1) return; // Keep at least one
    this.sessions.delete(id);
    if (this.activeSessionId === id) {
      this.activeSessionId = this.sessions.keys().next().value!;
    }
  }

  public async executeCommand(rawCommand: string): Promise<void> {
    const session = this.getActiveSession();
    const cmd = rawCommand.trim();
    if (!cmd) return;

    // Add to history
    session.history.push(cmd);
    session.historyIndex = -1;

    // Echo input
    session.output.push({
      id: `in-${Date.now()}-${Math.random()}`,
      type: 'input',
      text: `${session.cwd} $ ${cmd}`,
    });

    const parts = cmd.split(/\s+/);
    const command = parts[0].toLowerCase();
    const args = parts.slice(1);

    const log = (text: string, type: 'output' | 'error' | 'success' | 'info' = 'output') => {
      session.output.push({
        id: `out-${Date.now()}-${Math.random()}`,
        type,
        text,
      });
    };

    try {
      if (command === 'clear') {
        session.output = [];
        return;
      }

      if (command === 'pwd') {
        log(session.cwd);
        return;
      }

      if (command === 'cd') {
        const target = args[0] || '/';
        const newPath = target.startsWith('/') ? target : `${session.cwd === '/' ? '' : session.cwd}/${target}`;
        if (await this.fs.exists(newPath)) {
          session.cwd = newPath.replace(/\/+/g, '/') || '/';
        } else {
          log(`Directory not found: ${target}`, 'error');
        }
        return;
      }

      if (command === 'ls' || command === 'dir') {
        const files = await this.fs.readDir(session.cwd);
        if (files.length === 0) {
          log('(empty directory)');
        } else {
          for (const f of files) {
            log(`  ${f.isDirectory ? '[DIR] ' : '      '} ${f.name}   ${f.isDirectory ? '' : `(${f.size} B)`}`);
          }
        }
        return;
      }

      if (command === 'cat' || command === 'type') {
        const file = args[0];
        if (!file) {
          log('Usage: cat <file>', 'error');
          return;
        }
        const fullPath = file.startsWith('/') ? file : `${session.cwd === '/' ? '' : session.cwd}/${file}`;
        if (await this.fs.exists(fullPath)) {
          const content = await this.fs.readFile(fullPath);
          log(content);
        } else {
          log(`File not found: ${file}`, 'error');
        }
        return;
      }

      // lne CLI commands
      if (command === 'lne') {
        const sub = (args[0] || '').toLowerCase();
        if (!sub || sub === '--help' || sub === '-h' || sub === 'help') {
          log('ln(e) Technical Workspace CLI:');
          log('  lne new <title>                  Create a new markdown note');
          log('  lne search <query>               Full-text and tag search');
          log('  lne export <file> [--format]     Export note to HTML');
          log('  lne push                         Push commits to Git remote');
          log('  lne pull                         Pull commits from Git remote');
          log('  lne status                       Workspace and git status');
          return;
        }

        if (sub === 'new') {
          const title = args.slice(1).join(' ').replace(/^['"]|['"]$/g, '');
          if (!title) {
            log('Usage: lne new "Operating Systems"', 'error');
            return;
          }
          const filename = `${title}.md`;
          const fullPath = session.cwd === '/' ? `/${filename}` : `${session.cwd}/${filename}`;
          const template = `---
title: ${title}
tags: []
created: ${new Date().toISOString()}
---

# ${title}

Start typing notes...
`;
          await this.fs.writeFile(fullPath, template);
          await this.onRefresh();
          await this.onOpenFile(fullPath);
          log(`Created and opened note: ${fullPath}`, 'success');
          return;
        }

        if (sub === 'search') {
          const query = args.slice(1).join(' ');
          if (!query) {
            log('Usage: lne search <query>', 'error');
            return;
          }
          const results = this.searchEngine.search(query);
          log(`Found ${results.length} result(s) for "${query}":`);
          for (const r of results) {
            log(`  • ${r.title} (${r.path}:${r.line}) - "${r.snippet}"`);
          }
          return;
        }

        if (sub === 'export') {
          const file = args[1];
          if (!file) {
            log('Usage: lne export <file.md>', 'error');
            return;
          }
          const fullPath = file.startsWith('/') ? file : `${session.cwd === '/' ? '' : session.cwd}/${file}`;
          if (!(await this.fs.exists(fullPath))) {
            log(`File not found: ${file}`, 'error');
            return;
          }
          const content = await this.fs.readFile(fullPath);
          const doc = parseDocument(fullPath, content);
          const html = exportToHtml(doc.title, doc.body);
          const outPath = fullPath.replace(/\.(md|markdown)$/i, '.html');
          await this.fs.writeFile(outPath, html);
          await this.onRefresh();
          log(`Exported standalone HTML: ${outPath}`, 'success');
          return;
        }

        if (sub === 'push') {
          const res = await this.git.push('/');
          await this.onRefresh();
          log(res.output, res.success ? 'success' : 'error');
          return;
        }

        if (sub === 'pull') {
          const res = await this.git.pull('/');
          await this.onRefresh();
          log(res.output, res.success ? 'success' : 'error');
          return;
        }

        if (sub === 'fetch') {
          if (this.git.fetch) {
            const res = await this.git.fetch('/');
            log(res.output, 'info');
          } else {
            log('Fetch not supported on active adapter.', 'info');
          }
          return;
        }

        if (sub === 'rollback') {
          const sha = args[1];
          const mode = args.includes('--hard') ? 'reset' : 'revert';
          if (!sha) {
            log('Usage: lne rollback <commit-sha> [--hard]', 'error');
            return;
          }
          if (!this.git.rollbackToCommit) {
            log('Rollback not supported on active adapter.', 'error');
            return;
          }
          const res = await this.git.rollbackToCommit('/', sha, mode);
          await this.onRefresh();
          log(res.output, 'success');
          return;
        }

        if (sub === 'status') {
          const status = await this.git.getStatus('/');
          log(`Git Branch: ${status.currentBranch} (ahead ${status.ahead}, behind ${status.behind})`);
          log(`Changed Files: ${status.files.length}`);
          return;
        }

        log(`Unknown lne command: ${sub}. Type "lne help" for options.`, 'error');
        return;
      }

      // git commands
      if (command === 'git') {
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'status') {
          const status = await this.git.getStatus('/');
          log(`On branch ${status.currentBranch}`);
          const staged = status.files.filter((f) => f.staged);
          const unstaged = status.files.filter((f) => !f.staged);
          if (staged.length > 0) {
            log('Changes to be committed:');
            for (const s of staged) log(`  (staged) ${s.status}: ${s.path}`, 'success');
          }
          if (unstaged.length > 0) {
            log('Changes not staged for commit:');
            for (const u of unstaged) log(`  (unstaged) ${u.status}: ${u.path}`, 'error');
          }
          if (staged.length === 0 && unstaged.length === 0) {
            log('nothing to commit, working tree clean');
          }
          return;
        }

        if (sub === 'diff') {
          const target = args[1];
          const diff = await this.git.getDiff('/', target);
          log(diff);
          return;
        }

        if (sub === 'log') {
          const logs = await this.git.getLog('/');
          for (const l of logs) {
            log(`commit ${l.hash}`, 'info');
            log(`Author: ${l.author} <${l.email}>`);
            log(`Date:   ${l.date}`);
            log(`    ${l.message}\n`);
          }
          return;
        }

        if (sub === 'commit') {
          const mIdx = args.indexOf('-m');
          const msg = mIdx !== -1 ? args.slice(mIdx + 1).join(' ').replace(/^['"]|['"]$/g, '') : 'update notes';
          const res = await this.git.commit('/', msg);
          await this.onRefresh();
          log(res, 'success');
          return;
        }

        if (sub === 'add' || sub === 'stage') {
          const target = args.slice(1).join(' ');
          if (!target || target === '.' || target === '-A' || target === '--all') {
            await this.git.stageAll('/');
            log('Staged all workspace changes.', 'success');
          } else {
            await this.git.stageFile('/', target);
            log(`Staged ${target}`, 'success');
          }
          return;
        }

        if (sub === 'discard' || sub === 'restore') {
          const target = args.slice(1).join(' ');
          if (!target) {
            log('Usage: git restore <file>', 'error');
            return;
          }
          if (this.git.discardFile) {
            await this.git.discardFile('/', target);
            await this.onRefresh();
            log(`Restored ${target} to last committed state.`, 'success');
          }
          return;
        }

        if (sub === 'branch') {
          if (args[1] === '-d' || args[1] === '-D') {
            const target = args[2];
            if (!target) {
              log('Usage: git branch -d <branch>', 'error');
              return;
            }
            if (this.git.deleteBranch) {
              await this.git.deleteBranch('/', target);
              log(`Deleted branch ${target}`, 'success');
            }
            return;
          }
          if (args[1]) {
            await this.git.createBranch('/', args[1]);
            log(`Created branch ${args[1]}`, 'success');
            return;
          }
          const branches = await this.git.getBranches('/');
          for (const b of branches.all) {
            log(`${b === branches.current ? '* ' : '  '}${b}`, b === branches.current ? 'success' : 'output');
          }
          return;
        }

        if (sub === 'checkout') {
          if (args[1] === '-b' && args[2]) {
            await this.git.createBranch('/', args[2]);
            await this.git.checkoutBranch('/', args[2]);
            await this.onRefresh();
            log(`Switched to new branch '${args[2]}'`, 'success');
            return;
          }
          const target = args[1];
          if (!target) {
            log('Usage: git checkout [-b] <branch>', 'error');
            return;
          }
          await this.git.checkoutBranch('/', target);
          await this.onRefresh();
          log(`Switched to branch '${target}'`, 'success');
          return;
        }

        if (sub === 'revert') {
          const sha = args[1];
          if (!sha) {
            log('Usage: git revert <commit-sha>', 'error');
            return;
          }
          if (!this.git.rollbackToCommit) {
            log('Revert not supported on active adapter.', 'error');
            return;
          }
          const res = await this.git.rollbackToCommit('/', sha, 'revert');
          await this.onRefresh();
          log(res.output, 'success');
          return;
        }

        if (sub === 'reset') {
          const sha = args.find((a) => a !== 'reset' && !a.startsWith('-'));
          if (!sha) {
            log('Usage: git reset --hard <commit-sha>', 'error');
            return;
          }
          if (!this.git.rollbackToCommit) {
            log('Reset not supported on active adapter.', 'error');
            return;
          }
          const res = await this.git.rollbackToCommit('/', sha, 'reset');
          await this.onRefresh();
          log(res.output, 'success');
          return;
        }

        if (sub === 'tag') {
          const tagName = args[1];
          if (!tagName) {
            const tags = this.git.listTags ? await this.git.listTags('/') : [];
            if (tags.length === 0) log('(no tags)');
            for (const t of tags) log(`  ${t.name} (${t.sha.slice(0, 7)})`);
            return;
          }
          if (this.git.createTagOrRelease) {
            const created = await this.git.createTagOrRelease('/', { tagName, createRelease: false });
            log(`Created tag ${created.name} @ ${created.sha.slice(0, 7)}`, 'success');
          }
          return;
        }

        if (sub === 'fetch') {
          if (this.git.fetch) {
            const res = await this.git.fetch('/');
            log(res.output, 'info');
          } else {
            log('Fetch complete.');
          }
          return;
        }

        if (sub === 'push') {
          const force = args.includes('--force') || args.includes('-f');
          const res = await this.git.push('/', 'origin', undefined, force);
          await this.onRefresh();
          log(res.output, res.success ? 'success' : 'error');
          return;
        }

        if (sub === 'pull') {
          const res = await this.git.pull('/');
          await this.onRefresh();
          log(res.output, res.success ? 'success' : 'error');
          return;
        }

        log(`Git operation "${sub}" completed.`);
        return;
      }

      if (command === 'help') {
        log('Supported Commands:');
        log('  lne <subcommand>        Execute ln(e) workspace commands');
        log('  git <subcommand>        Run Git status, diff, log, commit, push, pull');
        log('  ls, dir                 List files in current directory');
        log('  cd <dir>                Change working directory');
        log('  pwd                     Print working directory');
        log('  cat <file>              Print file contents');
        log('  clear                   Clear terminal window');
        return;
      }

      log(`Command executed: ${cmd}`);
    } catch (err: any) {
      log(`Error: ${err.message}`, 'error');
    }
  }
}
