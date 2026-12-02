# Contributing to Shark

Thank you for your interest in Shark. The project is in early development, and contributions that improve reliability, clarity, and user control are especially valuable.

## Where help is useful

- Web preview, project persistence, file editing, and export reliability
- AI provider adapters and model capability detection
- Android project generation, builds, emulator behavior, and diagnostics
- Accessibility, responsive design, and French / English / Arabic localization
- Regression coverage, documentation, and high-quality starter templates

## Before making a large change

For a new feature, architectural change, or provider integration, open an issue or discuss the proposal first. This helps align the work with the roadmap and avoids investing in incompatible approaches. Small bug fixes and documentation corrections can go directly into a focused pull request.

## Development setup

Use the instructions in [README.md](README.md). On Windows 11, install Node.js 22.12+ and run **demarrer-serveurs.bat**. On macOS or Linux, Node.js 20.19.x or 22.12+ is supported by the local server.

The local development server stores projects and provider settings under **server/data/**. Do not commit local data, environment files, API keys, GitHub tokens, signing keys, APKs, emulator images, or build output.

## Quality expectations

- Keep changes focused and explain the user-visible outcome in the pull request.
- For UI changes, include before/after screenshots when practical and check a narrow viewport as well as desktop.
- Add translations for new interface text in French, English, and Arabic. Preserve right-to-left layout.
- Keep provider-specific behavior inside the provider adapters. Do not introduce a default API key, silently select a vendor, or put credentials in browser code.
- For Android changes, include the JDK, SDK, Gradle, and emulator conditions used to verify the change.
- For bug fixes, include reproduction steps and the exact checks you ran. Automated coverage is still incomplete; do not describe a manual check as an automated test.
- Update the relevant docs when setup steps, behavior, or limitations change.

## Pull requests

A good pull request includes:

1. A concise problem statement and why the change is needed.
2. The smallest implementation that solves it.
3. Verification results, remaining limitations, and screenshots for visual changes.
4. Relevant documentation and localization updates.

Keep each pull request reviewable and avoid unrelated formatting changes.

## Licensing contributions

By intentionally submitting a contribution for inclusion in Shark, you agree that the contribution is made available under the project’s Apache License 2.0, subject to its terms. Contribute only work you created or are authorized to submit, and retain third-party notices and licenses.