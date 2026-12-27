# Portfolio site

A one-page portfolio in React and TypeScript, built with Vite.

- `src/content.ts` holds all the text. Edit this to add a project or a skill.
- `src/App.tsx` turns that content into the page.
- `src/CareerBoard.tsx` draws the circuit board.
- `src/styles.css` holds the styles, including dark mode.
- `infra/site.yml` describes the AWS setup.
- `.github/workflows/deploy.yml` builds and deploys on each push to `main`.

You need Node 22 or newer.

```
npm install
npm run dev      # opens a live local copy
npm run build    # checks types and builds into dist/
```

To put it online, follow [DEPLOY.md](DEPLOY.md).
