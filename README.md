# YouStretch

A stretching-only iPhone app. Type what feels tight and it builds a daily routine, then times each hold.
Built with Expo. Everything runs on the phone: no account, no server, no tracking.

## Run it

    npm install
    npx expo run:ios            # Mac with Xcode: opens the simulator
    npx expo run:ios --device   # on your own iPhone

No Mac nearby? Build in the cloud instead:

    npx eas-cli build --platform ios --profile preview

The Lock Screen timer needs a real build, so Expo Go won't run this app.

## Before the App Store

1. Change `ios.bundleIdentifier` in `app.json` to one registered to your Apple Developer account.
   The Lock Screen uses two more, made from it: `<id>.ExpoWidgetsTarget` and the app group `group.<id>`. EAS or Xcode can register them.
2. `npx eas-cli build --platform ios --profile production`, then `npx eas-cli submit --platform ios`.
3. In the review notes, say that audio keeps playing in the background so the timed cues work while the phone is locked.
4. Have a physical therapist review `src/data.ts`.

## Where things are

- `src/data.ts`: stretches, issues, doses, limits, warning signs and sources
- `src/plan.ts`: picks stretches, sets rounds and holds, handles check-ins
- `src/figures.ts`: the drawings
- `app/`: the screens

`npm test` checks every issue against every limit. `npm run check` checks types.
