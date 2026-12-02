# Shark

Shark is an autonomous vibe-coding builder. Describe the result you want; the model fills in reasonable missing details and generates the project without asking a follow-up questionnaire. The workspace stores a web project as multiple HTML, CSS, and JavaScript files, shows a file tree, previews the bundled app, and exports the source as ZIP.

## Local development

The `server/` backend stores accounts and projects in local JSON files, so it requires no PostgreSQL service.

1. Install Node.js 20.16+ or 22.3+.
2. On Windows, run `demarrer-serveurs.bat`; it installs missing dependencies, creates `server/.env` from the example, and starts the app. On first launch, Shark opens a setup assistant to check the machine, connect an AI provider, and discover its available chat models.
3. On other systems, copy `server/env.example` to `server/.env`, then run `cd server`, `npm install`, and `npm run dev`. Choose a provider and add its key through Shark’s local setup screen; a provider API is not preconfigured.
4. Open `http://localhost:3001`; the local server serves the UI and API together. If you are actively editing the root frontend files, optionally run `npx serve . -l 3000` from a second terminal and open `http://localhost:3000`.

During local development, `DEV_EMAIL_LINKS=true` displays a local test link in the interface; it does not send an email. This preview is disabled in production. Real email delivery uses SMTP; configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, and `FRONTEND_URL`.

The account system is implemented by Shark's backend with email and password. New accounts remain locked until the user confirms a one-time link that expires after 24 hours. No Google or social sign-in provider is used.

## AI providers

The local `server/` supports OpenAI, Anthropic Claude, Google Gemini, NVIDIA NIM, OpenRouter, Groq, Mistral, DeepSeek, xAI, Together AI, Fireworks AI, Cerebras, SambaNova, Perplexity, DeepInfra, Hugging Face, Ollama, LM Studio, and custom OpenAI-compatible endpoints. Model lists are discovered from the selected provider and can be refreshed by saving the local setup again. Claude and Gemini use their native streaming APIs, xAI uses its Responses API, and the other integrations use the OpenAI-compatible chat API. Provider integrations are isolated in `server/src/providers/` so another protocol or provider can be added without changing the project-generation flow.

The setup screen stores provider credentials and endpoint choices locally in `server/data/local-ai-settings.json`; you can keep a configuration for each provider and switch between them. No provider key is active by default, including keys inherited from Windows. For an intentional environment-based setup, set `SHARK_USE_ENV_AI_CONFIG=true` and provide `AI_PROVIDER` plus `AI_API_KEY` (and optionally `AI_BASE_URL`). Ollama and LM Studio can be used without a key when their local server is running; custom endpoints must provide their base URL. Keep provider keys out of frontend code. NVIDIA remains an optional provider that users can select in settings.

The separate `backend/` deployment target still has its own provider configuration; this provider registry is for the local server while local development is the current focus.

## Deployment backend

`backend/` is the PostgreSQL + Express API configured for Vercel. Set `DATABASE_URL`, SMTP settings, `FRONTEND_URL`, `ALLOWED_ORIGINS`, `AI_PROVIDER`, and the corresponding AI key in the deployment environment. Keep `DEV_EMAIL_LINKS=false` in production.

## Product scope

Shark offers two project targets: responsive web apps packaged optionally with Capacitor, and native Android apps written in Kotlin with Jetpack Compose. A native Android project includes its Gradle build, manifest, UI, ViewModel state, and repository layer; its APK download is a debug-signed APK intended for local installation. Release signing and iOS app creation remain separate future work.

Signed-in users can search and reopen projects from the translated side panel, start a new project, or permanently delete a project from the history. Deletion removes the project and its saved versions from the active backend after an irreversible confirmation.

The project workspace keeps a translated, collapsible file tree beside the preview and editor. The Web ZIP exports every saved web project file, including backend sources and assets. Native Android projects export their Gradle/Kotlin source tree as a ZIP; Compose previews run on an Android emulator or device, not in the web preview frame. When a web prompt requests an API, persistence, accounts, payments, or another server feature, Shark generates a separate `backend/` Node.js/Express service with environment examples, modular routes, setup notes, and database migrations when needed. The preview does not run that service. A Capacitor mobile ZIP keeps backend source outside `www/`; its APK contains only the mobile client and connects to a separately deployed HTTPS backend.

