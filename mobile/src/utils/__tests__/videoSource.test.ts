import { resolveVideoSource } from '../videoSource';

describe('resolveVideoSource', () => {
  it.each([
    'https://www.youtube.com/watch?v=abc123',
    'https://www.youtube.com/watch?feature=share&v=abc123',
    'https://youtu.be/abc123?t=5',
    'https://youtube.com/shorts/abc123',
    'https://www.youtube.com/embed/abc123',
  ])('embeds YouTube link %s', (url) => {
    expect(resolveVideoSource(url)).toEqual({ kind: 'embed', embedUrl: 'https://www.youtube.com/embed/abc123?playsinline=1' });
  });

  it.each([
    'https://drive.google.com/file/d/FILE_1/view?usp=sharing',
    'https://drive.google.com/file/d/FILE_1/preview',
    'https://drive.google.com/open?id=FILE_1',
    'https://drive.google.com/uc?export=download&id=FILE_1',
  ])('streams Google Drive link %s natively with an embed fallback', (url) => {
    expect(resolveVideoSource(url)).toEqual({
      kind: 'native',
      streamUrl: 'https://drive.usercontent.google.com/download?id=FILE_1&export=download&confirm=t',
      fallbackEmbedUrl: 'https://drive.google.com/file/d/FILE_1/preview',
    });
  });

  it('plays direct video files natively', () => {
    expect(resolveVideoSource('https://cdn.example.com/clip.mp4?sig=1')).toEqual({ kind: 'native', streamUrl: 'https://cdn.example.com/clip.mp4?sig=1' });
  });

  it('falls back to embedding anything else', () => {
    expect(resolveVideoSource('https://vimeo.com/123')).toEqual({ kind: 'embed', embedUrl: 'https://vimeo.com/123' });
  });
});
