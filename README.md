# Ai

An AI chat product with three parts:

| Project | Stack | What it is |
| --- | --- | --- |
| [`ai_chat_bot/`](ai_chat_bot/) | Flutter / Dart | **Nova Chat** — a ChatGPT-style mobile chat client |
| [`nova-admin/`](nova-admin/) | React / Vite / TypeScript / Tailwind | **Nova Admin** — web console for managing the chat app |
| [`nova-server/`](nova-server/) | Node / Express | Bridge API connecting the app to the admin console |

The Flutter app talks directly to AI providers and stores chat history locally.
It reports metadata to `nova-server`, which the admin console reads and writes.
No demo data is bundled — the app and admin console start empty.

---

## Repository layout

```
.
├── ai_chat_bot/     Flutter client (Android + iOS folders included)
├── nova-admin/      Web admin panel
└── nova-server/     Express bridge API + JSON file storage
```

Each project has its own README with deeper setup notes:

- [ai_chat_bot/README.md](ai_chat_bot/README.md)
- [nova-admin/README.md](nova-admin/README.md)

---

## Nova Chat — Flutter app

### Features

- Multiple conversations with search, rename, clear, export and delete
- Token-by-token streaming replies, with stop / regenerate / copy / delete actions
- Markdown rendering, including code blocks
- Four provider backends:
  - **Pollinations** — free models, no API key required
  - **OpenRouter** — free `:free` models with a free API key
  - **Google Gemini** — free-tier API key
  - **Custom** — any OpenAI-compatible `/chat/completions` endpoint
- Live model picker plus manual model ID entry
- System prompt, temperature, max tokens and streaming toggle
- Light / dark / system themes
- Local persistence of chats, settings and keys via `shared_preferences`

### Run

```bash
cd ai_chat_bot
flutter pub get
flutter run
```

### Android release APK

```bash
flutter build apk --release --target-platform=android-arm64
# output: build/app/outputs/flutter-apk/app-arm64-v8a-release.apk
```

### Verify

```bash
flutter analyze
flutter test
dart format --output=none --set-exit-if-changed lib test
```

### Provider configuration

Open **Settings** from the app drawer.

| Provider | API key | Notes |
| --- | --- | --- |
| Pollinations | Not required | Works immediately; model list from `text.pollinations.ai/models` |
| OpenRouter | Free key | https://openrouter.ai/keys — enable “Free models only” |
| Gemini | Free key | https://aistudio.google.com/app/apikey |
| Custom | Optional | Base URL such as `https://api.example.com/v1` |

Keys are kept in local `SharedPreferences` and only sent to the selected provider.
For production, move them to secure storage such as `flutter_secure_storage`.

---

## Nova Admin — web console

### Features

- **Dashboard** — usage charts, provider share, activity feed, top models
- **Users** — search, filter, add, suspend/restore and delete accounts
- **Conversations** — browse chats, preview transcripts, archive/export/delete
- **Models & providers** — enable/disable models, add models, view provider config
- **Settings** — workspace details, AI defaults, usage limits, notifications
- Global search, toast notifications, responsive sidebar and dark mode

### Run

```bash
cd nova-admin
pnpm install
pnpm dev
```

Vite prints the local URL (usually http://localhost:5173).

### Production build

```bash
pnpm build
pnpm preview
```

Static output is written to `dist/`.

### Data

All collections in `nova-admin/src/data/store.ts` are intentionally empty — no
demo users, chats, models or usage records are bundled. The UI shows empty states
until real data is supplied. Replace the store with API calls to connect a backend.

---

## Nova Server — bridge API

```bash
cd nova-server
pnpm install
pnpm dev          # http://localhost:3001
```

The app posts to `/api/ingest` and the admin polls `/api/state`. The Flutter app
defaults to the hosted bridge URL below; a local bridge can still be selected in
Settings (`http://10.0.2.2:3001` on the emulator, or your computer's LAN address
on a device). Set `VITE_ADMIN_API` for a self-hosted admin panel if the bridge is
not on `localhost:3001`. See [nova-server/README.md](nova-server/README.md) for
the full endpoint list.

## Hosting (Render)

The current live deployment is:

- Admin console: https://nova-admin-mjat.onrender.com
- Bridge API: https://nova-server-fnzu.onrender.com
- Health check: https://nova-server-fnzu.onrender.com/api/health

A [Render Blueprint](https://render.com/docs/blueprint-spec) is included at
`render.yaml` for redeploying from scratch. It deploys both parts from this repo:

1. Push this repo to GitHub (already done).
2. In Render, choose **New → Blueprint** and select `subhranshu28-tech/Ai`.
3. Render creates `nova-server` (web service) and `nova-admin` (static site).
4. Supply `DATABASE_URL` (a Render Postgres connection string) for the web service
   when prompted; otherwise state is stored on the ephemeral local filesystem.
5. The admin build receives the server's public URL as `VITE_ADMIN_API`.

Free web services sleep after inactivity, so the first admin request after an idle
period may take a few seconds while the service wakes up. The Flutter app already
ships with the hosted bridge URL as its default, so reports from devices and
emulators appear in the live admin console.

## Notes

- Chatting itself is client-side; the bridge is only for admin reporting.
- Streaming uses Server-Sent Events (SSE); non-streaming mode is available in Settings.
- Gemini uses the `generateContent` / `streamGenerateContent` REST endpoints.
- The admin panel reads and writes all data through `nova-server`.
