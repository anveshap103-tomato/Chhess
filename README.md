# Offline Chess

An Android-first chess app built with Expo, React Native, and JavaScript. It supports pass-and-play games and games against Stockfish running locally on the device. `chess.js` remains the source of truth for the board, legal moves, and game results.

## Project structure

```text
assets/                     App icons and chess-piece assets
src/components/             Board, status, controls, and result UI
src/navigation/             React Navigation native stack
src/screens/                Home, setup, game, history, and settings screens
src/services/               Chess, Stockfish, local storage, avatar, and reminder services
src/utils/                  Board orientation, UCI, and versioned save data
tests/                      Chess rules and UCI response tests
App.js                      Navigation container and Android status bar
app.json                    Expo and Android app configuration
eas.json                    Android development, APK, and app-bundle profiles
```

## Main dependencies

- `expo`, `react`, and `react-native` provide the app runtime.
- `@react-navigation/native` and `@react-navigation/native-stack` provide navigation.
- `chess.js` validates moves and tracks FEN, SAN history, checks, and results.
- `@react-native-async-storage/async-storage` saves unfinished games, preferences, and completed game history on the device.
- `expo-image-picker` opens Android's system photo picker and camera for profile pictures.
- `expo-file-system` copies the chosen picture into app documents so cache cleanup does not remove the avatar.
- `expo-notifications` schedules one local reminder for an unfinished game without a server or internet connection.
- `@loloof64/react-native-stockfish` bundles the native Stockfish engine and handles UCI commands on Android.
- `expo-dev-client` builds a custom development app that includes Stockfish.
- `react-native-screens` and `react-native-safe-area-context` support native navigation and safe areas.

Stockfish is native code, so this app cannot run in Expo Go. Use the project's development build. SDK 58 requires Node.js 22.13 or later; Node 20 may produce warnings or fail in Expo commands.

## Android development build

Install dependencies and connect the project to your Expo account once:

```bash
npm install
npx eas-cli login
npx eas-cli build:configure
```

Create and install the custom development APK:

```bash
npx eas-cli build --platform android --profile development
```

Start the JavaScript development server for the installed app:

```bash
npx expo start --dev-client
```

For a local Android build, with Android Studio and the Android SDK installed:

```bash
npx expo prebuild --platform android
npx expo run:android
```

Generated native folders are ignored by Git and can be recreated with Expo Prebuild.

## Build APK or Play Store bundle

Build an installable APK for direct device testing:

```bash
npx eas-cli build --platform android --profile preview
```

Build an Android App Bundle for Google Play submission:

```bash
npx eas-cli build --platform android --profile production
```

## Play

From Home, choose **Me vs Me** for pass-and-play or **Me vs Computer** to choose a side and difficulty. The board remains oriented to the human player's color during computer games. The computer receives the current FEN, returns a UCI move, and that move is applied and validated by `chess.js`. Undo removes the last human/computer pair; restart restores the starting position and selected settings. Active games are saved locally after moves and when the app backgrounds, and Home offers a resume option. Completed results and move lists appear under **Game History**.

Open **Settings** from Home to choose, preview, replace, or remove a player picture and manage the unfinished-game reminder. Android's system Photo Picker grants access only to the chosen picture; camera access is requested only when taking a picture. If enabled, one local reminder is scheduled 24 hours after the app goes into the background with an unfinished game. Tapping it checks that the same game is still saved, then asks whether to resume it.

Stockfish strength uses its supported `UCI_LimitStrength` and `UCI_Elo` options. This engine build supports Elo values from 1320 upward, so Easy uses 1320, Medium 1400, and Hard 2000. These are engine settings, not guaranteed playing ratings.

## Checks

```bash
npm test
npm run lint
```

The automated tests cover chess rules, UCI move parsing, storage migration and validation, game restoration, and local reminder scheduling. Camera/gallery permissions, notification delivery and taps, Stockfish startup, Android gameplay, and offline operation still need to be checked in the custom Android build.

## Stockfish license

Stockfish is distributed under GPL-3.0. The license text is included at `licenses/Stockfish-Copying.txt`. Before distributing an APK or app bundle, provide the source code or a link to the exact engine source used, as required by the project license. The app uses Stockfish source bundled in [`@loloof64/react-native-stockfish` 0.3.3](https://www.npmjs.com/package/@loloof64/react-native-stockfish/v/0.3.3); the package version and integrity are pinned in `package-lock.json`. See the [official Stockfish repository](https://github.com/official-stockfish/stockfish) for license guidance.
