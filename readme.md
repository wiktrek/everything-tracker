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
