import katex from 'katex';

export interface RenderMathOptions {
  displayMode?: boolean;
  throwOnError?: boolean;
}

export function renderMath(expression: string, displayMode: boolean = false): string {
  try {
    return katex.renderToString(expression.trim(), {
      displayMode,
      throwOnError: false,
      output: 'htmlAndMathml',
    });
  } catch (err: any) {
    return `<span class="katex-error text-red-400 bg-red-950/40 px-2 py-0.5 rounded text-xs font-mono" title="${err.message}">Math syntax error: ${expression}</span>`;
  }
}
