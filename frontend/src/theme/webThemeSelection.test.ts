import { selectionFromUrl, shareUrl } from './webThemeSelection';

describe('theme links', () => {
  it('round-trips a preset with tweaks through a share link', () => {
    const url = shareUrl(
      { presetId: 'sage', overrides: { shape: { radiusCard: 4 }, roles: { accent: '#ff0000' } } },
      'https://app.example/home',
    );
    expect(selectionFromUrl(new URL(url).search)).toEqual({
      presetId: 'sage',
      overrides: { shape: { radiusCard: 4 }, roles: { accent: '#ff0000' } },
    });
  });

  it('ignores unknown presets and bad tweaks', () => {
    expect(selectionFromUrl('?theme=missing')).toBeNull();
    expect(selectionFromUrl('?theme=ember&tweaks=%%%')).toEqual({ presetId: 'ember' });
    expect(selectionFromUrl('')).toBeNull();
  });
});
