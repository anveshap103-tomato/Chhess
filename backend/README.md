# Chess service

JavaScript backend for the Chess Expo app and any future web or desktop clients. The HTTP API handles accounts and game discovery; Socket.IO carries live game commands and state. PostgreSQL stores accounts, refresh sessions, clock state, and move history. `chess.js` is used on the server to validate every move.

## Local setup

Requirements: Node.js 20 or newer, npm, and Docker Desktop (or a PostgreSQL 18 database).

1. In this directory, copy `.env.example` to `.env` and replace `JWT_SECRET` with a unique value. Keep `.env` private.
2. Start the local database: `docker compose up -d postgres`.
3. Install dependencies: `npm install`.
4. Create the tables: `npm run migrate`.
5. Start the service: `npm run dev`.
6. Check `http://localhost:4000/v1/health`.

To generate a signing secret locally, run `openssl rand -base64 32`. For a production server, use a managed secret store and a PostgreSQL provider; set `NODE_ENV=production`, a unique `JWT_SECRET`, a TLS database URL, and exact allowed web origins.

The service includes a `Dockerfile` for container hosting. Run database migrations as a release step with `npm run migrate`; do not run them from every web-service replica at startup.

## Android connection

- Android emulator: set the Expo API host to `http://10.0.2.2:4000`.
- Physical Android device: use the computer's private LAN address, such as `http://192.168.x.x:4000`, and make sure both devices are on the same network.
- Production builds must use an HTTPS URL; Socket.IO will then use TLS as well.

Do not put the backend signing secret in the Expo app. The client only receives short-lived access tokens and rotating refresh tokens.

## What is implemented

- Email and password registration/sign-in with scrypt password hashes, short-lived JWT access tokens, and hashed rotating refresh tokens.
- Authenticated account lookup.
- Two-player games with persisted position and move history, server-validated moves, clock accounting, and reconnection snapshots.
- The event and payload contract is in [`PROTOCOL.md`](PROTOCOL.md).
