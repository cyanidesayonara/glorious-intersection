# Architecture

    data/   names, days, people, stories: words and scripts
    sim/    traffic, bee, shift, desk: rules only, no page and no pictures
    view/   three.js: stage (rendering), city, statue, office, conductor, head, bee, vehicles
    audio/  synthesized effects and the State Orchestra
    app/    main (screens and loop), world (sim to view), hud, portrait, save, input

**A shift** (`sim/shift.ts`) runs a generator from `data/days.ts`. A script says things, spawns cars, demands poses and waits. The shift reports what happened through `Reporter`; it never plays a sound itself. `level` (0 to 1 across the ten days) scales drift, statue timing, patience, penalties and how much a bee tolerates.

**World** (`app/world.ts`) reads the shift every frame and moves the models. It answers one question for the sim: where the nose, gloves and hat are, so the bee can land on them.

**Stage** (`view/stage.ts`): shadow pass, mirrored pass for the wet road, main view, then a second shadow pass and the face view with its own portrait sun. Then glow, tone mapping and grain. It lowers its own resolution when frames run late.

**Units:** the city is in meters, people in centimeters scaled by 0.01. The conductor stands at the origin facing -Z. Sides are 0 front, 1 right, 2 behind, 3 left, counted from heading 0.

**Assets:** set `ICT_FACEKIT` to a clone of ICT-FaceKit, `MAKEHUMAN` to one of makehuman and `ASSET_CACHE` to a scratch folder, then run `build_heads.py`, `build_hand.py` or `build_tiles.py` in `tools/assets` (numpy, numba, scipy, Pillow, bpy).

**Benches** (dev server only): `look.html` for the face, bee, hand and uniform, `city.html` for the city.
