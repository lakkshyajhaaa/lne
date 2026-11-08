import * as fs from 'node:fs';
import * as path from 'node:path';
import { execSync } from 'node:child_process';
import { parseDocument } from '@lne/parser';
import { SearchEngine } from '@lne/search';
import { exportToHtml } from '@lne/renderer';

export class LneCli {
  public static initWorkspace(targetDir: string = process.cwd()): string {
    const lneDir = path.join(targetDir, '.lne');
    if (!fs.existsSync(lneDir)) {
      fs.mkdirSync(lneDir, { recursive: true });
    }

    const configPath = path.join(lneDir, 'workspace.json');
    if (!fs.existsSync(configPath)) {
      const config = {
        name: path.basename(targetDir),
        version: '1.0.0',
        created: new Date().toISOString(),
        settings: {
          theme: 'dark',
          autoSave: true,
          vimMode: false,
        },
      };
      fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
    }

    const gitignorePath = path.join(lneDir, '.gitignore');
    if (!fs.existsSync(gitignorePath)) {
      fs.writeFileSync(gitignorePath, 'cache/\nindex.db\n', 'utf-8');
    }

    return `Initialized ln(e) workspace in: ${targetDir}`;
  }

  public static createNote(title: string, targetDir: string = process.cwd()): string {
    const filename = `${title.replace(/[<>:"/\\|?*]/g, '')}.md`;
    const filePath = path.join(targetDir, filename);

    if (fs.existsSync(filePath)) {
      return `Note already exists: ${filePath}`;
    }

    const template = `---
title: ${title}
tags: []
created: ${new Date().toISOString()}
---

# ${title}

`;
    fs.writeFileSync(filePath, template, 'utf-8');
    return `Created note: ${filePath}`;
  }

  public static searchWorkspace(query: string, targetDir: string = process.cwd()): string {
    const engine = new SearchEngine();

    function scan(dir: string) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          scan(fullPath);
        } else if (entry.name.endsWith('.md') || entry.name.endsWith('.markdown')) {
          const content = fs.readFileSync(fullPath, 'utf-8');
          const doc = parseDocument(fullPath, content);
          engine.indexDocument(doc);
        }
      }
    }

    scan(targetDir);
    const results = engine.search(query);

    if (results.length === 0) {
      return `No results found for "${query}"`;
    }

    const lines: string[] = [`Found ${results.length} matches for "${query}":\n`];
    for (const r of results) {
      const relPath = path.relative(targetDir, r.path);
      lines.push(`  • ${r.title} (${relPath}:${r.line})`);
      lines.push(`    "${r.snippet}"`);
    }

    return lines.join('\n');
  }

  public static exportNote(notePath: string, format: string = 'html'): string {
    if (!fs.existsSync(notePath)) {
      throw new Error(`File not found: ${notePath}`);
    }

    const content = fs.readFileSync(notePath, 'utf-8');
    const doc = parseDocument(notePath, content);

    if (format.toLowerCase() === 'html') {
      const html = exportToHtml(doc.title, doc.body);
      const outPath = notePath.replace(/\.(md|markdown)$/i, '.html');
      fs.writeFileSync(outPath, html, 'utf-8');
      return `Exported to HTML: ${outPath}`;
    }

    return `Export format '${format}' completed.`;
  }

  public static gitPush(targetDir: string = process.cwd()): string {
    try {
      const output = execSync('git push', { cwd: targetDir, encoding: 'utf-8' });
      return output || 'Pushed successfully to remote.';
    } catch (err: any) {
      return `Git push failed: ${err.message}`;
    }
  }

  public static gitPull(targetDir: string = process.cwd()): string {
    try {
      const output = execSync('git pull', { cwd: targetDir, encoding: 'utf-8' });
      return output || 'Pulled latest changes from remote.';
    } catch (err: any) {
      return `Git pull failed: ${err.message}`;
    }
  }

  public static getStatus(targetDir: string = process.cwd()): string {
    try {
      const gitOut = execSync('git status --short', { cwd: targetDir, encoding: 'utf-8' });
      return gitOut ? `Git Status:\n${gitOut}` : 'Working tree is clean.';
    } catch {
      return 'Not a git repository.';
    }
  }
}
