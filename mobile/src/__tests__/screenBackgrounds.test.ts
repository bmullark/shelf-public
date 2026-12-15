import fs from 'fs';
import path from 'path';

const SCREENS = path.join(__dirname, '..', 'screens');

// Screens sit on the page background (`roles.bg`); `surface` is for cards and can be translucent (Shelf).
const ROOT_ON_SURFACE = [
  /flex: 1, backgroundColor: theme\.roles\.surface\b/,
  /styles\.container, \{ backgroundColor: theme\.roles\.surface\b/,
  /backgroundColor: theme\.roles\.surface, paddingTop: insets\.top/,
];

describe('screen backgrounds', () => {
  it('no screen root uses the surface role as its page background', () => {
    const offenders = fs
      .readdirSync(SCREENS)
      .filter((f) => f.endsWith('.tsx'))
      .filter((f) => {
        const src = fs.readFileSync(path.join(SCREENS, f), 'utf8');
        return ROOT_ON_SURFACE.some((re) => re.test(src));
      });
    expect(offenders).toEqual([]);
  });
});
