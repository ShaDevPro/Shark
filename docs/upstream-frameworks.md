# Frameworks and upstream references integrated in Shark

Reviewed on 2026-11-30. Shallow source checkouts are kept locally at `C:/Users/SLIMCAD/Downloads/AiBuilder-upstream-repositories/` so they do not inflate Shark's distributable source tree.

| Repository | Revision reviewed | License | Decision |
| --- | --- | --- | --- |
| [vitejs/vite](https://github.com/vitejs/vite), including `packages/create-vite/template-react` | `19d86c3` | MIT | Integrated a React/Vite project target and a localized React dashboard template. Shark builds previews with its own pinned Vite toolchain and keeps source files editable and downloadable. |
| [android/compose-samples](https://github.com/android/compose-samples) | `c7a01f0` | Apache-2.0 | Reviewed the independent Compose sample projects, including JetNews, Jetcaster, Jetsnack, and Reply. Used as a UI and adaptive-layout reference; the multi-project repository is not vendored into generated apps. |
| [android/architecture-samples](https://github.com/android/architecture-samples) | `ee66e15` | Apache-2.0 | Used for Compose, ViewModel/Flow, repository, Room, and dependency-injection guidance. Its README explicitly says the repository is a sample rather than a reusable template. |
| [android/nowinandroid](https://github.com/android/nowinandroid) | `2982e63` | Apache-2.0 | Used as a reference for production architecture, modularization, and adaptive Compose. Its full source is deliberately not copied: it is a large, ongoing multi-module product app, not a compact starter. |

## Vite integration

`server/src/engine/vite-build.js` compiles trusted project inputs with Shark's own Vite/React dependencies. It does not execute a generated project's `vite.config.js`, run its npm scripts, or install project-supplied packages. The compiled output is inlined for the sandboxed preview; the project keeps its React/Vite source and dependency manifest for ZIP export. `web-vite` projects continue to use the existing web APK wrapper from the compiled HTML.

The React starter's structure follows the official Vite React template; its dashboard design is Shark-authored. `THIRD-PARTY-NOTICES.md` is included with projects created from the template.

## Android integration

Shark continues to generate installable Kotlin/Jetpack Compose projects. The Android generation guide now takes architecture, accessibility, Room, navigation, and modularization cues from the reviewed official samples. Complete upstream repositories are not copied into each generated project because their multi-module setup, build plugins, resource sets, and dependency graphs exceed Shark's compact project and local build flow.
