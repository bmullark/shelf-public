export type VideoSource =
  | { kind: 'embed'; embedUrl: string }
  | { kind: 'native'; streamUrl: string; fallbackEmbedUrl?: string };

const YOUTUBE_PATTERNS = [
  /youtube\.com\/watch\?(?:.*&)?v=([^&#]+)/,
  /youtu\.be\/([^?&#/]+)/,
  /youtube\.com\/shorts\/([^?&#/]+)/,
  /youtube\.com\/embed\/([^?&#/]+)/,
];

const DRIVE_PATTERNS = [
  /drive\.google\.com\/file\/d\/([^/?#]+)/,
  /drive\.google\.com\/(?:open|uc)\?(?:.*&)?id=([^&#]+)/,
];

const DIRECT_VIDEO = /\.(mp4|m4v|mov|webm|m3u8)(\?|#|$)/i;

/**
 * How to play an exercise video link. Google Drive files stream into the
 * native player: Drive's `/preview` page sizes itself for a desktop viewport
 * and overflows a phone-width WebView on Android (clipped frame, dark overlay,
 * controls off-screen). The embed stays as a fallback for files Drive won't
 * stream directly.
 */
export const resolveVideoSource = (url: string): VideoSource => {
  for (const re of YOUTUBE_PATTERNS) {
    const m = url.match(re);
    if (m) return { kind: 'embed', embedUrl: `https://www.youtube.com/embed/${m[1]}?playsinline=1` };
  }
  for (const re of DRIVE_PATTERNS) {
    const m = url.match(re);
    if (m) {
      return {
        kind: 'native',
        streamUrl: `https://drive.usercontent.google.com/download?id=${m[1]}&export=download&confirm=t`,
        fallbackEmbedUrl: `https://drive.google.com/file/d/${m[1]}/preview`,
      };
    }
  }
  if (DIRECT_VIDEO.test(url)) return { kind: 'native', streamUrl: url };
  return { kind: 'embed', embedUrl: url };
};
