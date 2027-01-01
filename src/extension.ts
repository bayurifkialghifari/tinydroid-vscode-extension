import * as vscode from 'vscode';
import { TinydroidSidebarProvider } from './sidebar';
import { DeviceStatus, DoctorReport, getConfig, runInTerminal, runTdroidJson } from './tdroid';

export function activate(context: vscode.ExtensionContext) {
  const sidebar = new TinydroidSidebarProvider();
  const treeView = vscode.window.createTreeView('tinydroid.overview', {
    treeDataProvider: sidebar,
    showCollapseAll: true,
  });
  context.subscriptions.push(treeView);

  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  statusBar.command = 'tinydroid.refresh';
  statusBar.text = '$(device-mobile) Tinydroid: ...';
  statusBar.tooltip = 'Click to refresh Tinydroid status';
  statusBar.show();
  context.subscriptions.push(statusBar);

  let refreshPromise: Promise<void> | undefined;
  const refresh = (): Promise<void> => {
    if (refreshPromise) {
      return refreshPromise;
    }
    refreshPromise = (async () => {
      try {
        const [status, doctor] = await Promise.all([
          runTdroidJson<DeviceStatus>(['status']),
          runTdroidJson<DoctorReport>(['doctor']),
        ]);
        sidebar.update(status, doctor);
        if (status.connected) {
          statusBar.text = `$(device-mobile) Tinydroid: ${status.adb_target}`;
          statusBar.backgroundColor = undefined;
        } else {
          statusBar.text = '$(device-mobile) Tinydroid: offline';
          statusBar.backgroundColor = undefined;
        }
        statusBar.tooltip = `Project: ${doctor.project_kind} | State: ${status.state} | Click to refresh`;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        sidebar.update(undefined, undefined, msg);
        statusBar.text = '$(warning) Tinydroid: tdroid missing';
        statusBar.tooltip = msg;
      } finally {
        refreshPromise = undefined;
      }
    })();
    return refreshPromise;
  };

  const register = (id: string, fn: () => unknown) => {
    context.subscriptions.push(vscode.commands.registerCommand(id, fn));
  };

  register('tinydroid.refresh', refresh);
  register('tinydroid.doctor', () => runInTerminal('Tinydroid Doctor', ['doctor'], true));
  register('tinydroid.setup', () => runInTerminal('Tinydroid Setup', ['setup']));
  register('tinydroid.start', () => {
    runInTerminal('Tinydroid Device', ['start'], true);
    setTimeout(refresh, 4000);
  });
  register('tinydroid.startServe', () => {
    runInTerminal('Tinydroid Web', ['start', '--serve', '8080', '--net'], true);
    setTimeout(refresh, 4000);
  });
  register('tinydroid.stop', async () => {
    try {
      await runTdroidJson(['stop']);
      vscode.window.showInformationMessage('Tinydroid stopped and ADB disconnected.');
    } catch (err) {
      vscode.window.showErrorMessage(`Failed to stop Tinydroid: ${String(err)}`);
    } finally {
      await refresh();
    }
  });
  register('tinydroid.build', () => {
    const { variant } = getConfig();
    runInTerminal('Tinydroid Build', ['build', '--variant', variant], true);
  });
  register('tinydroid.run', () => {
    const { variant } = getConfig();
    runInTerminal('Tinydroid Run', ['run', '--variant', variant], true);
  });
  register('tinydroid.testUnit', () =>
    runInTerminal('Tinydroid Unit Tests', ['test', 'unit'], true)
  );
  register('tinydroid.testInstrumented', () =>
    runInTerminal('Tinydroid Instrumented Tests', ['test', 'instrumented'], true)
  );
  register('tinydroid.logcat', () => runInTerminal('Tinydroid Logcat', ['logcat']));
  register('tinydroid.logcatErrors', () =>
    runInTerminal('Tinydroid Logcat (Errors)', ['logcat', '--level', 'E'])
  );
  register('tinydroid.screencap', async () => {
    try {
      const res = await runTdroidJson<{ screenshot: string }>(['screencap']);
      await vscode.commands.executeCommand('vscode.open', vscode.Uri.file(res.screenshot));
    } catch (err) {
      vscode.window.showErrorMessage(`Screenshot failed: ${String(err)}`);
    }
  });
  register('tinydroid.console', () => runInTerminal('Tinydroid Console', ['console']));
  register('tinydroid.openStorage', async () => {
    try {
      await runTdroidJson(['open-storage']);
    } catch (err) {
      vscode.window.showErrorMessage(`Open storage failed: ${String(err)}`);
    }
  });
  register('tinydroid.capSync', () => runInTerminal('Capacitor Sync', ['cap-sync'], true));
  register('tinydroid.metro', () => runInTerminal('React Native Metro', ['metro']));
  register('tinydroid.flutterRun', () => runInTerminal('Flutter Run', ['flutter-run']));

  refresh();

  const { autoRefreshSeconds } = getConfig();
  if (autoRefreshSeconds > 0) {
    const timer = setInterval(refresh, autoRefreshSeconds * 1000);
    context.subscriptions.push({ dispose: () => clearInterval(timer) });
  }
}

export function deactivate() {}
