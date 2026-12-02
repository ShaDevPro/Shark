<div align="center">
  <img src="shark-logo.png" width="88" alt="Shark logo">
  <h1>Shark</h1>
  <p><strong>A local-first AI app builder for the web and Android.</strong></p>
  <p>Describe the product you want. Shark turns it into a real project you can inspect, edit, preview, build, and export.</p>
  <p>
    <a href="README.fr.md">Français</a>
    ·
    <a href="CONTRIBUTING.md">Contribute</a>
    ·
    <a href="docs/SHARK_MATURITY_ROADMAP.md">Roadmap</a>
  </p>
  <p>
    <img alt="License: Apache 2.0" src="https://img.shields.io/badge/license-Apache--2.0-2f6f9f?style=flat-square">
    <img alt="Status: early development" src="https://img.shields.io/badge/status-early%20development-d9822b?style=flat-square">
    <img alt="Node.js 20.19 or 22.12+" src="https://img.shields.io/badge/Node.js-20.19%20%7C%2022.12%2B-339933?logo=node.js&logoColor=white&style=flat-square">
  </p>
</div>

> **Project status: early development.** Shark is evolving quickly. Web and Android workflows are usable for local development, but preview, generated code, and mobile builds still need human review before production use. iOS packaging is not available yet.

## What Shark does

Shark is a local-first app-building workspace with an AI agent, a real project tree, a code view, previews, build tools, and downloadable source. The goal is to keep the generated project visible and editable throughout the process.

- **Build web apps:** generate and modify multi-file projects, inspect the file tree, preview the app, select an element for a targeted change, and export the full source as a ZIP.
- **Build native Android apps:** generate Kotlin and Jetpack Compose project structures, compile a debug APK, install it on a local Android emulator, and interact with the running app.
- **Create web backends:** generate a separate Node.js and Express backend with routes, configuration examples, and database setup where the request calls for it. Generated backend code is source code; Shark's web preview does not run or deploy that backend.
- **Choose an AI provider:** configure a provider in Shark's local settings instead of depending on a preconfigured vendor.
- **Work in your language:** the Shark interface supports French, English, and Arabic, including right-to-left layout.

## Current capabilities

| Area | Available now | Status |
| --- | --- | --- |
| Web projects | Multi-file generation and edits, preview, interactive element selection, version history, complete source ZIP | Experimental |
| Android native | Kotlin and Compose sources, Gradle project, debug APK build, local emulator controls and logs | Experimental; Windows setup required |
| Web to Android | Capacitor source export and local APK build | Experimental |
| AI providers | OpenAI, Anthropic, Gemini, xAI, NVIDIA NIM, OpenRouter, Groq, Mistral, DeepSeek, Together AI, Fireworks, Cerebras, SambaNova, Perplexity, DeepInfra, Hugging Face, Ollama, LM Studio, and custom OpenAI-compatible endpoints | Local server |
| iOS / IPA | iOS requests receive a translated “Coming soon” response | Not available |
| Hosted app publishing | Shark can publish project source to a GitHub repository; it does not provide production hosting for generated apps | Partial |

A successful build does not guarantee that an app is ready to ship. Review generated source, test the user flows, and use production credentials and signing keys only in your own release pipeline.

## Quick start

### Windows 11

1. Install Node.js **22.12 or newer**.
2. From the repository root, run **demarrer-serveurs.bat**.
3. Shark installs missing server dependencies, starts the local app, and opens **http://localhost:3001**.

The launcher opens a separate console window for Shark's server logs. Keep it open while using the app. Run **arreter-serveurs.bat** when you want to stop the local services.

### macOS or Linux

Install a supported Node.js version: **20.19.x** or **22.12+**. Then run:

    cd server
    cp env.example .env
    npm ci
    npm run dev

Open **http://localhost:3001**. The local server serves the workspace and API together.

