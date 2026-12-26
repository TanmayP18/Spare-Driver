import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import {
  PhotoCompressionJob,
  finishPhotoCompression,
  registerPhotoCompressorHost,
} from '../utils/photoCompressor';

/** Tries the sharpest size first and steps down until the JPEG fits. */
const COMPRESSOR_HTML = `<!DOCTYPE html><html><body><script>
window.compress = function (id, uri, maxBytes) {
  var send = function (out) {
    window.ReactNativeWebView.postMessage(JSON.stringify({ id: id, uri: out }));
  };
  var img = new Image();
  img.onerror = function () { send(null); };
  img.onload = function () {
    try {
      var edges = [1024, 800, 640, 480, 360];
      var qualities = [0.75, 0.6, 0.45, 0.35];
      for (var e = 0; e < edges.length; e++) {
        var scale = Math.min(1, edges[e] / Math.max(img.width, img.height));
        var canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        for (var q = 0; q < qualities.length; q++) {
          var out = canvas.toDataURL('image/jpeg', qualities[q]);
          if ((out.length - out.indexOf(',') - 1) * 3 / 4 <= maxBytes) { send(out); return; }
        }
      }
      send(null);
    } catch (err) { send(null); }
  };
  img.src = uri;
};
</script></body></html>`;

/** Invisible; the WebView exists only while a photo is being compressed. */
export const PhotoCompressorHost: React.FC = () => {
  const [job, setJob] = useState<PhotoCompressionJob | null>(null);
  const webRef = useRef<WebView>(null);

  useEffect(() => registerPhotoCompressorHost(setJob), []);

  if (!job) return null;

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const { id, uri } = JSON.parse(event.nativeEvent.data);
      finishPhotoCompression(id, uri);
    } catch {
      finishPhotoCompression(job.id, null);
    }
  };

  return (
    <View
      style={styles.hidden}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <WebView
        key={job.id}
        ref={webRef}
        originWhitelist={['about:blank']}
        source={{ html: COMPRESSOR_HTML }}
        javaScriptEnabled
        onLoadEnd={() =>
          webRef.current?.injectJavaScript(
            `window.compress(${job.id}, ${JSON.stringify(job.dataUri)}, ${job.maxBytes}); true;`,
          )
        }
        onMessage={handleMessage}
        onError={() => finishPhotoCompression(job.id, null)}
        onRenderProcessGone={() => finishPhotoCompression(job.id, null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
