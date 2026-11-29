# Nova Admin

A web admin console for **Nova Chat**, the Flutter AI chat app. Built with React,
Vite, TypeScript and Tailwind CSS. The console starts with empty data collections
and is ready to be connected to a backend.

## Features

- **Dashboard** — usage charts, provider share, activity feed and top models
- **Users** — search, filter, add, suspend/restore and delete accounts
- **Conversations** — browse chats across providers, preview transcripts, archive/export/delete
- **Models & providers** — enable or disable models, add models, view provider configuration
- **Settings** — workspace details, AI defaults, usage limits and email notifications
- Global search, toast notifications, responsive sidebar and dark mode

## Run locally

```bash
cd nova-admin
pnpm install
pnpm dev
```

Open the URL Vite prints (usually http://localhost:5173).

## Build for production

```bash
pnpm build
pnpm preview
```

The static output is written to `dist/` and can be deployed to any static host.

## Structure

```
src/
  App.tsx                shell, routing state, dark mode, toasts
  components/Shell.tsx   sidebar and topbar with global search
  components/ui.tsx      reusable badges, cards, modal, inputs, toggles
  data/store.ts           typed, empty data collections and helpers
  pages/                 dashboard, users, conversations, models, settings
  types.ts               shared page key type
```

## Notes

All collections in `src/data/store.ts` are empty: no sample users, chats, models,
activity or usage records are bundled. The UI shows empty states until data is
supplied. Replace these collections with API calls (or state from your backend)
to populate the console. Theme choice is persisted in `localStorage`.
