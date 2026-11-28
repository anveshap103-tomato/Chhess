# Chess backend contract

## Authentication and profile

- `POST /api/auth/register` and `POST /api/auth/login` accept `{ "username": "player", "password": "..." }` and return `{ "token": "<JWT>", "user": { "id": "<uuid>", "username": "player" } }`.
- Send the JWT as `Authorization: Bearer <token>` for protected HTTP routes.
- `GET /api/user/stats` returns `{ "username": "player", "wins": 0, "losses": 0, "draws": 0 }`.

## Live games

Connect to Socket.IO with the access token in the handshake:

```js
io(serverUrl, { auth: { accessToken: token } });
```

Each socket command accepts an acknowledgement callback and returns `{ "ok": true, ... }` or `{ "ok": false, "error": "CODE" }`.

| Event | Payload | Result |
| --- | --- | --- |
| `matchmaking:join` | none | Acknowledges `waiting` or `matched`; paired players also receive `matchmaking:matched`. |
| `matchmaking:leave` | none | Removes the player from the waiting queue. |
| `game:sync` | `{ "gameId": "<uuid>" }` | Returns and emits the current authorized game snapshot. |
| `game:move` | `{ "gameId": "<uuid>", "move": { "from": "e2", "to": "e4", "promotion": "q" } }` | Validates the move on the server and broadcasts `game:state`. `promotion` is optional. |
| `game:resign` | `{ "gameId": "<uuid>" }` | Ends the match and saves the result. |

Snapshots contain `gameId`, `status`, `fen`, `pgn`, `turn`, both player IDs and usernames, `lastMove`, and `check`. Finished games also contain `winnerId`, `loserId`, and `endReason`.

The server keeps active `chess.js` instances in memory and stores completed match records through Prisma. Legal moves, turns, and game endings are server-authoritative. A reconnecting player can use `game:sync` while that match is active.
