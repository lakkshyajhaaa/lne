import { CanvasElement, ElementStyle } from '../model/types.js';
import { SceneGraph } from '../scene/scene-graph.js';
import { ICommand } from './command.js';

export class AddElementsCommand implements ICommand {
  readonly id: string = `cmd_add_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  readonly description: string = 'Add elements';

  constructor(private elements: CanvasElement[]) {}

  execute(scene: SceneGraph): void {
    for (const el of this.elements) {
      scene.addElement(el);
    }
  }

  undo(scene: SceneGraph): void {
    for (const el of this.elements) {
      scene.removeElement(el.id);
    }
  }
}

export class DeleteElementsCommand implements ICommand {
  readonly id: string = `cmd_del_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  readonly description: string = 'Delete elements';

  constructor(private elements: CanvasElement[]) {}

  execute(scene: SceneGraph): void {
    for (const el of this.elements) {
      scene.removeElement(el.id);
    }
  }

  undo(scene: SceneGraph): void {
    for (const el of this.elements) {
      scene.addElement(el);
    }
  }
}

export interface TransformDelta {
  id: string;
  before: {
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
    points?: any[];
    curve?: number;
    curved?: boolean;
    label?: string;
  };
  after: {
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
    points?: any[];
    curve?: number;
    curved?: boolean;
    label?: string;
  };
}

export class TransformElementsCommand implements ICommand {
  readonly id: string = `cmd_transform_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  readonly description: string = 'Transform elements';

  constructor(private deltas: TransformDelta[]) {}

  execute(scene: SceneGraph): void {
    for (const d of this.deltas) {
      scene.updateElement(d.id, d.after as Partial<CanvasElement>);
    }
  }

  undo(scene: SceneGraph): void {
    for (const d of this.deltas) {
      scene.updateElement(d.id, d.before as Partial<CanvasElement>);
    }
  }
}

export interface StyleDelta {
  id: string;
  before: ElementStyle;
  after: ElementStyle;
}

export class StyleElementsCommand implements ICommand {
  readonly id: string = `cmd_style_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  readonly description: string = 'Change element style';

  constructor(private deltas: StyleDelta[]) {}

  execute(scene: SceneGraph): void {
    for (const d of this.deltas) {
      scene.updateElement(d.id, { style: { ...d.after } });
    }
  }

  undo(scene: SceneGraph): void {
    for (const d of this.deltas) {
      scene.updateElement(d.id, { style: { ...d.before } });
    }
  }
}

export interface ZIndexDelta {
  id: string;
  before: number;
  after: number;
}

export class ZIndexCommand implements ICommand {
  readonly id: string = `cmd_z_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  readonly description: string = 'Reorder layers';

  constructor(private deltas: ZIndexDelta[]) {}

  execute(scene: SceneGraph): void {
    for (const d of this.deltas) {
      scene.updateElement(d.id, { zIndex: d.after });
    }
  }

  undo(scene: SceneGraph): void {
    for (const d of this.deltas) {
      scene.updateElement(d.id, { zIndex: d.before });
    }
  }
}

export class BatchCommand implements ICommand {
  readonly id: string = `cmd_batch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  constructor(
    readonly description: string,
    private commands: ICommand[]
  ) {}

  execute(scene: SceneGraph): void {
    for (const cmd of this.commands) {
      cmd.execute(scene);
    }
  }

  undo(scene: SceneGraph): void {
    for (let i = this.commands.length - 1; i >= 0; i--) {
      this.commands[i].undo(scene);
    }
  }
}
