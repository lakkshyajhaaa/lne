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
    // Headings: hierarchy through weight and subtle scale
    {
      tag: t.heading1,
      color: isDark ? '#FFFFFF' : '#171717',
      fontWeight: '800',
      fontSize: '1.32em',
    },
    {
      tag: t.heading2,
      color: isDark ? '#FFFFFF' : '#171717',
      fontWeight: '700',
      fontSize: '1.18em',
    },
    {
      tag: t.heading3,
      color: isDark ? '#F7F5F0' : '#171717',
      fontWeight: '700',
      fontSize: '1.08em',
    },
    {
      tag: [t.heading4, t.heading5, t.heading6],
      color: isDark ? '#E5E3DC' : '#2D2D2D',
      fontWeight: '600',
    },

    // Bold and Italic
    {
      tag: t.strong,
      fontWeight: '700',
      color: isDark ? '#FFFFFF' : '#111111',
    },
    {
      tag: t.emphasis,
      fontStyle: 'italic',
      color: isDark ? '#E0DDD5' : '#333333',
    },
    {
      tag: t.strikethrough,
      textDecoration: 'line-through',
      opacity: '0.6',
    },

    // Links, URLs, and Wikilinks: Precision Coral in light, Warm Yellow in dark
    {
      tag: [t.link, t.url],
      color: isDark ? '#FFCA08' : '#FF5B18',
      textDecoration: 'underline',
      textDecorationColor: isDark ? 'rgba(255, 202, 8, 0.4)' : 'rgba(255, 91, 24, 0.35)',
    },

    // Lists & List markers
    {
      tag: t.list,
      color: isDark ? '#FFCA08' : '#FF5B18',
      fontWeight: '600',
    },

    // Blockquotes & Callouts
    {
      tag: t.quote,
      color: isDark ? '#A6A6A0' : '#575752',
      fontStyle: 'italic',
    },

    // Code fences & Monospace text
    {
      tag: t.monospace,
      color: isDark ? '#B8DDE0' : '#0B5C66',
      backgroundColor: isDark ? 'rgba(184, 221, 224, 0.08)' : 'rgba(11, 92, 102, 0.05)',
      borderRadius: '3px',
      padding: '1px 3px',
    },

    // Frontmatter & Document Metadata
    {
      tag: [t.meta, t.documentMeta, t.processingInstruction],
      color: isDark ? '#7E7E78' : '#8C8C84',
    },

    // Content separators (hr, ---)
    {
      tag: t.contentSeparator,
      color: isDark ? 'rgba(247, 245, 240, 0.25)' : 'rgba(23, 23, 23, 0.25)',
      fontWeight: '600',
    },

    // Syntax punctuation & brackets
    {
      tag: [t.punctuation, t.bracket, t.separator],
      color: isDark ? '#787872' : '#999990',
    },

    // Keywords, operators, booleans
    {
      tag: [t.keyword, t.definitionKeyword, t.controlKeyword, t.bool],
      color: isDark ? '#F47B58' : '#D44000',
      fontWeight: '500',
    },

    // Strings
    {
      tag: [t.string, t.character],
      color: isDark ? '#B6DD91' : '#2D6B1D',
    },

    // Numbers
    {
      tag: t.number,
      color: isDark ? '#FFCA08' : '#B8860B',
    },

    // Comments
    {
      tag: [t.comment, t.lineComment, t.blockComment],
      color: isDark ? '#6E6E68' : '#9E9E94',
      fontStyle: 'italic',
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
      fontSize: '14.5px',
      letterSpacing: '-0.01em',
      backgroundColor: 'transparent',
      color: isDark ? '#F7F5F0' : '#171717',
    },
    '.cm-scroller': {
      fontFamily: 'inherit',
      lineHeight: '1.75',
      overflowX: 'auto',
      display: 'flex',
      justifyContent: 'center',
    },
    '.cm-content': {
      width: widthMode === 'comfortable' ? '100%' : '100%',
      maxWidth: widthMode === 'comfortable' ? '920px' : 'none',
      padding: '40px 24px 140px 16px',
      caretColor: isDark ? '#FFCA08' : '#FF5B18',
    },
    '.cm-line': {
      padding: '0 4px',
    },
    '.cm-cursor': {
      borderLeftWidth: '2.5px',
      borderLeftColor: isDark ? '#FFCA08' : '#FF5B18',
    },
    '.cm-selectionBackground, .cm-content ::selection': {
      backgroundColor: isDark ? 'rgba(255, 202, 8, 0.28) !important' : 'rgba(255, 202, 8, 0.32) !important',
    },
    '.cm-activeLine': {
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.025)' : 'rgba(23, 23, 23, 0.02)',
      borderRadius: '4px',
    },
    '.cm-gutters': {
      backgroundColor: 'transparent',
      borderRight: `1px solid ${isDark ? 'rgba(247, 245, 240, 0.07)' : 'rgba(23, 23, 23, 0.07)'}`,
      color: isDark ? 'rgba(247, 245, 240, 0.28)' : 'rgba(23, 23, 23, 0.32)',
      fontFamily: 'inherit',
      fontSize: '12px',
      paddingTop: '40px',
      paddingBottom: '140px',
      paddingRight: '14px',
      paddingLeft: '10px',
      minWidth: '42px',
      userSelect: 'none',
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'transparent',
      color: isDark ? '#FFCA08' : '#FF5B18',
      fontWeight: '700',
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
