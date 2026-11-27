# Day 1: Mobile foundation and first playable flow

## Goal

Create the mobile app foundation and deliver the first end-to-end game flow against the existing Chess backend and game protocol.

## Task list

- [ ] **1. Confirm the integration contract.** Locate or obtain the backend API and realtime protocol details: authentication, game discovery or joining, game state, move submission, clock data, and game results. Record required configuration without committing secrets. **Blocked:** the linked repository was empty when cloned and contains no backend source or protocol documentation.
- [x] **2. Initialize the mobile project.** Set up a React Native app with Expo, TypeScript, app identifiers, environment configuration, and a repeatable local development command. Expo SDK 58 and TypeScript were initialized in `mobile/`; app display name, URL scheme, and package name are set.
- [x] **3. Define the MVP navigation and screens.** Add sign-in and game-list entry points with clear empty and setup states. The home and sign-in screens are connected with Expo Router; service-backed loading, errors, and matchmaking depend on the backend contract in task 1.
- [x] **4. Build the responsive chessboard.** Support touch selection and movement, legal-move feedback, promotion choice, and sizing that adapts to narrow screens and safe areas. The local preview board uses the chess rules library for legal moves and promotions; moves are not sent to a server.
- [ ] **5. Connect the first game flow.** Use the backend as the source of truth; authenticate, start or join a game, send moves through the shared protocol, and display game state and clocks. **Blocked by task 1:** endpoint and event contracts are needed before implementing requests or messages.
- [ ] **6. Run the app on a device or simulator.** Confirm startup and the basic navigation/game flow; note anything blocked by missing backend access or credentials. TypeScript, lint, and an iOS JavaScript bundle check pass; device/simulator interaction is still to be confirmed.

## Day 1 checkpoints

- End of setup: the app starts locally on at least one mobile target.
- End of UI work: a user can reach the game screen and interact with the board.
- End of integration: a user can start or join a backend game and submit a move.

## Scope notes

This repository initially contained no app source or backend contract. Task 1 must be completed against the backend owner's actual API/protocol before wiring network calls; endpoint names and payloads must not be guessed. Keep credentials in local environment files and out of version control.
