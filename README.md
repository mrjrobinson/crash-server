# Crash

The Crash card game, both the web client and the online multiplayer server, running as a single
Cloudflare Worker.

```
public/            the game client (HTML, CSS, JS, images), served as static assets
  assets/css/refresh.css     v2 visual refresh, layered over crash.css
  assets/js/socket-shim.js   small Socket.io-style client used by crash.js
  assets/js/app.js           service worker registration and screen wake lock
  sw.js                      offline support (network-first, cache as fallback)
src/index.js       Worker + "CrashHub" Durable Object: rooms, dealing, scoring, live scoreboard
src/game.js        game rules: deck, hand rankings, scoring, CPU players
test/              unit tests and an end-to-end multiplayer test
```

## How it works

- `GET /ws` opens a WebSocket to the `CrashHub` Durable Object, which holds every game room and
  live scoreboard. Messages are JSON `[event, data]` pairs using the same event names the old
  Socket.io server used, so `crash.js` keeps its `socket.emit(...)` / `socket.on(...)` code.
- `GET /ping` returns `{ ok, rooms }`, where `rooms` is the number of games in progress.
- Room state is saved to the Durable Object's storage after every change, so games survive
  redeploys and restarts. Players' browsers reconnect and rejoin automatically.
- Rooms are cleaned up 30 minutes after the last human leaves, and scoreboards after 2 hours.
- Nothing needs keeping awake, so the old Render keep-alive pings are gone.

## Develop

```bash
npm install
npm run dev          # http://localhost:8787
```

```bash
npm test                                      # unit tests
CRASH_URL=http://127.0.0.1:8787 npm test      # plus the multiplayer test, against `npm run dev`
```

## Deploy

```bash
npx wrangler login   # once
npm run deploy
```

Or connect this repository to the Worker in the Cloudflare dashboard (Workers & Pages → the
`crash` Worker → Settings → Build) so every push to `main` deploys automatically.
