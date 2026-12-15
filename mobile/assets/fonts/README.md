# Bundled fonts

Loaded in `mobile/App.tsx` with `useFonts`. The key is the font's PostScript name, which is
also the name theme presets use in `nativeFonts` (`packages/theme/src/presets.ts`). Android
keeps these names in `androidFontFallback` via `BUNDLED_FONTS`, so add new ones there too.

| File | Used by | Source |
|---|---|---|
| `Orbitron-Regular/Medium/SemiBold/Bold/ExtraBold/Black.ttf` | Every preset (all text) | https://fonts.google.com/specimen/Orbitron |

Adding a font: take it from the `ofl/` folder of https://github.com/google/fonts, cut a variable
file into one static file per weight (`fonttools varLib.instancer --update-name-table
Font[wght].ttf wght=700`), keep its OFL licence here as `OFL-<name>.txt`, and use the files as
published. Don't scale glyphs inside a font file to change its visual size: the line box grows
with them, and iOS clips the top of every letter wherever a style sets a fixed `lineHeight`.
