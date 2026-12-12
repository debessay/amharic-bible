# መጽሐፍ

Offline Amharic Bible for phone and desktop. It reads four public-domain texts side by side:

- Amharic Bible (1954 E.C.)
- SERA edition by Aklilu Debessay
- KJV
- World English Bible (Public Domain)

Geez Gofa C by Gofa Studio is the Amharic face (SIL Open Font License).

Bookmarks, highlights, notes, and the last chapter stay in this browser. Nothing is sent to a server.

## Scripts

```bash
npm install
npm run dev
npm run build
npm run preview
```

`npm run build` parses `sources/*.txt` into `public/bible/` and emits a service worker that precaches the app shell, fonts, and all four translations.

## GitHub Pages

Pushing `main` runs `.github/workflows/deploy.yml`. The build sets `VITE_BASE_PATH` to `/<repository-name>/`, so the site is served at `https://<user>.github.io/<repository-name>/` (for example `https://debessay.github.io/amharic-bible/`).

In the repository settings, set Pages → Build and deployment → Source to **GitHub Actions**.

To preview that subpath locally:

```bash
VITE_BASE_PATH=/amharic-bible/ npm run build
```

Leave `VITE_BASE_PATH` unset for a relative `./` build, which also works under a subpath and is what Capacitor should use.

## Phone

Church members can open the live site at [https://debessay.github.io/amharic-bible/](https://debessay.github.io/amharic-bible/) and install it on a phone home screen. The production build is an installable PWA: `apple-mobile-web-app-capable`, a web app manifest, safe-area insets, and a service worker.

- **iPhone (Safari):** open the site, tap **Share**, then **Add to Home Screen**.
- **Android (Chrome):** open the site, tap the browser menu (⋮), then **Install app** or **Add to Home screen**.

## Capacitor

The UI is a static client with a relative base and hash routes, so the same `dist/` folder can be wrapped later:

```bash
npm run build
npx cap add ios
npx cap add android
npx cap copy
```

`capacitor.config.json` already points `webDir` at `dist`.

## Sources

`sources/` keeps the 31,102 verse lines only. Module footers are not part of this repository. A few Amharic reference labels in the 1954 file disagree with the King James verse on that line (a merged paragraph, or a repeated number). The reader keeps King James line order so the four translations stay aligned.
