import { EditorView } from '@codemirror/view';
import { Extension } from '@codemirror/state';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';

export type EditorWidthMode = 'comfortable' | 'full';

/**
 * Custom Playful Precision HighlightStyle for ln(e)
 * Restrained, readable markdown syntax highlighting
 */
export function createLneHighlightStyle(isDark: boolean): HighlightStyle {
  return HighlightStyle.define([
    // Headings: hierarchy through size and subtle weight
    {
      tag: t.heading1,
      color: isDark ? '#ededed' : '#171717',
      fontWeight: '600',
      fontSize: '1.3em',
    },
    {
      tag: t.heading2,
      color: isDark ? '#ededed' : '#171717',
      fontWeight: '600',
      fontSize: '1.16em',
    },
    {
      tag: t.heading3,
      color: isDark ? '#ededed' : '#171717',
      fontWeight: '500',
      fontSize: '1.08em',
    },
    {
      tag: [t.heading4, t.heading5, t.heading6],
      color: isDark ? '#d4d4d8' : '#27272a',
      fontWeight: '500',
    },

    // Bold and Emphasis (no italic clutter)
    {
      tag: t.strong,
      fontWeight: '600',
      color: isDark ? '#ffffff' : '#171717',
    },
    {
      tag: t.emphasis,
      color: isDark ? '#d4d4d8' : '#525252',
    },
    {
      tag: t.strikethrough,
      textDecoration: 'line-through',
      opacity: '0.6',
    },

    // Links, URLs, and Wikilinks
    {
      tag: [t.link, t.url],
      color: isDark ? '#ffca08' : '#ff5b18',
      textDecoration: 'underline',
      textDecorationColor: isDark ? 'rgba(255, 202, 8, 0.4)' : 'rgba(255, 91, 24, 0.35)',
    },

    // Lists & List markers
    {
      tag: t.list,
      color: isDark ? '#ffca08' : '#ff5b18',
      fontWeight: '500',
    },

    // Blockquotes & Callouts
    {
      tag: t.quote,
      color: isDark ? '#a1a1a6' : '#525252',
    },

    // Code fences & Monospace text
    {
      tag: t.monospace,
      color: isDark ? '#ededed' : '#171717',
      backgroundColor: isDark ? 'rgba(237, 237, 237, 0.06)' : 'rgba(23, 23, 23, 0.05)',
      borderRadius: '4px',
      padding: '1px 4px',
    },

    // Frontmatter & Document Metadata
    {
      tag: [t.meta, t.documentMeta, t.processingInstruction],
      color: isDark ? '#85858b' : '#737373',
    },

    // Content separators (hr, ---)
    {
      tag: t.contentSeparator,
      color: isDark ? 'rgba(237, 237, 237, 0.22)' : 'rgba(23, 23, 23, 0.22)',
      fontWeight: '500',
    },

    // Syntax punctuation & brackets
    {
      tag: [t.punctuation, t.bracket, t.separator],
      color: isDark ? '#85858b' : '#737373',
    },

    // Keywords, operators, booleans
    {
      tag: [t.keyword, t.definitionKeyword, t.controlKeyword, t.bool],
      color: isDark ? '#f47b58' : '#d9460b',
      fontWeight: '500',
    },

    // Strings
    {
      tag: [t.string, t.character],
      color: isDark ? '#4cc38a' : '#16a34a',
    },

    // Numbers
    {
      tag: t.number,
      color: isDark ? '#e5b567' : '#b45309',
    },

    // Comments
    {
      tag: [t.comment, t.lineComment, t.blockComment],
      color: isDark ? '#73737a' : '#737373',
    },
  ]);
}

/**
 * Custom CodeMirror Theme supporting centered writing column,
 * aligned gutters, custom cursor, selection, and smooth line wrapping.
 */
export function createLneEditorTheme(isDark: boolean, widthMode: EditorWidthMode = 'comfortable'): Extension[] {
  const highlightStyle = createLneHighlightStyle(isDark);

  const themeConfig = EditorView.theme({
    '&': {
      height: '100%',
      fontFamily: '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
      fontSize: '14px',
      letterSpacing: '0em',
      backgroundColor: 'transparent',
      color: isDark ? '#ededed' : '#171717',
    },
    '.cm-scroller': {
      fontFamily: 'inherit',
      lineHeight: '1.75',
      overflowX: 'auto',
      display: 'flex',
      justifyContent: 'center',
    },
    '.cm-content': {
      width: '100%',
      maxWidth: widthMode === 'comfortable' ? '920px' : 'none',
      padding: '40px 24px 140px 16px',
      caretColor: isDark ? '#ffca08' : '#ff5b18',
    },
    '.cm-line': {
      padding: '0 4px',
    },
    '.cm-cursor': {
      borderLeftWidth: '2px',
      borderLeftColor: isDark ? '#ffca08' : '#ff5b18',
    },
    '.cm-selectionBackground, .cm-content ::selection': {
      backgroundColor: isDark ? 'rgba(255, 202, 8, 0.25) !important' : 'rgba(255, 202, 8, 0.3) !important',
    },
    '.cm-activeLine': {
      backgroundColor: isDark ? 'rgba(247, 245, 240, 0.03)' : 'rgba(23, 23, 23, 0.025)',
      borderRadius: '4px',
    },
    '.cm-gutters': {
      backgroundColor: 'transparent',
      borderRight: `1px solid ${isDark ? 'rgba(247, 245, 240, 0.08)' : 'rgba(23, 23, 23, 0.08)'}`,
      color: isDark ? '#8a8a85' : '#737373',
      fontFamily: 'inherit',
      fontSize: '12px',
      fontVariantNumeric: 'tabular-nums',
      paddingTop: '40px',
      paddingBottom: '140px',
      paddingRight: '12px',
      paddingLeft: '12px',
      minWidth: '44px',
      userSelect: 'none',
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'transparent',
      color: isDark ? '#ffca08' : '#ff5b18',
      fontWeight: '500',
    },
    '&.cm-focused': {
      outline: 'none',
    },
  });

  return [
    themeConfig,
    syntaxHighlighting(highlightStyle),
    EditorView.lineWrapping,
  ];
}
