# Architecture

    data/   names, days, people, stories: words and scripts
    sim/    traffic, bee, shift, desk: rules only, no page and no pictures
    view/   three.js: stage (rendering), city, statue, office, conductor, head, bee, vehicles
    audio/  synthesized effects and the State Orchestra
    app/    main (screens and loop), world (sim to view), hud, portrait, save, input

**A shift** (`sim/shift.ts`) runs a generator from `data/days.ts`. A script says things, spawns cars, demands poses and waits. The shift reports what happened through `Reporter`; it never plays a sound itself. `level` (0 to 1 across the sixteen shifts) scales drift, statue timing, patience, penalties and how much a bee tolerates.

**The routine** (`sim/routine.ts`) is the dance on Compulsory Rest. `DRILL` in `data/days.ts` writes it in a small notation, one word a beat, explained above `Routine.plan`. Buttons are judged by their distance to the beat, arms by where they are once it has come, because an arm needs time to travel. The music follows the beat of the sim, never the other way round. `app/lane.ts` draws the cards and `view/troupe.ts` the citizens who copy.

**Urges** (`sim/urges.ts`): the smile tires, the nose itches, the breath runs out. An itch waits just short of a sneeze until there have been 1.6 unseen seconds to scratch it, so it can never cost a mark that nobody could avoid.

**Marks and prizes:** `stats.marks` counts offences that were named on the screen. Horns are not marks. None at all wins the prize of the shift (`data/prizes.ts`), kept in the save as `prizes`.

**World** (`app/world.ts`) reads the shift every frame and moves the models. It answers one question for the sim: where the nose, gloves and hat are, so the bee can land on them.

**His gaze:** `Shift.watch` and `Shift.returning` decide it. The arch sign (`view/gazeSign.ts`), the eyes and beam (`view/statue.ts`) and the label (`app/hud.ts`) only show it, and must always agree.

**The coach** (`data/coach.ts`) stands behind the player on the first two shifts. When nothing moves for a few seconds it says what to do, and keeps saying it until that car has gone. `tests/coach.test.ts` plays newcomers who know only what the hints say; any change to First Day must still get them through.

**Sound** has no files: `audio/audio.js` makes noises, `audio/music.js` plays the scores a moment ahead of time and must be updated every frame. Each road has its own engine, placed where the car is, so fog can be worked by ear. `node tools/listen.mjs` measures that everything which should be heard can be; no other test would notice silence.

**Rumble** (`app/rumble.ts`): the sim names what happened (`Bump`), `PATTERNS` says how each feels, and `app/feel.ts` reads what goes on all the time, like a heavy arm or a bee. The two are mixed into four motors: heavy, light, left trigger, right trigger. Triggers without motors are felt in the grips instead. A browser ends an effect when the next one starts, so everything is sent in short slices.

**The rehearsal** (`World.rehearse`) draws everything once behind the loading screen, so that no shader is prepared in the middle of a shift. Whatever is made later but looks different from everything before (a puff of dust, a prize) needs a hidden example in the scene. `Stage.hold` keeps shaders that nobody wears at the moment. `node tools/stall.mjs 0 3` plays shifts 0 to 3 badly and reports everything that is made or fetched while playing; it must find nothing.

**The uniform** (`view/uniform.ts`) is cut to measurements (`view/cut.ts`), dyed with seams and shadows (`view/dye.ts`) and hung on the same arms and legs for everybody (`view/limbs.ts`), so whoever wears it moves the same. Prizes are models on ribbon (`view/prizes.ts`), pinned on by `World.wear`. `view/body.ts` is the General's coat with all the medals, and only his statue and his car use it. No red armbands: they belong to a real country.

**What lies on what:** the strap is lifted off the jacket by whatever `lies` under it, so a new layer on the chest has to be added there. `view/skirt.ts` swings the jacket below the belt away from the thighs; anything sewn to that part goes through `Skirt.add`, or it stays behind.

**Necks and arms:** every collar is cut around `COLLAR` (`view/cut.ts`), and `fit` in `view/faceData.ts` draws the neck of each scan into it, with a plain `throat` where the scan ends too early. `view/reach.ts` decides where an arm goes for any position of the sticks; an arm that points across goes in front of the body. `tests/reach.test.ts` tries all of them on every build, so change it there and nowhere else.

**Women** share the eight scanned faces. `finer` in `view/madam.ts` moves the bones once, when a face is made, and must leave the eyelids where they are. The same file makes the bun; `Head.grow` combs the hair towards it.

