# Nova Server

Small Express bridge between **Nova Chat** (Flutter) and **Nova Admin** (React).

The Flutter app posts conversation metadata, usage and model activity to
`POST /api/ingest`. The admin console polls `GET /api/state` and writes changes
back through the mutation endpoints.

State is persisted as a single JSON document. Set `DATABASE_URL` to a Postgres
connection string for durable storage (the server creates the `nova_admin.state`
table automatically). Without `DATABASE_URL`, it falls back to `data/state.json`,
which is suitable only for local development because Render's filesystem is
ephemeral.

The live deployment is available at `https://nova-server-fnzu.onrender.com`
(`GET /api/health` and `GET /api/state`).

## Run

```bash
pnpm install
pnpm dev          # http://localhost:3001
# or
pnpm start
```

Set `PORT` to change the port.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/state` | Full state, including derived provider share |
| `POST` | `/api/ingest` | Flutter app sync payload |
| `POST` | `/api/users` | Add a user |
| `PATCH` | `/api/users/:id` | Update user status |
| `DELETE` | `/api/users/:id` | Remove a user and their chats |
| `PATCH` | `/api/conversations/:id` | Archive/restore a chat |
| `DELETE` | `/api/conversations/:id` | Delete a chat |
| `POST` | `/api/models` | Add a model |
| `PATCH` | `/api/models/:id` | Enable/disable a model |
| `PUT` | `/api/settings` | Save workspace settings |
| `DELETE` | `/api/state` | Clear all data |

CORS is enabled for all origins, so the Vite dev server and the Flutter app
can call it directly.

## Connecting the apps

- **Flutter:** Settings → Admin sync → set the server URL.
  - Android emulator: `http://10.0.2.2:3001`
  - Physical device: `http://<computer-lan-ip>:3001`
  - Use **Sync now** to push immediately; chats also sync after every reply.
- **Admin:** set `VITE_ADMIN_API` if the server is not at
  `http://localhost:3001`, then run `pnpm dev`.

Only metadata is synced. API keys and full message history stay on the device;
the admin preview contains at most the last four messages (400 characters each).
