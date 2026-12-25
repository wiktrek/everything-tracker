# Everything Tracker

Go backend with a Solid frontend for personal tracking that is not limited to study debt.

# How to contribute
Contact me through [email](mailto:me@wiktrek.xyz) or [matrix](https://matrix.to/#/@wiktrek:matrix.org) or just open up a pull request or open an issue.

# How to run everything tracker
Build the frontend
```bash
cd frontend
bun run build
cd ..
```
Run the backend
```bash
cd backend
go run .
```

To expose the backend to other devices on the same network when self-hosting:
```bash
cd backend
PRODUCTION=true go run .
```

This switches Gin to release mode and binds the server to `0.0.0.0:8080` by default. You can override the bind address with `HOST` and the port with `PORT`.

## Run with Docker (app + Postgres)
```bash
docker compose up --build
```

The app is available on `http://localhost:8080`.
Docker runs the backend with `PRODUCTION=true`, so Gin uses release mode and the server binds to `0.0.0.0:8080` inside the container by default.

Default Docker DB connection:
- `DB_URL=postgres://tracker:tracker@db:5432/tracker?sslmode=disable`

Before using outside local development, change `AUTH_COOKIE_SECRET` in `docker-compose.yml` to a long random value (32+ characters).
# Todo:
- [x] fix exports
- [x] fix public profiles
- [x] docker
- [x] mobile
- [ ] refactor the code
- [ ] keybinds
- [ ] tags
- [ ] cache'ing

[Color palette](https://www.realtimecolors.com/?colors=f5f1ef-100c0a-c7b3a3-5a623c-89a46a&fonts=Inter-Inter)

## Integrations

Open **Settings → Integrations → Create key** and save the key in a secret manager.
Each account has one key. Creating a replacement or revoking the key disconnects
all clients using it. The server stores only its hash. Use HTTPS outside localhost.

Set `TRACKER_KEY` in your environment and point `TRACKER_URL` at your server.
For a local server, run the following in Bash or Zsh.

```sh
export TRACKER_URL=http://127.0.0.1:8080
read -rs TRACKER_KEY
export TRACKER_KEY
```

Paste the key at the hidden prompt.

### HTTP API

Use `Authorization: Bearer YOUR_KEY` without cookies or a CSRF token.
The key allows only these operations, including access to private notes.

| Method | Path | Result |
| --- | --- | --- |
| GET | /api/trackers | Active trackers in `trackers` with numeric IDs |
| GET | /api/trackers/ID/entries | Recent entries in `entries` |
| POST | /api/trackers/ID/entries | Append an entry using `{}` for defaults or supply `amount` and/or `note` |
| GET | /api/journal?limit=30 | Recent journal entries in `entries` |
| POST | /api/journal | Append a required `note` with optional `title` |

Both POSTs accept an optional RFC 3339 `occurred_at`, default to now, and
return HTTP 201 with the created record in `entry`. Invalid keys return 401.
Replace 42 with a tracker ID from the first request.

```sh
curl -fsS -H "Authorization: Bearer $TRACKER_KEY" "$TRACKER_URL/api/trackers"
curl -fsS -H "Authorization: Bearer $TRACKER_KEY" -H 'Content-Type: application/json' \
  -d '{"amount":2,"note":"Morning"}' "$TRACKER_URL/api/trackers/42/entries"
```
