# Chess backend worklist

Work through these items in order. Keep each completed item in its own commit on `main`.

- [x] **1. Define the shared contract.** Document the REST endpoints, authentication tokens, chess notation, realtime events, clocks, and reconnect behavior in [`PROTOCOL.md`](PROTOCOL.md). Commit: `f88ca9f`.
- [x] **2. Commit the JavaScript backend draft.** Include the service setup, PostgreSQL migrations, credential authentication, game routes, Socket.IO handlers, and local/deployment instructions.
- [x] **3. Review and complete backend behavior.** Check API responses against the contract, tighten game-command handling and clock/result transitions, and resolve any implementation gaps found during review. Preserved full PGN history across moves and reject reused command identifiers when their move payload differs.
- [ ] **4. Connect the Expo Android app.** Finish secure session restoration, sign-in/register, create/join/invite flows, authoritative moves and clocks, and foreground/reconnect synchronization.
- [ ] **5. Finish setup and release documentation.** Document local Android connection settings, production environment variables, database migration steps, and the container deployment flow.
- [ ] **6. Prepare deployment.** Select a hosting target, deploy the backend and database, configure the production app endpoint, then build and distribute the Android application.

## Working rules

- Use JavaScript for the backend and JSX for the mobile app.
- Commit each work item separately and directly to `main`.
- Keep credentials out of the repository and mobile bundle.
- Keep the game server authoritative for legal moves, results, and clocks.
