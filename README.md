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
- **Tag:** push e.g. `v1.2.5` to build Mac DMG + Windows installer artifacts  

All steps run at the **repository root** (`package-lock.json`, `release/`).

CI builds **unsigned** Mac apps (`CSC_IDENTITY_AUTO_DISCOVERY=false`) and uploads **artifacts** only (no GitHub Release / `GH_TOKEN` required). To publish installers to GitHub Releases manually, use `npm run publish:github` with `GH_TOKEN` set.