/**
 * Web-only: Mirror-Status der Kamera-Vorschau ermitteln.
 *
 * expo-camera Web spiegelt das <video> per CSS (scaleX(-1)), sobald
 * `native.type === front` ist — und fällt auf 'front' zurück, wenn der
 * Track keine `facingMode`-Settings meldet (typisch für USB-Webcams).
 * `takePictureAsync` spiegelt das Foto aber nur, wenn `isImageMirror`
 * gesetzt ist. Damit Vorschau und Foto deckungsgleich bleiben (und die
 * Overlay-Mapping stimmt), muss das Capture-Mirror dem Vorschau-Mirror
 * nachgebildet werden.
 */
export function isWebPreviewMirrored(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  const video = document.querySelector('video');
  if (!video) {
    return false;
  }
  const transform = getComputedStyle(video).transform;
  // Horizontal gespiegelt: matrix(-1, 0, 0, 1, 0, 0)
  return transform.startsWith('matrix(-1');
}
