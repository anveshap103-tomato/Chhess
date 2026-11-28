# Chess service protocol

This repository defines the service contract used by its mobile, web, and desktop clients. It is a small app-specific protocol; no third-party chess account or proprietary protocol is required.

## Rules and notation

- The server is authoritative for turns, legal moves, results, and clocks. The client may show legal-move hints, but every submitted move is checked again on the server.
- Moves use coordinate notation: `from`, `to`, and optional `promotion` (`q`, `r`, `b`, or `n`). Example: `{ "from": "e2", "to": "e4" }`.
- `fen` describes the current board position. `pgn` records the full move history for export and review. Both are widely supported chess formats.
- Every accepted move is applied to the saved PGN history, then the resulting FEN is checked against that history before saving. A `commandId` retry returns the existing result only when its game, player, and move match the original command; reusing the identifier for a different command returns `COMMAND_ID_REUSED`.
- `chess.js` supplies the move-generation and validation rules on both client and server; it is not an opponent or an AI model.

## Authentication

All `/v1` routes except registration, login, refresh, and health require an `Authorization: Bearer <accessToken>` header.

Registration and login return:

```json
{
  "accessToken": "<short-lived signed token>",
  "accessTokenExpiresIn": 900,
  "refreshToken": "<opaque, rotating token>",
  "refreshTokenExpiresIn": 2592000,
  "user": { "id": "uuid", "email": "player@example.com", "displayName": "Player" }
}
```

Access tokens expire after 15 minutes. Refresh tokens are single-use, rotated on refresh, and expire after 30 days. Store the refresh token in the platform's secure credential store. Never put credentials or signing keys in the mobile bundle.

## HTTP endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/v1/health` | Liveness check; no private data |
| `POST` | `/v1/auth/register` | Create an account and session |
| `POST` | `/v1/auth/login` | Sign in and create a session |
| `POST` | `/v1/auth/refresh` | Rotate a refresh token |
| `POST` | `/v1/auth/logout` | Revoke a refresh token |
| `GET` | `/v1/me` | Return the authenticated profile |
| `POST` | `/v1/games` | Create a waiting game with a time control |
| `GET` | `/v1/games` | List the caller's active games |
| `POST` | `/v1/games/{gameId}/join` | Join a waiting game as the other player |
| `GET` | `/v1/games/{gameId}` | Fetch the latest authorized game snapshot |
| `POST` | `/v1/games/{gameId}/resign` | Resign from an active game |

Game creation accepts `{ "initialMs": 600000, "incrementMs": 0 }`. Joining starts the game and White's clock. This initial version supports two players and one game per invitation; public matchmaking can be added later without changing move events.

## Live connection

Clients connect with Socket.IO over TLS in production and send the access token in the handshake:

```ts
io(serverUrl, { auth: { accessToken } });
```

After every connection or reconnection, the client sends `game:sync` for each open game. The server checks membership, joins the socket to that game's room, and returns the current persisted snapshot. Socket.IO's temporary connection recovery is an optimization; clients must always be able to restore from this snapshot.

### Snapshot

The `game:sync` acknowledgement and each `game:state` event carry the same shape:

```json
{
  "gameId": "uuid",
  "version": 12,
  "status": "active",
  "fen": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",
  "pgn": "1. e4",
  "players": { "white": { "id": "uuid", "displayName": "A" }, "black": { "id": "uuid", "displayName": "B" } },
  "clock": { "whiteMs": 599800, "blackMs": 600000, "runningColor": "black", "serverTime": 1795852800000 },
  "result": null,
  "termination": null,
  "lastMove": { "from": "e2", "to": "e4", "san": "e4", "promotion": null }
}
```

`serverTime` is epoch milliseconds from the server. Clients use it as the reference for a smooth displayed countdown, then correct from subsequent snapshots. Only server timestamps and stored clock balances decide whether time has expired.

### Client to server

- `game:sync` `{ "gameId": "uuid" }` → acknowledgement `{ "ok": true, "data": <snapshot> }`.
- `game:move` `{ "gameId": "uuid", "expectedVersion": 12, "commandId": "uuid", "move": { "from": "e7", "to": "e5", "promotion": null } }` → acknowledgement with the accepted snapshot.
- `game:resign` `{ "gameId": "uuid", "expectedVersion": 12 }` → acknowledgement with the finished snapshot. Resignation is accepted only from a player in an active game and only against the current version.

The client generates one `commandId` per attempted move and keeps it for retries. The server processes each command at most once, checks the participant and side to move, compares `expectedVersion`, validates the move, updates the clock, and commits the new state before broadcasting `game:state` to both players.

### Error acknowledgement

```json
{
  "ok": false,
  "error": { "code": "VERSION_CONFLICT", "message": "Game state changed; sync and retry." },
  "data": { "gameId": "uuid", "version": 13 }
}
```

Expected codes include `UNAUTHORIZED`, `GAME_NOT_FOUND`, `NOT_A_PLAYER`, `NOT_YOUR_TURN`, `ILLEGAL_MOVE`, `VERSION_CONFLICT`, `GAME_OVER`, `CLOCK_EXPIRED`, and `INVALID_COMMAND`. On a version conflict, the response includes the latest snapshot so the client can recover without guessing.

## State transitions and reliability

- A created game is `waiting`; the first player is White. It becomes `active` and starts White's clock when a second player joins.
- Each committed transition increments `version`. Clients ignore snapshots with an older version.
- A move applies the mover's elapsed time, then adds the increment, switches the running side, and records the new server timestamp in one transaction.
- Timeout, checkmate, stalemate, and draw end the game on the server. Finished games have no running clock.
- A reconnect always performs `game:sync`; a stale client never submits a move against an unconfirmed board position.
