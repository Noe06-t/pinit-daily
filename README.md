# PinIt Daily

A daily geography guessing game built on Reddit's Devvit platform. Tap into a spinning 3D Earth to play two rounds a day — each shows a real photo of a location, and you drop a pin on a map guessing where it was taken. The closer your pin, the lower your distance score. Every player gets the same two locations each day, so everyone is competing on a level playing field.

## What it does

- **Daily challenge**: two rounds per day, the same for every player, drawn from a rotating catalog of locations that doesn't repeat for 60 days.
- **3D Earth intro**: tap the Earth (built with Three.js) to start today's challenge.
- **Guess on a map**: drop a pin on a custom-styled Leaflet map; your score is based on distance (km) from the real location.
- **Community submissions**: players can submit their own location photos, which get prioritized over catalog images once enough submissions exist — making the game partly crowd-sourced.
- **Spoiler-free sharing**: share your results as a Reddit comment without revealing the answer to other players.
- **Leaderboard**: daily leaderboard ranked by lowest total distance, plus an all-time champion record.
- **Avatar customization**: unlockable cosmetics for your player avatar.
- **One play per day**: each player can only play the daily challenge once; reopening the post after playing shows your locked-in result.

## Tech stack

- [Devvit](https://developers.reddit.com/): Reddit's developer platform — runs the app inside a Reddit post.
- [Three.js](https://threejs.org/): the 3D Earth intro.
- [Leaflet](https://leafletjs.com/): the guessing map.
- [Vite](https://vite.dev/): frontend build tooling.
- [Hono](https://hono.dev/): backend server framework.
- [tRPC](https://trpc.io/): end-to-end type-safe API between client and server.
- [Redis](https://developers.reddit.com/docs/capabilities/redis): leaderboard, round state, and per-day play locks.
- [TypeScript](https://www.typescriptlang.org/): used throughout client, server, and shared code.

## Project structure

- `src/client`: frontend code (3D Earth intro, guessing map, UI screens) — runs inside a Reddit post iframe.
- `src/server`: backend code (tRPC router, Redis access, Reddit API calls) — runs in Devvit's serverless environment.
- `src/shared`: types and i18n strings shared between client and server.

## Getting started

> Requires Node 22.

1. Run `npm install`
2. Run `npm run dev` to start a development server and develop live on Reddit (via Devvit playtest).

## Commands

- `npm run dev`: starts a development server for live playtesting on Reddit.
- `npm run build`: builds the client and server projects.
- `npm run deploy`: uploads a new version of the app to Devvit (does not publish/submit it for review).
- `npm run test:types`: type-checks the whole project.
- `npm run lint`: runs the linter.
- `npm run test:unit -- <file>`: runs tests isolated to a file.
