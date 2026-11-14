export const SAMPLE_WORKSPACE_FILES: Record<string, string> = {
  '/Getting Started.md': `---
title: Getting Started with ln(e)
tags:
  - guide
  - lne
aliases:
  - Welcome
---

# Getting Started with ln(e)

> [!NOTE]
> **ln(e)** (pronounced *L-N-E*) is an open-source, local-first technical knowledge and developer workspace.

## Core Philosophies

1. **Your files belong to you.** The filesystem is the single source of truth.
2. **First-class technical documentation.** Native $\\LaTeX$, Mermaid, and syntax highlighting.
3. **Developer-native.** Integrated Git and terminal operations.

## Interactive Capabilities

Try interacting with this document:
- **Math:** Inline formulas like $\\ln(e)=1$ or complex matrices.
- **Wikilinks:** Click [[Computer Science/Operating Systems|Operating Systems]] or [[Mathematics/Information Theory & Entropy|Information Theory]].
- **Tags:** Filter by #guide or #systems.
- **Diagrams:** Rendered directly below.

\`\`\`mermaid
flowchart LR
    A["Raw Markdown (.md)"] --> B["AST Parser"]
    B --> C["KaTeX Math Engine"]
    B --> D["Mermaid Generator"]
    B --> E["Knowledge Graph"]
    C --> F["Live Canvas"]
    D --> F
    E --> F
\`\`\`

## Code Blocks & Syntax Highlighting

\`\`\`typescript
interface WorkspaceConfig {
  name: string;
  localFirst: boolean;
  crdtCollaboration: boolean;
}

export const lne: WorkspaceConfig = {
  name: "ln(e)",
  localFirst: true,
  crdtCollaboration: true,
};
\`\`\`
`,

  '/Computer Science/Operating Systems.md': `---
title: Operating Systems Architecture
tags:
  - systems
  - cs/os
  - concurrency
aliases:
  - OS Architecture
---

# Operating Systems Architecture

Operating systems manage hardware resources and provide abstract virtual machines for processes.

## Process States and Transitions

\`\`\`mermaid
stateDiagram-v2
    [*] --> New
    New --> Ready: Admitted
    Ready --> Running: Scheduler Dispatch
    Running --> Ready: Interrupt / Quantum Expired
    Running --> Waiting: I/O or Event Wait
    Waiting --> Ready: I/O or Event Completion
    Running --> Terminated: Exit
    Terminated --> [*]
\`\`\`

## Deadlock Characterization

According to Coffman, a deadlock occurs if and only if all four conditions hold simultaneously:

1. **Mutual Exclusion:** At least one resource is held in a non-shareable mode.
2. **Hold and Wait:** A process is holding resources and waiting for additional ones.
3. **No Preemption:** Resources cannot be forcibly taken from a process.
4. **Circular Wait:** A closed chain of processes exists such that each waits for a resource held by the next.

> [!WARNING]
> Deadlocks in mission-critical systems can cause complete service starvation.
> See [[Distributed Systems/Consensus Protocols|Consensus Protocols]] for distributed locking.

### Banker's Algorithm Matrix Equations

Let $m$ be the number of resource types and $n$ be the number of processes:

$$ \\text{Need}[i, j] = \\text{Max}[i, j] - \\text{Allocation}[i, j] $$

A state is safe if there exists a sequence $\\langle P_1, P_2, \\dots, P_n \\rangle$ such that for each $P_i$:

$$ \\text{Need}_i \\le \\text{Available} + \\sum_{k=1}^{i-1} \\text{Allocation}_k $$

Referenced by [[Getting Started]].
`,

  '/Mathematics/Information Theory & Entropy.md': `---
title: Information Theory & Entropy
tags:
  - math
  - information-theory
  - probability
aliases:
  - Shannon Entropy
---

# Information Theory & Entropy

Introduced by Claude Shannon in 1948, information theory quantifies the storage, communication, and processing of digital information.

## Shannon Entropy

For a discrete random variable $X$ with alphabet $\\mathcal{X}$ and probability mass function $P(X)$:

$$ H(X) = -\\sum_{x \\in \\mathcal{X}} P(x) \\log_2 P(x) $$

When $P(x) = 0$, we define $0 \\log_2 0 = 0$, consistent with $\\lim_{p \\to 0^+} p \\log_2 p = 0$.

### Channel Capacity Diagram

\`\`\`mermaid
flowchart LR
    Source["Information Source"] --> Transmit["Transmitter (Encoder)"]
    Transmit --> Channel["Noisy Channel"]
    Noise["Noise Source"] -.-> Channel
    Channel --> Receiver["Receiver (Decoder)"]
    Receiver --> Destination["Destination"]
\`\`\`

## Properties of Entropy

- **Non-negativity:** $H(X) \\ge 0$
- **Upper Bound:** $H(X) \\le \\log_2 |\\mathcal{X}|$, with equality if and only if $X$ is uniformly distributed.
- **Joint Entropy:**
  $$ H(X, Y) = -\\sum_{x, y} P(x, y) \\log_2 P(x, y) $$
- **Conditional Entropy Chain Rule:**
  $$ H(X, Y) = H(X) + H(Y|X) $$

Connected to [[Computer Science/Operating Systems]].
`,

  '/Distributed Systems/Consensus Protocols.md': `---
title: Consensus Protocols in Distributed Systems
tags:
  - distributed-systems
  - systems
  - consensus
aliases:
  - Raft & Paxos
---

# Consensus Protocols in Distributed Systems

Consensus is the fundamental problem of getting a set of nodes to agree on a state value or log sequence despite network partitions and crashes.

## The FLP Impossibility Theorem

Fischer, Lynch, and Paterson (1985) proved:

> [!IMPORTANT]
> In an asynchronous network, no deterministic consensus protocol can guarantee safety and liveness in the presence of even a single unannounced fail-stop process failure.

## Raft State Machine Replication

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor Client
    participant Leader
    participant Follower1
    participant Follower2

    Client->>Leader: WriteCommand(v=42)
    Leader->>Leader: Append to local log
    par Replicate to Followers
        Leader->>Follower1: AppendEntries RPC
        Leader->>Follower2: AppendEntries RPC
    end
    Follower1-->>Leader: Success(MatchIndex)
    Follower2-->>Leader: Success(MatchIndex)
    Leader->>Leader: Commit Index Advances
    Leader-->>Client: SuccessAck
\`\`\`

## Quorum Sizing

For a cluster of $N$ nodes tolerating $f$ crash failures:

$$ N \\ge 2f + 1 $$

With $N=5$, the system tolerates $f=2$ simultaneous node crashes while maintaining quorum size:

$$ Q = \\left\\lfloor \\frac{N}{2} \\right\\rfloor + 1 = 3 $$

See also [[Computer Science/Operating Systems]] and [[Mathematics/Information Theory & Entropy]].
`,

  '/Architecture Diagram.lnecanvas': JSON.stringify({
    version: 1,
    metadata: {
      title: 'Architecture Diagram',
      created: 1700000000000,
      modified: 1700000000000,
      generator: 'ln(e) Canvas'
    },
    elements: [
      {
        id: 'rect-ast',
        type: 'rectangle',
        x: 100,
        y: 140,
        width: 200,
        height: 100,
        rotation: 0,
        zIndex: 0,
        isLocked: false,
        groupIds: [],
        style: {
          strokeColor: '#171717',
          fillColor: '#F5ECCC',
          strokeWidth: 2,
          strokeStyle: 'solid',
          opacity: 1
        },
        cornerRadius: 16
      },
      {
        id: 'text-ast',
        type: 'text',
        x: 130,
        y: 180,
        width: 140,
        height: 30,
        rotation: 0,
        zIndex: 1,
        isLocked: false,
        groupIds: [],
        style: {
          strokeColor: '#171717',
          fillColor: 'none',
          strokeWidth: 1,
          strokeStyle: 'solid',
          opacity: 1
        },
        text: 'AST Pipeline',
        fontSize: 18,
        fontFamily: 'Manrope, system-ui, sans-serif',
        textAlign: 'center',
        lineHeight: 1.4
      },
      {
        id: 'rect-renderer',
        type: 'rectangle',
        x: 420,
        y: 140,
        width: 220,
        height: 100,
        rotation: 0,
        zIndex: 2,
        isLocked: false,
        groupIds: [],
        style: {
          strokeColor: '#171717',
          fillColor: '#B6DD91',
          strokeWidth: 2,
          strokeStyle: 'solid',
          opacity: 1
        },
        cornerRadius: 16
      },
      {
        id: 'text-renderer',
        type: 'text',
        x: 450,
        y: 180,
        width: 160,
        height: 30,
        rotation: 0,
        zIndex: 3,
        isLocked: false,
        groupIds: [],
        style: {
          strokeColor: '#171717',
          fillColor: 'none',
          strokeWidth: 1,
          strokeStyle: 'solid',
          opacity: 1
        },
        text: 'Canvas 2D Engine',
        fontSize: 18,
        fontFamily: 'Manrope, system-ui, sans-serif',
        textAlign: 'center',
        lineHeight: 1.4
      },
      {
        id: 'line-connect',
        type: 'line',
        x: 300,
        y: 190,
        width: 120,
        height: 0,
        rotation: 0,
        zIndex: 4,
        isLocked: false,
        groupIds: [],
        style: {
          strokeColor: '#FF5B18',
          fillColor: 'none',
          strokeWidth: 3,
          strokeStyle: 'solid',
          opacity: 1
        },
        points: [
          { x: 0, y: 0 },
          { x: 120, y: 0 }
        ],
        startBinding: null,
        endBinding: null,
        arrowEnd: true
      },
      {
        id: 'ellipse-state',
        type: 'ellipse',
        x: 270,
        y: 320,
        width: 180,
        height: 100,
        rotation: 0,
        zIndex: 5,
        isLocked: false,
        groupIds: [],
        style: {
          strokeColor: '#171717',
          fillColor: '#FFCA08',
          strokeWidth: 2,
          strokeStyle: 'solid',
          opacity: 1
        }
      },
      {
        id: 'text-state',
        type: 'text',
        x: 300,
        y: 358,
        width: 120,
        height: 30,
        rotation: 0,
        zIndex: 6,
        isLocked: false,
        groupIds: [],
        style: {
          strokeColor: '#171717',
          fillColor: 'none',
          strokeWidth: 1,
          strokeStyle: 'solid',
          opacity: 1
        },
        text: 'Scene Graph',
        fontSize: 16,
        fontFamily: 'Manrope, system-ui, sans-serif',
        textAlign: 'center',
        lineHeight: 1.4
      }
    ]
  }, null, 2)
};
