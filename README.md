# Offline Chess

An offline, Android-first chess app built with Expo, React Native, and JavaScript. The app supports local pass-and-play with chess rules, move history, undo, and restart. **Me vs Computer** is currently a local two-player test mode; computer AI is not implemented.

## Project structure

```text
offline-chess/
├── assets/
│   ├── icons/
│   ├── pieces/
│   └── sounds/
├── src/
│   ├── components/
│   │   ├── ChessBoard.js
│   │   ├── ChessPiece.js
│   │   ├── GameControls.js
│   │   ├── GameStatus.js
│   │   └── MoveHistory.js
│   ├── hooks/
│   ├── navigation/
│   │   └── AppNavigator.js
│   ├── screens/
│   │   ├── GameScreen.js
│   │   └── HomeScreen.js
│   ├── services/
│   │   └── chessService.js
│   └── utils/
├── tests/
│   └── chessService.test.mjs
├── App.js
├── app.json
├── index.js
└── package.json
```

## Main files

- `App.js` creates the React Navigation container and Android status bar.
- `index.js` registers the app with Expo.
- `src/navigation/AppNavigator.js` registers Home and Game in a native stack. Android's hardware back button uses the stack's default back behavior.
- `src/screens/HomeScreen.js` shows the app title and the two mode buttons.
- `src/screens/GameScreen.js` coordinates the engine, selection, promotion, status, board, history, and controls.
- `src/components/ChessBoard.js` renders a responsive touch board with selection, legal move, last move, and check highlights.
- `src/components/ChessPiece.js` renders Unicode chess pieces using React Native text.
- `src/components/GameStatus.js`, `MoveHistory.js`, and `GameControls.js` render game status, SAN move history, and undo/restart/home controls.
- `src/services/chessService.js` wraps `chess.js` for legal moves, game snapshots, undo, and restart.
- `tests/chessService.test.mjs` checks chess rules and board/engine synchronization.
- `app.json` sets the app name, Android application ID, and app icons.

## Dependencies

- `expo`, `react`, and `react-native` run the app.
- `@react-navigation/native` and `@react-navigation/native-stack` provide navigation.
- `react-native-screens` and `react-native-safe-area-context` support native screens and device safe areas.
- `chess.js` validates moves and provides positions, SAN history, check, checkmate, and draw state.
- `eslint` and `eslint-config-expo` provide linting.

There is no AI opponent, network client, database, sign-in, or backend dependency.

## Run on Android

```bash
npm install
npx expo start
```

For an Android emulator:

```bash
npx expo start --android
```

For a physical device, open Expo Go, scan the QR code, and keep the phone and development computer on the same Wi-Fi network.

Run checks with:

```bash
npm test
npm run lint
```

## Current game behavior

Tap a piece, then tap a highlighted destination to move. For pawn promotion, choose Queen, Rook, Bishop, or Knight. **Undo move** reverts one ply. **Restart** restores the initial position. `chess.js` is the source of truth for move legality and board state.

Both colors are played locally in both mode choices. **Me vs Computer** does not make computer moves until a later phase adds AI.
