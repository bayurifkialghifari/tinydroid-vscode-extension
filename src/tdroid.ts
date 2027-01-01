import * as cp from 'child_process';
import * as vscode from 'vscode';

export interface DoctorReport {
  os: string;
  arch: string;
  project_root: string;
  project_kind: 'gradle' | 'capacitor' | 'react_native' | 'flutter' | 'unknown';
  adb_port: number;
  ready_for_build: boolean;
  ready_for_device: boolean;
  warnings: string[];
  recommendations: string[];
  env: {
    java_home: string | null;
    android_home: string | null;
    adb: string | null;
    aapt2: string | null;
    tinydroid: string | null;
    gradle_wrapper: string | null;
    flutter: string | null;
    node: string | null;
    npm: string | null;
    npx: string | null;
  };
}

export interface DeviceStatus {
  adb_target: string;
  adb_available: boolean;
  connected: boolean;
  state: string;
  tinydroid_binary: string | null;
  screen_size: string | null;
  focused_app: string | null;
}

export function getConfig() {
  const cfg = vscode.workspace.getConfiguration('tinydroid');
  return {
    command: cfg.get<string>('command', 'tdroid'),
    adbPort: cfg.get<number>('adbPort', 5555),
    variant: cfg.get<string>('variant', 'debug'),
    autoRefreshSeconds: cfg.get<number>('autoRefreshSeconds', 15),
  };
}

export function getProjectRoot(): string {
  const folders = vscode.workspace.workspaceFolders;
  if (folders && folders.length > 0) {
    return folders[0].uri.fsPath;
  }
  return process.cwd();
}

export function runTdroidJson<T>(args: string[]): Promise<T> {
  const { command, adbPort } = getConfig();
  const root = getProjectRoot();
  const fullArgs = ['--project-root', root, '--json', ...args];
  const env = { ...process.env, TINYDROID_ADB_PORT: String(adbPort) };

  return new Promise((resolve, reject) => {
    cp.execFile(
      command,
      fullArgs,
      { env, maxBuffer: 10 * 1024 * 1024, windowsHide: true },
      (err, stdout, stderr) => {
        if (err) {
          const msg = stderr?.trim() || stdout?.trim() || err.message;
          reject(new Error(msg));
          return;
        }
        try {
          resolve(JSON.parse(stdout) as T);
        } catch (parseErr) {
          reject(new Error(`Invalid JSON from tdroid: ${String(parseErr)}\n${stdout}`));
        }
      }
    );
  });
}

let sharedTerminal: vscode.Terminal | undefined;

export function runInTerminal(name: string, args: string[], reuse = false): vscode.Terminal {
  const { command, adbPort } = getConfig();
  const root = getProjectRoot();

  const quoteArg = (a: string) => (/\s/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a);
  const fullArgs = ['--project-root', root, ...args];
  const cmdText = [quoteArg(command), ...fullArgs.map(quoteArg)].join(' ');

  let term: vscode.Terminal;
  if (reuse && sharedTerminal && sharedTerminal.exitStatus === undefined) {
    term = sharedTerminal;
  } else {
    term = vscode.window.createTerminal({
      name,
      cwd: root,
      env: { TINYDROID_ADB_PORT: String(adbPort) },
    });
    if (reuse) {
      sharedTerminal = term;
    }
  }

  term.show(true);
  term.sendText(cmdText, true);
  return term;
}
