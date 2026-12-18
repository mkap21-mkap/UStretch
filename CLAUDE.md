# UStretch

Stretching-only iPhone app (Expo SDK 58, expo-router, TypeScript). The person types an issue and gets a daily routine, then a guided timer. Everything runs on the phone; there is no server.

## Commands

- `npm install`, then `npx expo run:ios` (needs a Mac with Xcode)
- `npm test`: library, dose, limit and safety checks. Run after any change to `src/data.ts` or `src/plan.ts`
- `npm run check`: types
- `npx expo export --platform ios`: checks that the iPhone bundle builds, works without a Mac
- `npm run build:web`: the web version Vercel serves (settings in `vercel.json`)
- TestFlight: `eas build --platform ios --profile production --auto-submit` (steps in README)

## Layout

- `src/data.ts`: 149 stretches (12 are moving warm-ups, in `T.warm`), 52 issues, 8 activities for warm-ups and cool-downs (`ACTIVITIES`; Lifting builds from `LIFT_PARTS`), doses, limits, warning signs, sources
- `src/plan.ts`: picks stretches, sets rounds and holds, check-ins, walkthrough text. No UI
- `src/figures.ts`: drawings as simple shapes. `BUST` holds the head-and-shoulders poses; the rest come from each stretch's `pose` string
- `src/spots.ts`: the six body parts on the home screen and the issues each opens
- `src/HowTo.tsx`: one step at a time, used from the routine and during a session
- `src/reminders.ts`, `src/reminderTimes.ts` (up to 6 times a day): notifications at the times and days the person picks, scheduled on the phone
- `src/session.ts`: the session clock. Pure, tested
- `src/SessionActivity.tsx`: Lock Screen and Dynamic Island view. iOS runs it on its own, so it can only use `@expo/ui` pieces, its props and things declared inside the function
- `src/lockScreen.ios.ts`: starts, updates and ends it, and handles its Pause and Skip buttons (iOS 17 and later). `lockScreen.ts` is the do-nothing version for web
- `assets/lock/`, `src/pictures.ts`: a small picture of each stretch for the Lock Screen. `node scripts/make-pictures.mjs` draws any missing ones and rewrites `pictures.ts` (`--all` redraws every one; `--sheet out.png id id…` makes a contact sheet to check drawings). Needs Chrome and `npm i --no-save puppeteer-core`
- `src/music.ts`, `assets/music/`: session music, all original and synthesised (nothing to license or credit). Calm loops Drift, Tide, Glow from `scripts/make-music.py`; upbeat warm-up loops Pulse (124 bpm) and Drive (128 bpm) from `scripts/make-workout-music.py`. Rerun them (numpy and ffmpeg) to change the sound
- `src/home.tsx`: the home screen's text field (a real input that opens `new` with the words filled in) and small icons
- `app/`: `index` ("Today first": today's routine as the big card, body areas, text field pinned at the bottom), `desk` (desk-break setup: breaks a day, workday hours, days, length), `activity` (warm-up before or cool-down after a workout, practice or game), `new` (where it's tight, what your day looks like, own words, minutes, limits), `routine/[id]` (swipeable cards), `howto/[id]`, `plan/[id]` (minutes, reminders, remove, delete), `reminders/[id]`, `play/[id]` (timer), `done/[id]`, `browse`
- `web/`: the earlier single-page web prototype, with its own copy of the library. `python3 build.py` there builds it. Changes do not sync by themselves

## Decisions so far

- Design B, "One thumb" (chosen Dec 2026): picture on top, every main control in the bottom half, one big button per screen. Poster colours: red, yellow and cream, kept clean. Colour shows position (sitting, standing, kneeling, floor)
- Home screen option C, "Today first" (chosen Dec 2026). The describe bar must be a real text field, never a button that looks like one
- Heads are the round faces with closed eyes and a smile; bodies have separate, outlined arms
- No mention of Claude in the app
- Plan like a stretching specialist: rounds, holds and sessions a day depend on the issue. The first three stretches are the key ones and get the most rounds
- Every stretch has a full walkthrough: setup, moves, hold, coming out, where it is felt, common mistake
- Issues are matched on the phone, not with AI
- No period or menstrual cramp routines (removed at Matt's request, Dec 2026)
- The builder asks two things: where it feels tight (up to 3, these lead the routine) and what the day looks like (optional, up to 2: desk work, sports and so on). They are saved in `plan.issue` as picked names then own words, joined with "; " (`joinIssue`, `splitIssue`)
- Words typed on the home screen pre-pick the builder (`readWords` in `src/spots.ts`): areas, daily habits and limits, with a note saying what was picked. The typed words are still checked for warning signs (`said` in the draft, passed to `makePlan`)

- Warm-ups and cool-downs (Dec 2026): before = moving warm-up only (pulse-raiser first, sport-specific last, order kept, one round, no still holds); after = still holds while warm, 2 rounds. These plans have `when` and `activity`, are not daily, and sit in their own home card. Typing "warm up before soccer" on home opens one directly
- Lifting (Dec 2026): one "Lifting" option replaced Full-body, Leg day and Upper-body. People pick the parts trained today (chest, back, shoulders, arms, legs, glutes, core, or Full body); the warm-up starts with marching, then takes each part's moves in turn (`liftPool`). Typed words like "before leg day" pre-pick parts (`readParts`). Old saved plans map over when edited
- Desk breaks (Dec 2026): one plan with `when: 'desk'`; 3 to 6 short breaks spread evenly over the workday (`deskTimes`), each rotating through `DESK_BREAKS` areas (`deskBreak`), seated or standing only, reminders on workdays. Home shows it as a "For your day" tile next to "Workouts and games"
- Only the latest routine of each kind is kept (daily, desk, warm-up, cool-down): a new one replaces the old and its reminders (`slot` in `src/store.tsx`). Saving more can come later with profiles
- During a session, tap anywhere on the dark panel to pause and swipe to skip or go back. Back and Skip buttons stay for anyone who can't swipe
- Check new screens at 390 x 844 and 375 x 667

- Warm-ups play upbeat workout music (`moodFor`), everything else calm music; each has its own track choice in the store (`pump`, `track`)
- Music is on by default during sessions, at 40% volume (50% for workout music), and pauses with the session. Toggle on the session screen; pick the track on the Plan screen (tapping plays an 8-second preview). Never add third-party music without a licence that allows it in an App Store app
- iOS freezes locked apps. Music keeps a session running; with music off, a soft tone under the chimes does. With both off, locking pauses the session
- The web version is hosted on Vercel from this repo (static export, no server). If a server is added, the plan is Supabase. Nothing needs one yet

## Safety rules to keep

- Warning signs in `STOP` never get a routine
- Limits (pregnancy, osteoporosis, disc problem and so on) must filter every path: build, swap and add
- No diagnosis and no promise of a cure

## Still to do

- Run on a real iPhone: Lock Screen timer and its buttons, a full locked session, reminders, time picker, swipes, chimes in silent mode, vibration
- Ideas from design C, not started: sideways timer, Home Screen widgets
- Replace the placeholder bundle ID `com.ustretch.app`
- Have a physical therapist review `src/data.ts`
- App Store listing, screenshots and privacy details
