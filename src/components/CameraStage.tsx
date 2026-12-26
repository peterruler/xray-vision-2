import { useState } from 'react';
import type { RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { CameraView } from 'expo-camera';
import type { CameraType } from 'expo-camera';

import type { PoseDetectionState } from '../hooks/usePoseDetection';
import { OverlayLayer } from '../overlays/OverlayLayer';
import type { Size } from '../types';
import { StatusBadge } from './StatusBadge';

export interface CameraStageProps {
  cameraRef: RefObject<CameraView | null>;
  facing: CameraType;
  onCameraReady: () => void;
  onMountError: (message: string) => void;
  detection: PoseDetectionState;
  opacity: number;
}

/**
 * Kamerabühne: Live-Vorschau + Linien-Skelett-Overlay + Status-Badge.
 */
export function CameraStage({
  cameraRef,
  facing,
  onCameraReady,
  onMountError,
  detection,
  opacity,
}: CameraStageProps) {
  const [viewSize, setViewSize] = useState<Size>({ width: 0, height: 0 });

  const handleLayout = (event: {
    nativeEvent: { layout: { width: number; height: number } };
  }) => {
    const { width, height } = event.nativeEvent.layout;
    setViewSize({ width, height });
  };

  return (
    <View style={styles.stage} onLayout={handleLayout}>
      <CameraView
        key={facing}
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing={facing}
        // Frontkamera gespiegelt anzeigen — Foto und Vorschau bleiben deckungsgleich.
        mirror={facing === 'front'}
        onCameraReady={onCameraReady}
        onMountError={(event) => onMountError(event.message)}
      />

      {detection.keypoints && detection.photoSize && (
        <OverlayLayer
          keypoints={detection.keypoints}
          photoSize={detection.photoSize}
          viewSize={viewSize}
          opacity={opacity}
        />
      )}

      <View style={styles.badgeHolder} pointerEvents="none">
        <StatusBadge
          modelStatus={detection.modelStatus}
          hasBody={detection.keypoints !== null}
          inferenceMs={detection.inferenceMs}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    flex: 1,
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  badgeHolder: {
    position: 'absolute',
    top: 56,
    left: 16,
    right: 16,
  },
});