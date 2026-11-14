import { SceneGraph } from '../scene/scene-graph.js';

export interface ICommand {
  readonly id: string;
  readonly description: string;
  execute(scene: SceneGraph): void;
  undo(scene: SceneGraph): void;
}
