# AGENTS.md: Glorious Intersection

You direct traffic with two sticks in a made-up dictatorship, and hold still while a bee sits on your nose. Read in this order: `docs/VISION.md`, `docs/DECISIONS.md` (settled, do not re-argue), `docs/ARCHITECTURE.md`, `docs/BACKLOG.md` (take the top item you can).

## Rules

- `npm run check` prints ALL OK before every commit.
- Look at what you changed. `node tools/play.mjs <out prefix> <scene>` steps the real page by hand and saves pictures. Add a scene for anything new a player sees.
- Every shift can be finished without a mark. The careful bot in `tests/shift.test.ts` proves it; a new shift gets the same test.
- Commits are authored by Santtu Nykänen only. No co-author trailers and no AI or tool acknowledgements anywhere.
- Work on feature branches and open pull requests into `main`; never push or merge directly to `main`. Whatever is merged goes live by itself.
- No emoji. Plain comments that state a constraint or a reason. American English in code and docs; the game's own notices may be as British as they like.
- No file over 600 lines. No pictures from tools in git.
- What players would notice goes in `changelog.d/<topic>.md`, one line each. No handover files: the backlog and these docs carry the state.
- The humor is dry and aimed at power. No blood, no real country, no real leader. Faces portray nobody.
- Only a person can judge feel. Anything about timing, difficulty, rumble or sound is a proposal until Santtu has played it.
- Parts that never move are joined by `weld` (`src/view/weld.ts`). Wrap anything that moves on its own in `live(...)`, or it will freeze in place.
- `node tools/journey.mjs 0 2` plays shifts 0 to 2 through the real page with a pretend controller. Split it into ranges and run them side by side; all sixteen in one go takes minutes.
