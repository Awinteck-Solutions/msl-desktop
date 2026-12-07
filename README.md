# MSL Desktop

Electron + Vite client for MSL e-learning. This repository is **self-contained** (no parent monorepo paths).

## Development

```bash
npm install
npm run electron-dev    # local API at http://localhost:4001
```

Production API is the default when `VITE_API_BASE_URL` is unset (`https://backend.mslelearning.com`).

## Installers

| Command | Output |
|---------|--------|
| `npm run dist:mac` | `release/MSL-<version>-arm64.dmg` (build on macOS) |
| `npm run dist:win` | `release/*.exe` (build on Windows) |
| `npm run icons` | Regenerate `assets/mslogo.icns` / `.ico` from `assets/mslogo.png` (commit after logo changes; CI uses committed icons) |

Bump `version` in `package.json` before each release.

## GitHub Actions

Workflow: [`.github/workflows/desktop-release.yml`](.github/workflows/desktop-release.yml)

- **Manual:** Actions → *Release installers* → Run workflow  
- **Auto:** push to `main` or tag `v1.2.5`  

Artifacts: **macos-dmg**, **windows-installer** (NSIS `.exe` only in CI).

All steps run at the **repository root**. CI uses committed icons (run `npm run icons` locally only when the logo changes).

CI builds **unsigned** installers and uploads artifacts only (`EP_PUBLISH=never`, no `GH_TOKEN`). For GitHub Releases, use `npm run publish:github` locally with `GH_TOKEN` set. For a portable Windows `.exe`, use `npm run dist:win:all` locally.