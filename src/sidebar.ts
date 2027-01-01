import * as vscode from 'vscode';
import { DeviceStatus, DoctorReport } from './tdroid';

type NodeKind = 'section' | 'info' | 'action' | 'warning';

export class TinydroidTreeItem extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly kind: NodeKind,
    collapsibleState: vscode.TreeItemCollapsibleState = vscode.TreeItemCollapsibleState.None,
    options?: {
      description?: string;
      tooltip?: string;
      icon?: string;
      commandId?: string;
      children?: TinydroidTreeItem[];
    }
  ) {
    super(label, collapsibleState);
    this.description = options?.description;
    this.tooltip = options?.tooltip ?? options?.description ?? label;
    if (options?.icon) {
      this.iconPath = new vscode.ThemeIcon(options.icon);
    }
    if (options?.commandId) {
      this.command = { command: options.commandId, title: label };
    }
    this.children = options?.children;
  }

  public readonly children?: TinydroidTreeItem[];
}

export class TinydroidSidebarProvider implements vscode.TreeDataProvider<TinydroidTreeItem> {
  private _onDidChangeTreeData = new vscode.EventEmitter<TinydroidTreeItem | undefined>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private status?: DeviceStatus;
  private doctor?: DoctorReport;
  private lastError?: string;

  public update(status?: DeviceStatus, doctor?: DoctorReport, error?: string) {
    this.status = status;
    this.doctor = doctor;
    this.lastError = error;
    this._onDidChangeTreeData.fire(undefined);
  }

