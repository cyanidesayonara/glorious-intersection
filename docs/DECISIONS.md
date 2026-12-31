# Decisions

1. **Browser first: TypeScript, three.js, Vite.** The game must open from a link and still look expensive. Godot, which the leash games use, has no web build with its high-end renderer, so it would have cost either the link or the face. A desktop wrapper can come later from the same build.
2. **Rules are separate from pictures.** `src/sim` and `src/data` import nothing visual, enforced by `tools/check.mjs`. Bots play every shift in tests in about two seconds.
3. **Assets are made by scripts.** `tools/assets` paints and exports everything. No photographs, no store assets, no scans of a recognizable person.
4. **One head, many people.** Faces are blends of one scanned-shape model, and one painted skin is re-tinted. That is why the player can choose any face and why the relatives look related.
5. **Faces are numbered, complexions are named after food.** The form never names an ethnicity.
6. **The moustache is refused.** It belongs to the Marshal.
7. **Nobody dies.** People are "selected" for turnips or mulch, by letter, and replaced in the photograph by a plant. A first-class shift brings one back.
   The country is the State of Inertia. Its neighbors follow Chaplin's Tomainia and Bacteria: ailments that sound like places, never a real country or language.
8. **Failing is a cone, not a wall.** A cone costs a relative and the shift does not count, but it can be worked again at once.
9. **The game ends indoors.** Promotion is the ending, it cannot be failed, and it is quiet on purpose.
10. **Two views share one picture.** The road and the face are drawn into one high-range target with one glow and film pass. The face view draws only the people layer.
11. **Everybody moves the same.** Men and women of every build share one set of arms, legs and exercises. Only the measurements, the face and the hair differ.
12. **You are not a General.** The conductor wears what a traffic officer wears. The medals are all on the statue. What is on your chest you have won, and it is very small.
