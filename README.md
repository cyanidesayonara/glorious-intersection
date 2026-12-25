# Glorious Intersection

You are Traffic Conductor No. 7 in Standstill, capital of the State of Inertia. There are hardly any cars, a giant bronze statue sees everything, and there is a bee on your nose. Hold still.

A short comedy game for the browser. Two sticks are your two arms. Made for a controller with rumble; keyboard and touch also work.

## Play it from source

    npm install
    npm run dev

Then open the address it prints. Chrome or Edge give rumble; other browsers play without it.

| | Controller | Keyboard | Touch |
|---|---|---|---|
| Arms | both sticks | WASD and arrows | both thumbs |
| Turn | LB, RB | Q, E | turn yourself, or buttons |
| Swat | A | Space | flick the phone, or button |
| Whistle | RT | F | button |

## Work on it

- `npm run check` must print ALL OK before a commit.
- `node tools/play.mjs out/ silence blackout` drives the real page and saves a picture of each screen (needs `npx vite --port 5199` running).
- `node tools/listen.mjs` checks that the orchestra, the engines and the bee can be heard, against the same server.
- `node tools/layout.mjs` checks that nothing on the screen covers anything else, on phones, tablets and desktops.
- Merging into `main` publishes the game to https://cyanidesayonara.github.io/glorious-intersection/ once the check has passed. To publish again by hand, run the `check` workflow on `main` under Actions.
- Start reading at [AGENTS.md](AGENTS.md).

Models and licenses: [CREDITS.md](CREDITS.md).
