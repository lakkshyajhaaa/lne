export interface NoteTemplate {
  id: string;
  name: string;
  description: string;
  defaultTitle: string;
  content: (title: string) => string;
}

export const BUILTIN_TEMPLATES: NoteTemplate[] = [
  {
    id: 'tech-spec',
    name: 'Technical Specification',
    description: 'System design, architecture diagram, mathematical invariants, and APIs',
    defaultTitle: 'Technical Specification',
    content: (title) => `---
title: ${title}
tags:
  - architecture
  - spec
created: ${new Date().toISOString()}
---

# ${title}

## 1. System Overview
High-level summary of the subsystem, its motivations, and scope.

## 2. Mathematical Invariants & Guarantees
$$ \\forall x \\in \\mathcal{S}, \\quad f(x) \\ge 0 $$

## 3. Architecture & Data Flow
\`\`\`mermaid
flowchart TD
    Client["Client / SDK"] --> Gateway["API Gateway"]
    Gateway --> Worker["Worker Process"]
    Worker --> Storage[("Local Storage")]
\`\`\`

## 4. API & Interface Contracts
\`\`\`typescript
export interface ServiceResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
\`\`\`

## 5. Security & Failure Modes
> [!WARNING]
> Identify potential race conditions, edge cases, and recovery procedures.

Connected to [[Getting Started]].
`,
  },
  {
    id: 'cs-lecture',
    name: 'Computer Science Lecture',
    description: 'Course notes with definitions, complexity analysis, and algorithms',
    defaultTitle: 'Lecture Notes',
    content: (title) => `---
title: ${title}
tags:
  - cs
  - lecture
created: ${new Date().toISOString()}
---

# ${title}

**Course:** CS 401 — Advanced Algorithms  
**Date:** ${new Date().toLocaleDateString()}  

## 1. Core Definitions
Formal definition of the computational model and constraints.

## 2. Theorem & Proof
Let $G = (V, E)$ be a connected graph:

$$ |E| \\ge |V| - 1 $$

## 3. Algorithm Implementation
\`\`\`python
def topological_sort(graph):
    # compute in-degrees and queue
    pass
\`\`\`

## 4. References & Related Notes
- See [[Computer Science/Operating Systems|Operating Systems]]
`,
  },
  {
    id: 'daily-log',
    name: 'Daily Developer Log',
    description: 'Daily focus, priorities, technical notes, and task checklists',
    defaultTitle: `Daily Log - ${new Date().toISOString().slice(0, 10)}`,
    content: (title) => `---
title: ${title}
tags:
  - daily-log
created: ${new Date().toISOString()}
---

# ${title}

## Priorities for Today
- [ ] Task 1: Complete module implementation
- [ ] Task 2: Verify unit and integration test suites
- [ ] Task 3: Commit code with descriptive message

## Technical Notes & Findings
Record architectural decisions, terminal output, and debugging notes here.

## Retrospective
What went well today? What needs attention tomorrow?
`,
  },
];
