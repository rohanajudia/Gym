# Gym coach

A workout planner, guided session and lifting log, built with React and TypeScript. It works offline and installs to a phone's home screen. Workouts are saved only on the phone that logged them.

```
npm install
npm run dev      # try it locally
npm test         # plan, reminders, saved data and build tests
npm run build    # checks types and writes the finished app to dist/
npm run theme    # after a change to src/themes/gym/gymTheme.ts
```

- `src/data` has the exercises, workouts, setup questions and guide.
- `src/logic` builds plans, reads the log and cleans saved data. It has no React in it, so it is easy to test.
- `src/store.ts` holds all app data. Saving goes through its `storage` object, so an online account can be added there later.
- `src/screens` and `src/components` are what you see.
- `src/themes/gym` gives the controls their colours, type and sizes. Only `gymTheme.ts` is written by hand; `npm run theme` makes the rest.
- `src/demo` draws the moving exercise figures, and `src/gl` the 3D barbell.
- `about` and `src/about` are the landing page, with its pictures in `public/about`.
- `src/sw.js` keeps the app working offline. The build fills in its version and file list. An update only downloads the files that changed.
- `vite.astryx.ts` leaves out the Astryx styles this app does not use, and rewrites the rest so older phones can read them.

Buttons, tabs, switches, segmented choices, progress bars and sheets come from [Astryx](https://github.com/meta/astryx), Meta's open-source design system (MIT). Look a control up with `npx astryx component Button`.

Data from the first version of the app is brought up to date in `src/logic/saved.ts` when the app opens.
The fonts are Barlow and Barlow Condensed, under the SIL Open Font License in `public/fonts/OFL.txt`.

To host it on Cloudflare, connect this repository to a Worker named `gym` with `npx wrangler deploy` as the deploy command.
It builds the app first.