  getTreeItem(element: TinydroidTreeItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: TinydroidTreeItem): TinydroidTreeItem[] {
    if (element) {
      return element.children ?? [];
    }

    if (this.lastError) {
      return [
        new TinydroidTreeItem('tdroid CLI Error', 'warning', vscode.TreeItemCollapsibleState.None, {
          description: this.lastError,
          icon: 'error',
        }),
        new TinydroidTreeItem('Retry Refresh', 'action', vscode.TreeItemCollapsibleState.None, {
          icon: 'refresh',
          commandId: 'tinydroid.refresh',
        }),
      ];
    }

    const connected = this.status?.connected ?? false;
    const kind = this.doctor?.project_kind ?? 'unknown';

    const deviceChildren: TinydroidTreeItem[] = [
      new TinydroidTreeItem('State', 'info', vscode.TreeItemCollapsibleState.None, {
        description: this.status?.state ?? 'checking...',
        icon: connected ? 'pass' : 'circle-slash',
      }),
      new TinydroidTreeItem('ADB Target', 'info', vscode.TreeItemCollapsibleState.None, {
        description: this.status?.adb_target ?? 'localhost:5555',
        icon: 'plug',
      }),
    ];
    if (this.status?.screen_size) {
      deviceChildren.push(
        new TinydroidTreeItem('Screen', 'info', vscode.TreeItemCollapsibleState.None, {
          description: this.status.screen_size,
          icon: 'device-mobile',
        })
      );
    }
    if (this.status?.focused_app) {
      deviceChildren.push(
        new TinydroidTreeItem('Focused', 'info', vscode.TreeItemCollapsibleState.None, {
          description: this.status.focused_app,
          icon: 'window',
        })
      );
    }

    const actionChildren: TinydroidTreeItem[] = [
      new TinydroidTreeItem('Run on Tinydroid', 'action', vscode.TreeItemCollapsibleState.None, {
        icon: 'rocket',
        commandId: 'tinydroid.run',
      }),
      new TinydroidTreeItem('Build APK', 'action', vscode.TreeItemCollapsibleState.None, {
        icon: 'package',
        commandId: 'tinydroid.build',
      }),
      new TinydroidTreeItem(
        connected ? 'Stop Device' : 'Start Device',
        'action',
        vscode.TreeItemCollapsibleState.None,
        {
          icon: connected ? 'debug-stop' : 'play',
          commandId: connected ? 'tinydroid.stop' : 'tinydroid.start',
        }
      ),
      new TinydroidTreeItem('Start Web (--serve 8080)', 'action', vscode.TreeItemCollapsibleState.None, {
        icon: 'globe',
        commandId: 'tinydroid.startServe',
      }),
    ];

    if (kind === 'capacitor') {
      actionChildren.push(
        new TinydroidTreeItem('Capacitor Sync Android', 'action', vscode.TreeItemCollapsibleState.None, {
          icon: 'sync',
          commandId: 'tinydroid.capSync',
        })
      );
    } else if (kind === 'react_native') {
      actionChildren.push(
        new TinydroidTreeItem('Start Metro (8081)', 'action', vscode.TreeItemCollapsibleState.None, {
          icon: 'broadcast',
          commandId: 'tinydroid.metro',
        })
      );
    } else if (kind === 'flutter') {
      actionChildren.push(
        new TinydroidTreeItem('Flutter Run (Hot Reload)', 'action', vscode.TreeItemCollapsibleState.None, {
          icon: 'zap',
          commandId: 'tinydroid.flutterRun',
        })
      );
    }

    actionChildren.push(
      new TinydroidTreeItem('Run Unit Tests', 'action', vscode.TreeItemCollapsibleState.None, {
        icon: 'beaker',
        commandId: 'tinydroid.testUnit',
      }),
      new TinydroidTreeItem('Run Instrumented Tests', 'action', vscode.TreeItemCollapsibleState.None, {
        icon: 'testing-run-icon',
        commandId: 'tinydroid.testInstrumented',
      }),
      new TinydroidTreeItem('Logcat (Live)', 'action', vscode.TreeItemCollapsibleState.None, {
        icon: 'output',
        commandId: 'tinydroid.logcat',
      }),
      new TinydroidTreeItem('Screenshot', 'action', vscode.TreeItemCollapsibleState.None, {
        icon: 'device-camera',
        commandId: 'tinydroid.screencap',
      }),
      new TinydroidTreeItem('Device Console', 'action', vscode.TreeItemCollapsibleState.None, {
        icon: 'terminal',
        commandId: 'tinydroid.console',
      }),
      new TinydroidTreeItem('Open Device Storage', 'action', vscode.TreeItemCollapsibleState.None, {
        icon: 'folder-opened',
        commandId: 'tinydroid.openStorage',
      })
    );

    const envChildren: TinydroidTreeItem[] = [];
    if (this.doctor) {
      envChildren.push(
        new TinydroidTreeItem('Project Kind', 'info', vscode.TreeItemCollapsibleState.None, {
          description: this.doctor.project_kind,
          icon: 'folder',
        }),
        new TinydroidTreeItem('JDK (JAVA_HOME)', 'info', vscode.TreeItemCollapsibleState.None, {
          description: this.doctor.env.java_home ?? 'missing',
          icon: this.doctor.env.java_home ? 'check' : 'warning',
        }),
        new TinydroidTreeItem('Android SDK', 'info', vscode.TreeItemCollapsibleState.None, {
          description: this.doctor.env.android_home ?? 'missing',
          icon: this.doctor.env.android_home ? 'check' : 'warning',
        }),
        new TinydroidTreeItem('Tinydroid', 'info', vscode.TreeItemCollapsibleState.None, {
          description: this.doctor.env.tinydroid ?? 'missing (click Setup)',
          icon: this.doctor.env.tinydroid ? 'check' : 'cloud-download',
          commandId: this.doctor.env.tinydroid ? undefined : 'tinydroid.setup',
        })
      );
      for (const w of this.doctor.warnings) {
        envChildren.push(
          new TinydroidTreeItem(w, 'warning', vscode.TreeItemCollapsibleState.None, {
            icon: 'warning',
          })
        );
      }
    }

    return [
      new TinydroidTreeItem('Device', 'section', vscode.TreeItemCollapsibleState.Expanded, {
        children: deviceChildren,
      }),
      new TinydroidTreeItem('Actions', 'section', vscode.TreeItemCollapsibleState.Expanded, {
        children: actionChildren,
      }),
      new TinydroidTreeItem('Environment', 'section', vscode.TreeItemCollapsibleState.Collapsed, {
        children: envChildren,
      }),
    ];
  }
}
