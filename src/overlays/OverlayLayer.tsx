/**
 * OverlayLayer: legt das Linien-Skelett über die Kamera-Vorschau.
 *
 * Mapping: Die Key Points liegen in Foto-Bildkoordinaten (vom
 * takePictureAsync-Frame); die Vorschau wird per onLayout gemessen.
 * Ein einfaches x/y-Scale genügt, da Foto und Vorschau dieselbe
 * Kamera-Seite nutzen (bei Frontkamera spiegelt CameraView via `mirror`).
 */
import { StyleSheet } from 'react-native';
import { Svg } from 'react-native-svg';

import type { PoseKeypoint, Size } from '../types';
import { coverMapping, mapPoint } from './mapping';
import { SkelettOverlay } from './SkelettOverlay';

export interface OverlayLayerProps {
  /** Erkannte Key Points in Foto-Bildkoordinaten. */
  keypoints: PoseKeypoint[];
  /** Größe des Foto-Frames. */
  photoSize: Size;
  /** Größe der Bühne in View-Pixeln. */
  viewSize: Size;
  /** Deckkraft 0..1. */
  opacity: number;
}

export function OverlayLayer({
  keypoints,
  photoSize,
  viewSize,
  opacity,
}: OverlayLayerProps) {
  if (
    viewSize.width <= 0 ||
    viewSize.height <= 0 ||
    photoSize.width <= 0 ||
    photoSize.height <= 0
  ) {
    return null;
  }

  // Cover-Mapping (Vorschau = object-fit: cover, mittig beschnitten).
  const mapping = coverMapping(photoSize, viewSize);
  const mapped = keypoints.map((k) => {
    const v = mapPoint(k, mapping);
    return { ...k, x: v.x, y: v.y };
  });

  return (
    <Svg
      width={viewSize.width}
      height={viewSize.height}
      style={styles.svg}
      pointerEvents="none"
    >
      <SkelettOverlay points={mapped} opacity={opacity} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  svg: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});