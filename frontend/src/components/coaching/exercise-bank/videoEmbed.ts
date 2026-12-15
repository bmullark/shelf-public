/**
 * Converts a YouTube / YouTube Shorts / Google Drive share link into an
 * embeddable iframe URL, or null when the link isn't one we can embed.
 */
export function videoEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^www\.|^m\./, '');

  if (host === 'youtu.be') {
    const id = parsed.pathname.slice(1).split('/')[0];
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }
  if (host === 'youtube.com') {
    const shorts = parsed.pathname.match(/^\/(?:shorts|embed)\/([^/?]+)/);
    const id = shorts ? shorts[1] : parsed.searchParams.get('v');
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }
  if (host === 'drive.google.com') {
    const id = parsed.pathname.match(/\/file\/d\/([^/]+)/)?.[1] ?? parsed.searchParams.get('id');
    return id ? `https://drive.google.com/file/d/${id}/preview` : null;
  }
  return null;
}