**The film** after the form is `data/film.ts` (words and lengths) and `view/film.ts` (where the camera stands). `World.film` holds the current shot; portraits go through the face camera, because it brings its own lamp.

**Far and near:** the road camera sees the conductor from behind, eight metres away, so `Head.distance` keeps eyes, lashes, beard and teeth on the `PEOPLE` layer and swaps the cap for a coarse copy. Shadows and the mirror follow the camera's layers, so they save the same. Photographs and menus ask for `near`. The statue and the visitor are always far: `coarsen` (`view/weld.ts`) merges points that would share a pixel. A new camera that comes close has to say so.

**Phone motion** (`app/motion.ts`): turning about the vertical becomes `turnL` and `turnR`, a flick becomes `swat`, and shaking is added to the stick speed the bee judges, so the sim knows nothing of phones. It pauses during ceremonies, when the script decides which way he faces, and while the phone's own vibration runs. The buttons only go once the phone has shown that it has sensors. Sensors need https.

**Stage** (`view/stage.ts`): shadow pass, mirrored pass for the wet road, main view, then a second shadow pass and the face view with its own portrait sun. Then glow, tone mapping and grain. It lowers its own resolution when frames run late.

**Shaders:** a negative number raised to a power has no defined answer. The software renderer used for pictures forgives it; many real cards do not. Values passed to a thin triangle can be read outside it, so clamp before `pow`. After touching a shader, run the scenes with `STRICT=1 node tools/play.mjs`, which reports every pixel that depends on it.

**Units:** the city is in meters, people in centimeters scaled by 0.01. The conductor stands at the origin facing -Z. Sides are 0 front, 1 right, 2 behind, 3 left, counted from heading 0.

**Assets:** set `ICT_FACEKIT` to a clone of ICT-FaceKit, `MAKEHUMAN` to one of makehuman and `ASSET_CACHE` to a scratch folder, then run `build_heads.py`, `build_hand.py` or `build_tiles.py` in `tools/assets` (numpy, numba, scipy, Pillow, bpy).

**Benches** (dev server only): `look.html` for the face, bee, hand and uniform, `city.html` for the city.

**Sharpness** (`view/pace.ts`) lowers the resolution when frames run late. It remembers what was too much, so it settles, and it gives up lowering when that does not help. It only counts frames, so `tests/pace.test.ts` can play a slow graphics card. The pictures keep their size and only a corner of them is used (`Stage.use`), because new ones cost hundreds of megabytes at the worst moment. `World.fit` measures the most expensive picture behind the loading screen and chooses the quality to begin with.

**Press photographs** stay on the graphics card until the shift is over (`Stage.expose`, `Stage.negative`). Fetching a picture makes everything wait, so nothing may be fetched during a shift, and nobody is photographed twice for the same offense.

**Ordinary hands** (`tests/human.test.ts`) play every shift knowing only what the screen shows, a third or three quarters of a second late, on a controller and on keys. `npx vitest run tests/human.test.ts --silent=false --reporter=verbose` prints the dignity each shift leaves, which is the quickest look at what a change did to the difficulty. It says nothing about feel.

**Buttons are taught one at a time.** The title screen shows the arms and turning. `TAUGHT` in `data/days.ts` says which shift explains each of the others, and `Hud.hint` shows a button the moment a hint first names it (`knows-swat` and so on, on the body). Until then the touch button, its line on the pause screen and anything on paper about the bee stay hidden. `tests/copy.test.ts` keeps the first screens from giving it away.

**The loading screen** moves by CSS transforms only, each in its own element, because the script is busy for most of a second at a time while it builds the city.

**The shoulder boards** (`view/board.ts`) are draped over the sleeve from the collar out, a small step at a time. A stiff board stood off the shoulder in some pose or other.

**Page 9** (`data/review.ts`, shown by `app/review.ts`) is written from `Shift.stats.faults`, which counts every named offense by the words that pop up on the screen. Each name needs a sentence in `OFFENSES`; `tests/review.test.ts` finds the ones without.

**The baton** (`view/baton.ts`) hangs on the left glove, because the right hand salutes. Whatever else the left hand is given (`Shift.prop`) takes its place. Gloves have the back of the hand along +X on the left and -X on the right, and the thumb along +Z on both; `hand.bin` is the other way round and is turned when it is loaded.
