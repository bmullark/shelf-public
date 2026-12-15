/**
 * Dev API URL. An explicit `EXPO_PUBLIC_API_URL` wins; otherwise use the host
 * Metro served the bundle from (Expo's `hostUri`, e.g. "192.168.2.4:8081"), so
 * the app follows the Mac's current LAN IP. Tunnels need the explicit override.
 */
export function devApiUrl(hostUri: string | null | undefined, override?: string, port = 5000): string {
  if (override) return override;
  const host = hostUri?.split(':')[0];
  return `http://${host || 'localhost'}:${port}/api`;
}
