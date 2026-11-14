import { SceneGraph } from '../scene/scene-graph.js';
import { ICommand } from './command.js';

export type HistoryChangeListener = (state: { canUndo: boolean; canRedo: boolean }) => void;

export class HistoryManager {
  private undoStack: ICommand[] = [];
  private redoStack: ICommand[] = [];
  private maxEntries: number = 100;
  private listeners: Set<HistoryChangeListener> = new Set();

  constructor(private scene: SceneGraph, maxEntries: number = 100) {
    this.maxEntries = maxEntries;
  }

  public execute(command: ICommand): void {
    command.execute(this.scene);
    this.undoStack.push(command);
    if (this.undoStack.length > this.maxEntries) {
      this.undoStack.shift();
    }
    // Any new action clears redo stack
    this.redoStack = [];
    this.notify();
  }

  public record(command: ICommand): void {
    // Already executed, just record onto stack
    this.undoStack.push(command);
    if (this.undoStack.length > this.maxEntries) {
      this.undoStack.shift();
    }
    this.redoStack = [];
    this.notify();
  }

  public canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  public canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  public undo(): void {
    const cmd = this.undoStack.pop();
    if (!cmd) return;

    cmd.undo(this.scene);
    this.redoStack.push(cmd);
    this.notify();
  }

  public redo(): void {
    const cmd = this.redoStack.pop();
    if (!cmd) return;

    cmd.execute(this.scene);
    this.undoStack.push(cmd);
    this.notify();
  }

  public clear(): void {
    this.undoStack = [];
    this.redoStack = [];
    this.notify();
  }

  public subscribe(listener: HistoryChangeListener): () => void {
    this.listeners.add(listener);
    listener({ canUndo: this.canUndo(), canRedo: this.canRedo() });
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    const state = { canUndo: this.canUndo(), canRedo: this.canRedo() };
    for (const l of this.listeners) {
      l(state);
    }
  }
}
