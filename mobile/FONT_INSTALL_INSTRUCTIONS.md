# Install Orbitron Font on Mobile

## Quick Steps

### Option 1: Download Individual Weight Files (Recommended)

1. Visit https://gwfh.mranftl.com/fonts/orbitron
2. Select the weights you need:
   - Regular (400)
   - Medium (500)
   - Semi Bold (600)
   - Bold (700)
   - Extra Bold (800)
   - Black (900)
3. Click "Download" button
4. Extract the ZIP file
5. Copy all `.ttf` files to `mobile/assets/fonts/`

### Option 2: Use Google Fonts Variable Font

If you only get the variable font from Google Fonts:

1. Go to https://fonts.google.com/specimen/Orbitron
2. Click "Download family"
3. Extract the ZIP
4. You'll need to rename or extract weights from the variable font

**For React Native, we need static .ttf files, not variable fonts.**

## Verify Installation

After placing the fonts in `mobile/assets/fonts/`, restart the Expo dev server:

```bash
cd mobile
npx expo start --clear
```

The app will load Orbitron automatically.

## Files Required

```
mobile/assets/fonts/
├── Orbitron-Regular.ttf
├── Orbitron-Medium.ttf
├── Orbitron-SemiBold.ttf
├── Orbitron-Bold.ttf
├── Orbitron-ExtraBold.ttf
└── Orbitron-Black.ttf
```

## Alternative: Use System Default for Now

If you want to test without downloading fonts, you can temporarily comment out the font loading in `App.tsx`:

```typescript
// Comment out the useFonts hook
// const [fontsLoaded] = useFonts({...});

// And replace the loading check with:
const fontsLoaded = true;
```

This will use the system default font until you install Orbitron.
