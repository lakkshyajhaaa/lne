export type PluginPermission = 'read-workspace' | 'write-workspace' | 'ui-statusbar' | 'custom-renderer' | 'fs:read' | 'fs:write';

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  permissions: PluginPermission[];
  enabled: boolean;
}

export interface CustomRenderer {
  id: string;
  pattern: RegExp;
  render: (match: string) => string;
}

export interface StatusBarItem {
  id: string;
  text: string;
  alignment: 'left' | 'right';
}

export interface PluginContext {
  manifest: PluginManifest;
  registerRenderer: (renderer: CustomRenderer) => void;
  registerStatusBarItem: (item: StatusBarItem) => void;
}

export class PluginHost {
  private plugins = new Map<string, PluginManifest>();
  private renderers: CustomRenderer[] = [];
  private statusBarItems = new Map<string, StatusBarItem>();

  constructor() {
    this.registerBuiltinPlugins();
  }

  private registerBuiltinPlugins(): void {
    // 1. Math Macros Plugin
    this.registerPlugin({
      id: 'math-macros',
      name: 'Mathematical Macros (LaTeX)',
      version: '1.0.0',
      description: 'Extends KaTeX with standard notation: \\R, \\N, \\Z, \\E[X], \\Var',
      author: 'ln(e) Core',
      permissions: ['custom-renderer'],
      enabled: true,
    });

    // 2. Reading Statistics Plugin
    this.registerPlugin({
      id: 'reading-stats',
      name: 'Document Reading Analytics',
      version: '1.0.0',
      description: 'Calculates live reading cadence, complexity score, and word density',
      author: 'ln(e) Core',
      permissions: ['ui-statusbar'],
      enabled: true,
    });

    // 3. GitHub Task Enhancer Plugin
    this.registerPlugin({
      id: 'task-enhancer',
      name: 'Interactive Task Enhancer',
      version: '1.0.0',
      description: 'Adds interactive progress bars for markdown checkboxes (- [x])',
      author: 'ln(e) Core',
      permissions: ['custom-renderer'],
      enabled: true,
    });
  }

  public registerPlugin(manifest: PluginManifest): void {
    this.plugins.set(manifest.id, manifest);
  }

  public getPlugins(): PluginManifest[] {
    return Array.from(this.plugins.values());
  }

  public togglePlugin(id: string): boolean {
    const plugin = this.plugins.get(id);
    if (!plugin) return false;

    plugin.enabled = !plugin.enabled;
    return plugin.enabled;
  }

  public isPluginEnabled(id: string): boolean {
    return this.plugins.get(id)?.enabled ?? false;
  }

  public hasPermission(id: string, permission: PluginPermission): boolean {
    const plugin = this.plugins.get(id);
    if (!plugin || !plugin.enabled) return false;
    return plugin.permissions.includes(permission);
  }

  public checkPermission(id: string, permission: PluginPermission): void {
    if (!this.hasPermission(id, permission)) {
      throw new Error(`Permission denied: plugin '${id}' does not have '${permission}' permission or is disabled.`);
    }
  }

  public getActiveRenderers(): CustomRenderer[] {
    return this.renderers;
  }

  public getStatusBarItems(): StatusBarItem[] {
    return Array.from(this.statusBarItems.values());
  }
}
