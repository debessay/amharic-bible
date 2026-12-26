# መጽሐፍ

Offline Amharic Bible for phone and desktop. Open it here:

**https://debessay.github.io/amharic-bible/**

The companion book **አዲስ ልደት / Adis Ldet** by Bishop Teklemariam Gezahegn is here:

**https://debessay.github.io/amharic-bible/adis-ldet/**

It reads four public-domain texts side by side:

- Amharic Bible (1954 E.C.)
- SERA edition by Aklilu Debessay
- KJV
- World English Bible (Public Domain)

Geez Gofa C by Gofa Studio is the Amharic face (SIL Open Font License).

Bookmarks, highlights, notes, and the last chapter stay on your device. Nothing is sent to a server. After the first visit, the app works without internet.

## Install on your phone

Add the site to your home screen so it opens like any other app.

### iPhone

1. Open Safari and go to https://debessay.github.io/amharic-bible/
2. Tap the **Share** button (the square with an arrow pointing up).
3. Scroll the menu and tap **Add to Home Screen**.
4. Tap **Add**. The መጽሐፍ icon appears on your home screen.

Open that icon next time. You do not need the App Store.

### Android

1. Open Chrome and go to https://debessay.github.io/amharic-bible/
2. Tap the **menu** (three dots) in the corner.
3. Tap **Install app** or **Add to Home screen**.
4. Confirm. The መጽሐፍ icon appears on your home screen.

If Chrome asks for permission to install, tap **Install**. Open the icon next time. You do not need the Play Store.

Wait until the first chapter finishes loading before you leave the page. That download is what lets the Bible open later with no signal.

## Scripts

```bash
npm install
npm run dev
npm run build
npm run preview
```

`npm run build` parses `sources/*.txt` into `public/bible/` and emits a service worker that precaches the app shell, fonts, and all four translations.

## GitHub Pages

Pushing `main` runs `.github/workflows/deploy.yml`. The build sets `VITE_BASE_PATH` to `/<repository-name>/`, so the live site is https://debessay.github.io/amharic-bible/

GitHub Pages is already enabled for this repository. The workflow publishes the build, with GitHub Actions as the source.

To preview that subpath locally:

```bash
VITE_BASE_PATH=/amharic-bible/ npm run build
```

Leave `VITE_BASE_PATH` unset for a relative `./` build, which also works under a subpath and is what Capacitor should use.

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