### Mobile build workers

On Windows, run the local Shark server from `server/` and open `http://localhost:3001`. Web-to-APK builds use Capacitor; native Android projects build their Kotlin/Gradle source. In **Configuration locale**, choose **Intégrer à Shark** to keep JDK 17, Android Platform 37, Build Tools 36.0.0, platform tools, and command-line tools in `server/data/toolchain` on this PC. The installer reuses existing tools when available, otherwise downloads verified packages and requests acceptance of Android SDK terms; it does not install an emulator. This folder is local and ignored by Git. Both APK paths use this managed toolchain first and show build progress and compiler errors. Capacitor APKs are unsigned release artifacts; native projects produce an installable debug APK. Store distribution will need a private release keystore. The iOS build pipeline remains unavailable.

See [docs/ANDROID-NATIF.md](docs/ANDROID-NATIF.md) for the native project structure, local build requirements, and debug signing notes.

For the hosted PostgreSQL/Vercel backend, run one or more dedicated build workers from `server/`. Android workers need Node.js 22+, Java, and the Android SDK. Although the worker can build iOS on macOS with Xcode, the product does not expose IPA downloads yet, so an iOS worker URL is not needed for the current release. Expose each active worker over HTTPS and set `MOBILE_BUILD_WORKER_URL`, `MOBILE_BUILD_TOKEN_SECRET` (at least 32 random bytes, shared by the API and worker), and `MOBILE_BUILD_PLATFORMS` in the backend environment. If Android workers use separate hosts, set `MOBILE_BUILD_ANDROID_WORKER_URL` to override the default URL. On each worker, set the same `MOBILE_BUILD_TOKEN_SECRET` and `BUILD_WORKER_ALLOWED_ORIGINS` to the exact frontend origins, then run `npm run start:build-worker`. The backend issues short-lived, project-specific build tickets; source code and completed packages flow directly between the browser and worker so the Vercel function does not carry large mobile artifacts.

On Windows, `demarrer-worker.bat` checks the SDK and Java, validates the shared secret, and starts the dedicated worker on port 3010. A worker running on a private PC is reachable only locally or on its LAN; a hosted Shark backend needs a public HTTPS URL supplied by a secured tunnel or a deployed worker host. The ordinary local Shark app does not need that worker URL because its own API builds APKs directly on the same PC.

When iOS packaging is enabled, unsigned IPA artifacts will still need an Apple signing and distribution workflow before device installation, TestFlight, or App Store delivery.

The composers accept up to five attachments with a total size of 2.7 MB. Shark extracts text from PDF, DOCX, XLSX, CSV, and common text/code files, and sends supported image formats to an image-capable model. Other file types can be attached, but their contents are not interpreted. The voice button uses the browser's speech recognition and speech synthesis; recognition support depends on the browser and may use its speech service.

The microphone button sits in the top-right of each composer. It starts a hands-free turn: Shark transcribes, sends the message, speaks the reply, then resumes listening. It uses the system's selected microphone and audio output, including a connected headset.

The separate dictation button is optional and appears only when the server administrator configures `SPEECH_TRANSCRIPTION_URL`, `SPEECH_TRANSCRIPTION_API_KEY`, and `SPEECH_TRANSCRIPTION_MODEL` for an OpenAI-compatible audio transcription endpoint. The recording is sent to that configured provider and the transcript is placed in the composer for review; Shark does not save the audio or transcript. Provider fees, retention, and privacy terms still apply. Without this configuration, browser speech recognition remains available where supported.

### Templates and integrations

Shark includes ten complete website templates adapted from the Apache-2.0-licensed Puter AI Builder reference repository, plus two interactive web-app starters for task management and commerce operations. The imported websites are copied into both backend packages so deployments do not need the excluded `builder-main` source tree. Each imported project contains the applicable license and third-party notices. The gallery is available from the home screen; cloning requires a signed-in Shark account.

GitHub publishing targets an existing, initialized repository and branch. Create a fine-grained personal access token limited to that repository with **Contents: Read and write**, use it for one publish, and revoke it in GitHub when it is no longer needed. Shark does not store the token. A publish creates a commit from the current project files and advances the selected branch.
