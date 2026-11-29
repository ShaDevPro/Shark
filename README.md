# Shark

Shark is an autonomous vibe-coding builder. Describe the result you want; the model fills in reasonable missing details and generates the project without asking a follow-up questionnaire. The workspace stores a web project as multiple HTML, CSS, and JavaScript files, shows a file tree, previews the bundled app, and exports the source as ZIP.

## Local development

The `server/` backend stores accounts and projects in local JSON files, so it requires no PostgreSQL service.

1. Install Node.js 20.16+ or 22.3+.
2. Copy `server/env.example` to `server/.env` and add your NVIDIA API key to `NVIDIA_API_KEY`.
3. Start the backend with `cd server`, `npm install`, and `npm run dev`.
4. In a second terminal from the project root, run `npx serve . -l 3000` and open `http://localhost:3000`.

During local development, `DEV_EMAIL_LINKS=true` displays a local test link in the interface; it does not send an email. This preview is disabled in production. Real email delivery uses SMTP; configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, and `FRONTEND_URL`.

The account system is implemented by Shark's backend with email and password. New accounts remain locked until the user confirms a one-time link that expires after 24 hours. No Google or social sign-in provider is used.

## AI providers

`AI_PROVIDER=nvidia` uses the NVIDIA API Catalog for development. `AI_PROVIDER=openrouter` with `OPENROUTER_API_KEY` switches to OpenRouter. Keep provider keys in backend environment files, never in frontend code. NVIDIA's free developer endpoints are intended for prototyping and can have variable availability; see [NVIDIA NIM access](https://docs.api.nvidia.com/nim/docs/product).

## Deployment backend

`backend/` is the PostgreSQL + Express API configured for Vercel. Set `DATABASE_URL`, SMTP settings, `FRONTEND_URL`, `ALLOWED_ORIGINS`, `AI_PROVIDER`, and the corresponding AI key in the deployment environment. Keep `DEV_EMAIL_LINKS=false` in production.

## Product scope

Every completed project is exported as a web source ZIP and can also be packaged as a Capacitor mobile project. Android projects can be downloaded as an unsigned APK when an Android build environment is available. iOS app creation is in development and the IPA action is shown as “Coming soon” until that capability is ready.

### Mobile build workers

The local Shark server can build Android when it runs on Node.js 22+ with Java and the Android SDK installed. The iOS build pipeline is not exposed in the product yet: IPA remains marked as coming soon while iOS app creation is in development.

For the hosted PostgreSQL/Vercel backend, run one or more dedicated build workers from `server/`. Android workers need Node.js 22+, Java, and the Android SDK. Although the worker can build iOS on macOS with Xcode, the product does not expose IPA downloads yet, so an iOS worker URL is not needed for the current release. Expose each active worker over HTTPS and set `MOBILE_BUILD_WORKER_URL`, `MOBILE_BUILD_TOKEN_SECRET` (at least 32 random bytes, shared by the API and worker), and `MOBILE_BUILD_PLATFORMS` in the backend environment. If Android workers use separate hosts, set `MOBILE_BUILD_ANDROID_WORKER_URL` to override the default URL. On each worker, set the same `MOBILE_BUILD_TOKEN_SECRET` and `BUILD_WORKER_ALLOWED_ORIGINS` to the exact frontend origins, then run `npm run start:build-worker`. The backend issues short-lived, project-specific build tickets; source code and completed packages flow directly between the browser and worker so the Vercel function does not carry large mobile artifacts.

When iOS packaging is enabled, unsigned IPA artifacts will still need an Apple signing and distribution workflow before device installation, TestFlight, or App Store delivery.

The composers accept up to five attachments with a total size of 2.7 MB. Shark extracts text from PDF, DOCX, XLSX, CSV, and common text/code files, and sends supported image formats to an image-capable model. Other file types can be attached, but their contents are not interpreted. The voice button uses the browser's speech recognition and speech synthesis; recognition support depends on the browser and may use its speech service.

The microphone button sits in the top-right of each composer. It starts a hands-free turn: Shark transcribes, sends the message, speaks the reply, then resumes listening. It uses the system's selected microphone and audio output, including a connected headset.
