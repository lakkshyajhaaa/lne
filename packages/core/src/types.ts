/**
 * Core type definitions for ln(e)
 */

export type ThemeMode = 'dark' | 'light';

export type EditorViewMode = 'edit' | 'preview' | 'split' | 'graph';

export interface DocumentMetadata {
  title: string;
  tags: string[];
  created?: string;
  modified?: string;
  aliases?: string[];
  customProperties?: Record<string, unknown>;
}

export interface HeadingItem {
  level: number;
  text: string;
  id: string;
}

export interface ParsedDocument {
  path: string;
  title: string;
  rawContent: string;
  frontmatter: DocumentMetadata;
  body: string;
  outlinks: string[];
  tags: string[];
  headings: HeadingItem[];
}

export interface FileNode {
  path: string;
  name: string;
  isDirectory: boolean;
  size: number;
  updatedAt: number;
  children?: FileNode[];
}

export interface WorkspaceConfig {
  id: string;
  name: string;
  path: string;
  recentFiles: string[];
  pinnedFiles: string[];
  settings: {
    theme: ThemeMode;
    autoSave: boolean;
    autoSaveIntervalMs: number;
    vimMode: boolean;
    defaultViewMode: EditorViewMode;
    fontFamily: string;
    fontSize: number;
  };
}

export interface GraphNode {
  id: string;
  label: string;
  path: string;
  type: 'note' | 'tag' | 'orphan';
  linkCount: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  type: 'wikilink' | 'tag';
}

export interface SearchMatch {
  path: string;
  title: string;
  line: number;
  snippet: string;
  score: number;
  type: 'content' | 'title' | 'tag';
}

export interface SearchQuery {
  term: string;
  tags?: string[];
  pathPrefix?: string;
}

export interface BacklinkItem {
  sourcePath: string;
  sourceTitle: string;
  contextSnippet: string;
  lineNumber: number;
}
