# Steam Currency Converter

Steam Currency Converter merges the existing Steam and SteamDB userscript behavior into a single Manifest V3 Chrome extension. The first release performs manual USD -> TRY conversion on supported Steam store surfaces and SteamDB sales tables, while keeping the settings model ready for additional currencies and UI languages.

## Current scope

- Steam store price blocks, DLC rows, bundles, dropdown price text, and search suggestion prices
- SteamDB sales table price cells with re-render-safe conversion
- Manual USD -> TRY rate management from popup and options pages
- Turkish and English extension UI
- Future-ready target currency setting with TRY active today, USD and EUR reserved for later releases

## Load the extension

1. Open Chrome and navigate to `chrome://extensions`.
2. Enable Developer mode.
3. Choose Load unpacked.
4. Select this repository root.

## Settings behavior

- The extension stores a single `settings` object in `chrome.storage.sync`.
- Changing the manual rate in popup or options updates open Steam and SteamDB tabs through `chrome.storage.onChanged` listeners.
- Selecting USD or EUR keeps the preference in storage, but live page conversion remains disabled until those pairs are implemented.

## Development

- Run `npm test` to validate the shared parsing and settings helpers.
- Run `npm run build` to generate a production-ready `dist/` folder for Chrome loading.
- Run `npm run build:dev` when you want readable bundles during local iteration.
- The original reference scripts remain in `steam.js` and `steamdb.js`.

## Build output

- Source files remain in the repository root for editing.
- Webpack emits a self-contained `dist/` folder with bundled content scripts and UI scripts.
- If you use npm packages at runtime, load the unpacked extension from `dist/` instead of the repository root.

## Manual smoke checklist

1. Verify `$10.49`, `$ 10.49`, and `$10.49 USD` strings convert only once on Steam.
2. Check Steam store home cards, a product page, DLC list, bundle section, and search suggestions.
3. Check the SteamDB sales table after sorting or filtering.
4. Update the rate from popup or options and confirm open tabs refresh their rendered prices.
5. Switch the UI language between Turkish and English and confirm the choice persists.
6. Load the unpacked extension from `dist/` after `npm run build` and recheck popup/options navigation.

## Git handoff

Run these commands after you are ready to create the local repository history:

```powershell
git init
git add .
git commit -m "feat: initial Steam Currency Converter extension"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

If you already created the remote repository on GitHub, replace `<your-github-repo-url>` with the HTTPS or SSH URL for that repository.