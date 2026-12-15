import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { Video, ResizeMode } from 'expo-av';
import { resolveVideoSource } from '../utils/videoSource';

interface VideoPlayerProps {
  url: string;
}

const NATIVE_LOAD_TIMEOUT_MS = 15000;

// Wrap the embed URL in a full-bleed iframe. Loading a YouTube/Drive embed as
// the top-level document renders viewer chrome and a letterboxed player;
// inside an iframe it renders a clean, container-filling player.
const toEmbedHtml = (src: string) => `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
    <style>
      html, body { margin: 0; padding: 0; height: 100%; background: #000; overflow: hidden; }
      iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0; }
    </style>
  </head>
  <body>
    <iframe src="${src}" allow="autoplay; fullscreen" allowfullscreen></iframe>
  </body>
</html>`;

const EmbedPlayer: React.FC<{ src: string }> = ({ src }) => (
  <WebView
    source={{ html: toEmbedHtml(src), baseUrl: 'https://localhost' }}
    style={styles.fill}
    originWhitelist={['*']}
    allowsFullscreenVideo
    allowsInlineMediaPlayback
    mediaPlaybackRequiresUserAction={false}
    javaScriptEnabled
    scrollEnabled={false}
    setBuiltInZoomControls={false}
  />
);

const NativePlayer: React.FC<{ uri: string; onFail: () => void }> = ({ uri, onFail }) => {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (loaded) return;
    const id = setTimeout(onFail, NATIVE_LOAD_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [loaded, onFail]);

  return (
    <>
      <Video
        source={{ uri }}
        style={styles.fill}
        resizeMode={ResizeMode.CONTAIN}
        useNativeControls
        shouldPlay={false}
        onLoad={() => setLoaded(true)}
        onError={onFail}
      />
      {!loaded && <ActivityIndicator style={StyleSheet.absoluteFill} color="#fff" />}
    </>
  );
};

/** Inline 16:9 exercise video, sized to its container (not the window). */
export const VideoPlayer: React.FC<VideoPlayerProps> = ({ url }) => {
  const source = useMemo(() => resolveVideoSource(url), [url]);
  const [nativeFailed, setNativeFailed] = useState(false);
  const onNativeFail = useCallback(() => setNativeFailed(true), []);

  useEffect(() => setNativeFailed(false), [url]);

  let player: React.ReactNode;
  if (source.kind === 'native' && !nativeFailed) {
    player = <NativePlayer uri={source.streamUrl} onFail={onNativeFail} />;
  } else {
    const src = source.kind === 'embed' ? source.embedUrl : source.fallbackEmbedUrl ?? source.streamUrl;
    player = <EmbedPlayer src={src} />;
  }

  return <View style={styles.container}>{player}</View>;
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  fill: {
    flex: 1,
  },
});
