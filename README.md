# UStretch

A stretching-only iPhone app. Type what feels tight and it builds a daily routine, then times each hold.
Built with Expo. Everything runs on the phone: no account, no server, no tracking.

## Run it

    npm install
    npx expo run:ios            # Mac with Xcode: opens the simulator
    npx expo run:ios --device   # on your own iPhone

No Mac nearby? Build in the cloud instead:

    npx eas-cli build --platform ios --profile preview

The Lock Screen timer needs a real build, so Expo Go won't run this app.

## Web version (Vercel)

`vercel.json` holds the settings: Vercel runs `npm ci`, then `npm run build:web`'s export into `dist/`, and sends every path to `index.html`.
Import the GitHub repo in Vercel once; after that every push to `main` deploys. `npm run build:web` builds the same thing locally.

## TestFlight

One-time setup, on a Mac:

    npm install -g eas-cli
    eas login           # your Expo account
    eas init            # links this folder to an Expo project and writes its id into app.json; commit that

Each build:

    eas build --platform ios --profile production --auto-submit

EAS asks for your Apple ID the first time, then registers the bundle IDs (`com.ustretch.app`, `com.ustretch.app.ExpoWidgetsTarget`
for the Lock Screen and the app group `group.com.ustretch.app`), makes the certificates, creates the app in App Store Connect and
uploads the build. Build numbers go up by themselves. After Apple processes it (about 10 to 30 minutes), it shows under TestFlight
in App Store Connect: add yourself as an internal tester there.

If Apple says `com.ustretch.app` is taken, change `ios.bundleIdentifier` in `app.json` (for example `com.<yourname>.ustretch`) and build again.

## Before the App Store

1. In the review notes, say that audio keeps playing in the background so the timed cues work while the phone is locked.
2. Have a physical therapist review `src/data.ts`.

## Where things are

- `src/data.ts`: stretches, issues, doses, limits, warning signs and sources
- `src/plan.ts`: picks stretches, sets rounds and holds, handles check-ins
- `src/figures.ts`: the drawings
- `app/`: the screens

`npm test` checks every issue against every limit. `npm run check` checks types.
