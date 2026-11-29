# Offline Chess

An Android-first React Native app built with Expo and JavaScript. Phase 1 contains the home screen and navigation to a placeholder game screen. Chess rules, the board, and the computer opponent are planned for a later phase.

## Project structure

```text
offline-chess/
├── assets/
│   ├── icons/
│   ├── pieces/
│   └── sounds/
├── src/
│   ├── components/
│   ├── hooks/
│   ├── navigation/
│   │   └── AppNavigator.js
│   ├── screens/
│   │   ├── GameScreen.js
│   │   └── HomeScreen.js
│   ├── services/
│   └── utils/
├── App.js
├── app.json
├── index.js
└── package.json
```

## Main files

- `App.js` creates the React Navigation container and Android status bar.
- `index.js` registers the app with Expo.
- `src/navigation/AppNavigator.js` registers Home and Game in a native stack. Android's hardware back button uses the stack's default back behavior.
- `src/screens/HomeScreen.js` shows the title and the two game mode buttons. Each button opens Game with its requested `mode` parameter.
- `src/screens/GameScreen.js` reads that parameter, shows the selected mode and placeholder, and provides a back button.
- `app.json` sets the Offline Chess name, Android application ID, and app icons.

## Dependencies

- `expo`, `react`, and `react-native` run the app.
- `@react-navigation/native` and `@react-navigation/native-stack` provide screen navigation and the native stack.
- `react-native-screens` and `react-native-safe-area-context` support native stack screens and device safe areas.
- `eslint` and `eslint-config-expo` provide the Expo lint command.

There is no chess engine, network client, database, sign-in, or backend dependency in Phase 1.

## Start the app

```bash
npm install
npx expo start
```

To launch on an Android emulator:

```bash
npx expo start --android
```

To use a physical Android device, install Expo Go, run `npx expo start`, and scan the QR code with Expo Go. Keep the phone and development computer on the same Wi-Fi network.

## Start a new JavaScript project with this setup

```bash
npx create-expo-app@latest offline-chess --template blank@58
cd offline-chess
npx expo install @react-navigation/native @react-navigation/native-stack react-native-screens react-native-safe-area-context
```

Then add the `App.js`, `index.js`, and `src/` files shown in this repository. Expo's installer selects native dependency versions compatible with the selected SDK.

## Phase 1 navigation check

1. Tap **Me vs Me**. The Game screen should show that mode and `Chess game will appear here.`
2. Use the visible back button or Android hardware back to return home.
3. Tap **Me vs Computer**. The Game screen should show that mode and the same placeholder.
