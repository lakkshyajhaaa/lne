#!/usr/bin/env node

import { LneCli } from './commands.js';

function printHelp() {
  console.log(`
ln(e) — Open-source, local-first technical knowledge workspace
Usage: lne <command> [options]

Commands:
  init [dir]                     Initialize an ln(e) workspace
  new <title>                    Create a new markdown note with frontmatter
  search <query>                 Search workspace full-text and tags
  export <file> [--format html]  Export a note to formatted HTML
  push                           Push commits to remote Git repository
  pull                           Pull latest commits from remote Git repository
  status                         Show workspace and git repository status
  help                           Show this help menu

Version:
  0.1.0 (ln(e) = 1)
`);
}

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help' || command === '--help' || command === '-h') {
    printHelp();
    return;
  }

  try {
    switch (command) {
      case 'init': {
        const targetDir = args[1] || process.cwd();
        console.log(LneCli.initWorkspace(targetDir));
        break;
      }
      case 'new': {
        const title = args.slice(1).join(' ');
        if (!title) {
          console.error('Error: Please specify note title: lne new "Operating Systems"');
          process.exit(1);
        }
        console.log(LneCli.createNote(title));
        break;
      }
      case 'search': {
        const query = args.slice(1).join(' ');
        if (!query) {
          console.error('Error: Please specify search query: lne search "deadlock"');
          process.exit(1);
        }
        console.log(LneCli.searchWorkspace(query));
        break;
      }
      case 'export': {
        const file = args[1];
        if (!file) {
          console.error('Error: Please specify note file: lne export note.md');
          process.exit(1);
        }
        console.log(LneCli.exportNote(file, 'html'));
        break;
      }
      case 'push': {
        console.log(LneCli.gitPush());
        break;
      }
      case 'pull': {
        console.log(LneCli.gitPull());
        break;
      }
      case 'status': {
        console.log(LneCli.getStatus());
        break;
      }
      default:
        console.error(`Unknown command: ${command}`);
        printHelp();
        process.exit(1);
    }
  } catch (err: any) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}

main();
