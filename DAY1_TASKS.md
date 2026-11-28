# Day 1: Mobile foundation and first playable flow

## Goal

Create the mobile app foundation and establish the first end-to-end game flow with a new Chess backend and documented game protocol.

## Task list

- [x] **1. Define the integration contract.** Specify authentication, game discovery or joining, game state, move submission, clock data, and game results in [`server/PROTOCOL.md`](server/PROTOCOL.md).
- [x] **2. Initialize the mobile project.** Set up a React Native app with Expo, TypeScript, app identifiers, environment configuration, and a repeatable local development command. Expo SDK 58 and TypeScript were initialized in `mobile/`; app display name, URL scheme, and package name are set.
- [x] **3. Define the MVP navigation and screens.** Add sign-in and game-list entry points with clear empty and setup states. The home and sign-in screens are connected with Expo Router; service-backed loading, errors, and matchmaking depend on the backend contract in task 1.
- [x] **4. Build the responsive chessboard.** Support touch selection and movement, legal-move feedback, promotion choice, and sizing that adapts to narrow screens and safe areas. The local preview board uses the chess rules library for legal moves and promotions; moves are not sent to a server.
- [ ] **5. Connect the first game flow.** Use the backend as the source of truth; authenticate, start or join a game, send moves through the shared protocol, and display game state and clocks. Backend implementation and mobile integration are now the remaining work.
- [ ] **6. Run the app on a device or simulator.** Confirm startup and the basic navigation/game flow; note anything blocked by missing backend access or credentials. TypeScript, lint, and an iOS JavaScript bundle check pass; device/simulator interaction is still to be confirmed.

## Day 1 checkpoints

- End of setup: the app starts locally on at least one mobile target.
- End of UI work: a user can reach the game screen and interact with the board.
- End of integration: a user can start or join a backend game and submit a move.

## Scope notes

This repository initially contained no backend. The new protocol is defined in `server/PROTOCOL.md`. Keep credentials in local environment files and out of version control.
