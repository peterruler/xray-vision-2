import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { CameraType, CameraView } from 'expo-camera';

import { usePoseDetection } from '../hooks/usePoseDetection';
import { radius, spacing, theme } from '../theme';
import { saveSnapshot } from '../utils/snapshot';
import { isWebPreviewMirrored } from '../utils/webMirror';
import { CameraStage } from './CameraStage';
import { ControlBar } from './ControlBar';
import { OpacitySlider } from './OpacitySlider';

/**
 * Hauptbildschirm: Kamera + Linien-Skelett-Overlay + Bedienleiste.
 */
export function XRayScreen() {
  const cameraRef = useRef<CameraView | null>(null);

  const [facing, setFacing] = useState<CameraType>('back');
  const [cameraReady, setCameraReady] = useState(false);
  const [opacity, setOpacity] = useState(0.8);
  const [toast, setToast] = useState<string | null>(null);
  const [snapshotBusy, setSnapshotBusy] = useState(false);

  const detection = usePoseDetection(cameraRef, cameraReady);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const handleCameraReady = useCallback(() => setCameraReady(true), []);
  const handleMountError = useCallback(
    (message: string) => showToast(`Kamera-Fehler: ${message}`),
    [showToast]
  );

  const handleFlipCamera = useCallback(() => {
    setCameraReady(false);
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  }, []);

  const handleSnapshot = useCallback(async () => {
    if (!cameraRef.current || snapshotBusy) return;
    setSnapshotBusy(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.92,
        exif: true,
        // Web: sonst Canvas-Standard PNG (siehe usePoseDetection).
        imageType: 'jpg',
        // Gespeichertes Foto soll der (ggf. gespiegelten) Vorschau entsprechen.
        ...(Platform.OS === 'web'
          ? { isImageMirror: isWebPreviewMirrored() }
          : {}),
      });
      if (!photo?.uri) {
        showToast('Snapshot fehlgeschlagen');
        return;
      }
      // Native: Mediathek; Web: Browser-Download (siehe utils/snapshot*)
      const result = await saveSnapshot(photo.uri);
      if (result === 'denied') {
        showToast('Kein Zugriff auf die Foto-Mediathek');
      } else if (result === 'failed') {
        showToast('Snapshot fehlgeschlagen');
      } else {
        showToast('📸 Gespeichert (Overlay nicht eingebrannt)');
      }
    } catch (err) {
      console.warn('[xray] Snapshot fehlgeschlagen:', err);
      showToast('Snapshot fehlgeschlagen');
    } finally {
      setSnapshotBusy(false);
    }
  }, [showToast, snapshotBusy]);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <CameraStage
        cameraRef={cameraRef}
        facing={facing}
        onCameraReady={handleCameraReady}
        onMountError={handleMountError}
        detection={detection}
        opacity={opacity}
      />

      <View style={styles.panel}>
        <View style={styles.bottomRow}>
          <OpacitySlider value={opacity} onChange={setOpacity} />
          <ControlBar
            onFlipCamera={handleFlipCamera}
            onSnapshot={handleSnapshot}
            snapshotBusy={snapshotBusy}
          />
        </View>

        <Text style={styles.hint}>
          Tipp: Das Skelett folgt in Echtzeit den erkannten Gelenken — gerade
          Linien von Gelenk zu Gelenk.
        </Text>
      </View>

      {toast ? (
        <View style={styles.toast} pointerEvents="none">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.bg,
  },
  panel: {
    backgroundColor: theme.panel,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.panelBorder,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  hint: {
    color: theme.textDim,
    fontSize: 11,
  },
  toast: {
    position: 'absolute',
    bottom: 190,
    alignSelf: 'center',
    backgroundColor: theme.panel,
    borderColor: theme.panelBorder,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  toastText: {
    color: theme.text,
    fontSize: 13,
    fontWeight: '600',
  },
});