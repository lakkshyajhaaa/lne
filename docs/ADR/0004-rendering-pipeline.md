# ADR 0004: Multi-Stage AST-Driven Rendering Pipeline

## Status
Accepted

## Context
Technical notes combine Markdown prose, LaTeX mathematical formulas, and declarative diagrams (Mermaid, PlantUML). Parsing and re-rendering complex diagrams and dozens of math formulas on every keystroke can cause typing lag and UI unresponsiveness.

## Decision
1. Implement a pipeline with AST extraction, block tokenization, and content hashing.
2. Math blocks (`$ ... $` and `$$ ... $$`) are parsed into dedicated AST nodes and rendered via KaTeX.
3. Code blocks with language `mermaid` are extracted into diagram containers and rendered via Mermaid's SVG renderer.
4. Block-level memoization: Rendered SVGs and KaTeX equations are cached by SHA/content-hash. When a user edits line 20, math blocks at line 100 are not re-compiled.
5. Error boundaries: Invalid LaTeX or broken Mermaid syntax produces a clean inline error badge showing the error message and line number, preventing preview crashes.

## Consequences
- 60fps typing experience in both split-pane and live-preview modes.
- Robust error handling for complex formulas and diagrams.
