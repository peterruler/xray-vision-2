/**
 * Detektionsschleife: alle DETECTION_INTERVAL_MS wird ein Foto-Frame von der
 * Kamera geholt und durch MoveNet geschickt (17 Körper-Key Points). Läuft nur,
 * wenn die Kamera aktiv ist; läuft nie parallel (busy-Flag), inference-arm ist
 * der Rhythmus selbst begrenzend.
 */
import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { Platform } from 'react-native';
import type { CameraView } from 'expo-camera';

import { detectInPhoto, getMoveNetDetector } from '../detection/poseService';
import { isWebPreviewMirrored } from '../utils/webMirror';
import type { ModelStatus, PoseKeypoint, Size } from '../types';

/** Abstand zwischen zwei Detektions-Frames (in ms). */
export const DETECTION_INTERVAL_MS = 800;

/** JPEG-Qualität der Detektions-Frames (niedrig = schnell, für KI genug). */
export const DETECTION_QUALITY = 0.4;

export interface PoseDetectionState {
  modelStatus: ModelStatus;
  modelError: string | null;
  /** Key Points des letzten Frames in Foto-Bildkoordinaten; null = kein Körper. */
  keypoints: PoseKeypoint[] | null;
  /** Größe des letzten Foto-Frames (für das Mapping auf die View). */
  photoSize: Size | null;
  inferenceMs: number | null;
  lastFrameAt: number | null;
}

const INITIAL_STATE: PoseDetectionState = {
  modelStatus: 'loading',
  modelError: null,
  keypoints: null,
  photoSize: null,
  inferenceMs: null,
  lastFrameAt: null,
};

export function usePoseDetection(
  cameraRef: RefObject<CameraView | null>,
  cameraActive: boolean
): PoseDetectionState {
  const [state, setState] = useState<PoseDetectionState>(INITIAL_STATE);

  const busyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const runningRef = useRef(false);
  const statusRef = useRef<ModelStatus>('idle');

  // 1) Modell einmalig laden (bei Fehler: App läuft weiter, nur ohne Auto-Erkennung)
  useEffect(() => {
    let cancelled = false;
    statusRef.current = 'loading';

    getMoveNetDetector()
      .then(() => {
        if (cancelled) return;
        statusRef.current = 'ready';
        setState((s) => ({ ...s, modelStatus: 'ready' }));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        statusRef.current = 'error';
        const message = err instanceof Error ? err.message : String(err);
        setState((s) => ({ ...s, modelStatus: 'error', modelError: message }));
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // 2) Capture-/Inferenz-Schleife, solange die Kamera aktiv ist
  useEffect(() => {
    if (!cameraActive) return;
    runningRef.current = true;

    const scheduleNext = () => {
      timerRef.current = setTimeout(runOnce, DETECTION_INTERVAL_MS);
    };

    const runOnce = async () => {
      if (!runningRef.current) return;
      // Nach einem Modell-Fehler keine Endlosschleife weiterdrehen lassen.
      if (statusRef.current === 'error') return;
      if (busyRef.current) {
        scheduleNext();
        return;
      }

      busyRef.current = true;
      try {
        // Web: Canvas-Default ist PNG — decodeJpeg kann nur JPEG.
        // (Native ignoriert imageType und liefert immer JPEG.)
        // isImageMirror: Vorschau-Mirror (CSS scaleX(-1)) auf den Foto-
        // Capture nachbilden, sonst sind Foto und Vorschau verspiegelt.
        const pictureOptions: Parameters<CameraView['takePictureAsync']>[0] = {
          quality: DETECTION_QUALITY,
          base64: true,
          exif: false,
          imageType: 'jpg',
          // Kein Klick-Geräusch für jeden Detektions-Frame.
          shutterSound: false,
        };
        if (Platform.OS === 'web') {
          pictureOptions.isImageMirror = isWebPreviewMirrored();
        }

        const photo = await cameraRef.current?.takePictureAsync(pictureOptions);

        if (!runningRef.current) return;
        if (!photo?.base64 || !photo.width || !photo.height) return;

        const detection = await detectInPhoto(photo);
        if (!runningRef.current || !detection) return;

        const photoSize: Size = { width: photo.width, height: photo.height };
        setState((s) => ({
          ...s,
          keypoints: detection.keypoints.length > 0 ? detection.keypoints : null,
          photoSize,
          inferenceMs: detection.inferenceMs,
          lastFrameAt: Date.now(),
        }));
      } catch (err) {
        // Einzelne fehlschlagende Frames dürfen die Schleife nicht killen.
        console.warn('[xray] Detektions-Frame fehlgeschlagen:', err);
      } finally {
        busyRef.current = false;
        // Explizite Assertion, damit hier nicht die TS-Einschränkung aus der
        // früheren 'error'-Vergleichsprüfung gilt.
        const statusNow = statusRef.current as ModelStatus;
        if (runningRef.current && statusNow !== 'error') {
          scheduleNext();
        }
      }
    };

    scheduleNext();

    return () => {
      runningRef.current = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [cameraActive, cameraRef]);

  return state;
}