On first launch, open **Local settings** in Shark and choose an AI provider. Add its API key there; Shark discovers the provider's available models. Ollama and LM Studio can be used without a hosted API key when their local server is running.

## AI provider configuration

The local server has adapters for the providers listed above. Anthropic, Google Gemini, and xAI use their provider-specific APIs; compatible services use the OpenAI chat-completions protocol. For providers not listed, choose **OpenAI compatible (custom)** and supply the endpoint.

Provider configuration and API keys are saved on the local Shark server in **server/data/local-ai-settings.json**. No provider or API key is enabled by default. The browser does not receive the stored API key.

Environment-based configuration is an opt-in alternative. Set **SHARK_USE_ENV_AI_CONFIG=true** in **server/.env**, then provide **AI_PROVIDER** and **AI_API_KEY**; **AI_BASE_URL** and **MODELS** are optional. Keep **server/.env** and local data out of Git.

The separate **backend/** deployment package has its own environment and provider configuration. It does not yet have the same provider coverage as the local server.

## Android development

The native Android flow is separate from the web preview. Shark generates a Gradle project with Kotlin and Compose, builds a debug APK, and can install it on its local emulator.

On Windows, **Local settings → Integrate Android tools** can prepare a managed JDK and Android SDK in **server/data/toolchain**. The current native build baseline uses JDK 17 and Android SDK Platform 37 / Build Tools 37.0.0. Accept the Android SDK terms when prompted. First-time setup can download several gigabytes. The emulator also requires Windows virtualization support, including Windows Hypervisor Platform.

Debug APKs are for development and local installation; they are not Play Store release packages. Shark does not manage a production signing key. The iOS / IPA pipeline is not available.

See [Native Android setup](docs/ANDROID-NATIF.md) and the [Android emulator notes](docs/ANDROID-EMULATOR.md).

## Architecture

- **server/public/** — browser workspace and user interface.
- **server/src/** — local Express API, project storage, generation, build and preview workflows.
- **server/src/providers/** — AI provider registry, model discovery, and protocol adapters.
- **server/src/engine/** — planning, file editing, validation, previews, and build tools.
- **server/src/emulator/** — local Android emulator and ADB integration.
- **backend/** — separate Express and PostgreSQL deployment target.

For a deeper product plan, see [the maturity roadmap](docs/SHARK_MATURITY_ROADMAP.md). The project-reference audit is in [docs/AUDIT-BUILDER-MAIN.md](docs/AUDIT-BUILDER-MAIN.md).

## Privacy and safe use

- Prompts, project context, and supported attachments are sent to the AI provider configured by the user. Review that provider's privacy, retention, and billing terms.
- Local provider credentials and project data are stored under **server/data/**. Do not expose a development server to the public internet or commit local data.
- Never commit API keys, GitHub tokens, signing keys, Android build outputs, or customer project data.
- Review generated code and dependencies before using them with real accounts, payments, or production data.

## Contributing

Contributions are welcome. Useful areas include web preview reliability, provider adapters, Android build and emulator workflows, accessibility, localization, tests, templates, and documentation.

Start with [CONTRIBUTING.md](CONTRIBUTING.md). For a substantial change, open or discuss an issue first so the approach can be agreed before implementation. Shark is currently under active development; focused bug reports and small, reviewable pull requests are especially helpful.

## License

Shark is distributed under the **Apache License 2.0**. It permits use, modification, redistribution, and commercial use, subject to the license terms. It is not a non-commercial license. See [LICENSE](LICENSE).

Adapted templates, bundled assets, fonts, and dependencies retain their own copyright notices and license terms. See the notices shipped with each component, including [template notices](server/src/templates/reference/THIRD_PARTY_NOTICES.md).

## Acknowledgements

The website starter templates include adaptations from [Puter AI Builder](https://github.com/HeyPuter/builder). Their Apache 2.0 license and third-party notices are included with the templates. Shark's architecture and native Android workflows are developed separately.

---

Copyright © 2026 SHA dev.
