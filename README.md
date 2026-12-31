# Gym coach

A workout planner, guided session and lifting log, built with React and TypeScript. It works offline and installs to a phone's home screen. Workouts are saved only on the phone that logged them.

```
npm install
npm run dev      # try it locally
npm test         # plans, free workouts, muscles, reminders, saved data and build tests
npm run build    # checks types and writes the finished app to dist/
npm run theme    # after a change to src/themes/gym/gymTheme.ts
```

- `src/data` has the exercises, workouts, setup questions and guide.
- `src/logic` builds plans, reads the log and cleans saved data. It has no React in it, so it is easy to test.
- `src/store.ts` holds all app data. Saving goes through its `storage` object, so an online account can be added there later.
- `src/screens` and `src/components` are what you see. "Train any muscle" is `Custom.tsx` (muscles and exercises), then `Review.tsx` (the summary) and `Workout.tsx`, which also runs the weekly plan.
- `src/data/regions.ts` has the 24 muscle groups of the body, and `src/data/details.ts` what each exercise trains, how hard it is, common mistakes and safety. `src/logic/custom.ts` picks and orders exercises from them.
- `src/themes/gym` gives the controls their colours, type and sizes. Only `gymTheme.ts` is written by hand; `npm run theme` makes the rest.
- `pictures` has the list of exercise pictures and the script that fetches them. `npm run build` downloads them once from the [RepDB dataset](https://github.com/sergei-argutin/exercise-dataset), takes off the background and writes them to `public/pictures`. That folder is not in Git, because the pictures may be used in the app but not passed on. An exercise without a picture shows the muscle it trains.
- `src/gl` draws the 3D barbell and the 3D muscle figure in plain WebGL 2, without a 3D library. The figure's files are in `src/body` and load only when its screen opens. Phones that can't draw it get the same body as a flat map that works the same way.
- `tools/body` rebuilds the figure from its source. The app builds without it.
- `about` and `src/about` are the landing page, with its pictures in `public/about`.
- `src/sw.js` keeps the app working offline. The build fills in its version and file list. An update only downloads the files that changed.
- `vite.astryx.ts` leaves out the Astryx styles this app does not use, and rewrites the rest so older phones can read them.

Buttons, tabs, switches, segmented choices, progress bars and sheets come from [Astryx](https://github.com/meta/astryx), Meta's open-source design system (MIT). Look a control up with `npx astryx component Button`.

Data from the first version of the app is brought up to date in `src/logic/saved.ts` when the app opens.
The fonts are Barlow and Barlow Condensed, under the SIL Open Font License in `public/fonts/OFL.txt`.

The muscle figure is adapted from [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html), © The Database Center for Life Science, licensed under CC Attribution 4.0 International. This version of it is shared under CC BY-SA 4.0. The credit, the changes and the terms are in `public/licenses/muscle-figure.txt`; keep that file with it.

[Exercise data by RepDB (repdb.co)](https://repdb.co). This link has to stay visible in the app, on the landing page or here. The terms and what was changed are in `public/licenses/exercise-pictures.txt`.

To host it on Cloudflare, connect this repository to a Worker named `gym` with `npx wrangler deploy` as the deploy command.
It fetches the exercise pictures and builds the app first.
