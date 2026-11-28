# Chess application worklist

Complete each item in order, commit it separately to `main`, and keep commits local.

- [x] **1. Remove unused Docker setup.** Remove the container and Docker Compose files because the requested run flow uses a local Node server and PostgreSQL setup. Commit: `29af75e`.
- [x] **2. Add Prisma data models and migrations.** Define the requested `User` and `Game` models, generate the Prisma client, and add Prisma migration commands. The remaining account/game tasks port application queries to Prisma.
- [ ] **3. Finish backend accounts and stats.** Use username/password registration and login, bcrypt hashes, Prisma-backed JWT authentication, and a user stats endpoint backed by completed game records. Remove the legacy SQL migration runner and unused account storage code.
- [ ] **4. Implement online matchmaking and games.** Add an in-memory waiting queue, private game rooms, random color assignment, authenticated Socket.IO events, server-authoritative legal moves, and persisted results/PGN. Remove the legacy invite-based game routes and storage code.
- [ ] **5. Handle disconnects and game endings.** Add the 15-second reconnect grace period, explicit forfeit, and checkmate, draw, resignation, and disconnect results.
- [ ] **6. Complete the Expo app.** Add secure JWT restoration, auth/home/mode selection, offline AI difficulty, and online matchmaking/game screens with a responsive touch board.
- [ ] **7. Document setup and Android release.** Include Expo initialization/dependencies, Prisma migration and server commands, emulator/device networking, Expo Go, and EAS APK build steps.
- [ ] **8. Review integration and commit readiness.** Check the documented client/server event shapes and build/run instructions; commit each finished item separately. Do not push.

## Required stack

- Mobile: React Native, Expo, JavaScript/JSX, Expo Router, `expo-secure-store`, `chess.js`, `js-chess-engine`, and `socket.io-client`.
- Backend: Node.js, Express, Socket.IO, `chess.js`, `bcrypt`, `jsonwebtoken`, and `cors`.
- Database: PostgreSQL with Prisma (`prisma` and `@prisma/client`).
- Board: a responsive touch/tap-to-move board implemented in JavaScript without unnecessary native dependencies.
