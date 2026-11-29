# Nova Chat

A ChatGPT-style AI chat app built with Flutter. It supports several AI providers
(including free models), streams responses token by token, saves conversations
on the device, and lets you switch models and tweak generation settings.

## Features

- Multiple conversations with search, rename, clear, export and delete
- Streaming replies with a stop button and regenerate/copy/delete actions
- Markdown rendering for answers and code snippets
- Four provider backends:
  - **Pollinations** – free models, no API key required
  - **OpenRouter** – fetch all free `:free` models with a free API key
  - **Google Gemini** – free tier API key
  - **Custom endpoint** – any OpenAI-compatible `/chat/completions` API
- Model picker that fetches the live catalog and lets you type a custom model ID
- System prompt, temperature, max tokens, streaming toggle
- Light / dark / system theme
- Local persistence with `shared_preferences` (chats + settings + keys)

## Getting started

```bash
cd ai_chat_bot
flutter pub get
flutter run
```

Android and iOS platform folders are already included in this project.

To install an Android APK directly:

```bash
flutter build apk --release
adb install build/app/outputs/flutter-apk/app-release.apk
```

## Using the providers

Open **Settings** from the drawer:

| Provider | Key needed? | Notes |
| --- | --- | --- |
| Pollinations | No | Works immediately. Model list comes from `text.pollinations.ai/models`. |
| OpenRouter | Yes (free) | Get a key at https://openrouter.ai/keys. Toggle "Free models only" to list free variants. |
| Gemini | Yes (free) | Get a key at https://aistudio.google.com/app/apikey. |
| Custom | Optional | Set a base URL like `https://api.example.com/v1`. |

Keys are stored locally in `SharedPreferences` and are only sent to the chosen
provider. For a production app, move them to secure storage (e.g. `flutter_secure_storage`).

## Project structure

```
lib/
  main.dart                  app entry point
  app.dart                   MaterialApp + providers
  core/theme.dart            light/dark themes
  data/                      models, settings and provider catalog
  services/ai_service.dart   HTTP + SSE handling for all providers
  providers/                 ChangeNotifier controllers
  screens/                   chat, home/drawer and settings screens
  widgets/                   message bubble, input, empty state, model picker
```

## Admin sync

Settings → **Admin sync** lets the app report chat metadata to the Nova Admin
bridge server (`nova-server/` in this repo).

- Emulator: `http://10.0.2.2:3001`
- Physical device: `http://<computer-lan-ip>:3001`

Sync runs after every reply and can be triggered with **Sync now**. Only titles,
provider/model, counts and a short message preview are sent — never API keys.
The app keeps working normally when the admin server is offline.

## Notes

- Streaming uses Server-Sent Events. Non-streaming mode is available in Settings
  for providers that do not support SSE.
- Gemini uses the `generateContent` / `streamGenerateContent` REST endpoints.
- This is a client-only app; no backend or proxy is required.
