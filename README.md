# Tinydroid VS Code Extension (`tinydroid-vscode-extension`)

Lightweight Android development inside **VS Code** powered by [zhinea/tinydroid](https://github.com/zhinea/tinydroid) (~6–50 MB RAM, no VM/Hyper-V required) and the shared [`tdroid` CLI](https://github.com/bayurifkialghifari/tinydroid-zed-extension).

Supports **Native Android (Gradle Kotlin/Java)**, **Capacitor JS**, **React Native**, and **Flutter**.

## Screenshots (Live on Windows 11 ARM64)

| Tinydroid Home Screen (22 MB RAM) | Sample App via `tdroid run` (14 MB RAM) |
|---|---|
| ![Tinydroid Home Screen](docs/screenshots/tinydroid-home-arm64.png) | ![Hello Tinydroid Live](docs/screenshots/hello-tinydroid-live.png) |

## Features

- **Activity Bar Sidebar (`Tinydroid`)**: live device state, ADB target, screen size, focused app, environment checks, and framework-aware quick actions.
- **Status Bar Indicator**: shows `Tinydroid: localhost:5555` or `offline`, click to refresh.
- **One-click commands (18 total)**: Start / Start Web (`--serve 8080`) / Stop, Build APK, Run on Tinydroid, Unit & Instrumented Tests, Live Logcat, Errors-only Logcat, Screenshot (opens PNG directly in VS Code!), Console, Open Storage, Setup, Doctor.
- **Framework-aware helpers**:
  - **Capacitor JS**: `Capacitor Sync Android` (plus auto web build + `cap sync android` during `build`/`run`)
  - **React Native**: `React Native Metro (8081)` (plus auto `adb reverse tcp:8081 tcp:8081`)
  - **Flutter**: `Flutter Run (Hot Reload)` (plus auto `--target-platform android-arm64`)

## Install

### From VSIX
Download or build `tinydroid-vscode-0.1.0.vsix`, then run:

```powershell
code --install-extension tinydroid-vscode-0.1.0.vsix
```

### Prerequisites
1. Install the companion [`tdroid` CLI](https://github.com/bayurifkialghifari/tinydroid-zed-extension) (`cargo build --release --manifest-path cli/Cargo.toml`) and put it on your `PATH`, or configure `tinydroid.command` in VS Code Settings.
2. Install **Tinydroid** via `tdroid setup` (opt-in downloader with SHA256 verification) or manually from [zhinea/tinydroid Releases](https://github.com/zhinea/tinydroid/releases). *Note: Tinydroid is not bundled due to its license.*

## Development

```powershell
npm install
npm run compile
npx @vscode/vsce package --no-dependencies
```

Press **F5** in VS Code inside this folder to launch an Extension Development Host window with Tinydroid loaded.

## License

Independent tooling around Tinydroid. Tinydroid itself is governed by its own [license](https://github.com/zhinea/tinydroid#license).
