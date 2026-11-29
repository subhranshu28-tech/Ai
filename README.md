# Ai

A two-part AI chat product:

| Project | Stack | What it is |
| --- | --- | --- |
| [`ai_chat_bot/`](ai_chat_bot/) | Flutter / Dart | **Nova Chat** — a ChatGPT-style mobile chat client |
| [`nova-admin/`](nova-admin/) | React / Vite / TypeScript / Tailwind | **Nova Admin** — web console for managing the chat app |

The Flutter app talks directly to AI providers and stores chat history locally.
The admin console currently ships with empty data collections and is ready to be
wired to a backend.

---

## Repository layout

```
.
├── ai_chat_bot/     Flutter client (Android + iOS folders included)
└── nova-admin/      Web admin panel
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

## Notes

- This is a client-side Flutter app; no backend or proxy is required for chatting.
- Streaming uses Server-Sent Events (SSE); non-streaming mode is available in Settings.
- Gemini uses the `generateContent` / `streamGenerateContent` REST endpoints.
- The admin panel is frontend-only and expects a backend to provide data.
