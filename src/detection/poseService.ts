/**
 * TensorFlow.js / MoveNet Anbindung.
 *
 * Wichtige Import-Entscheidung:
 * Der Paket-Root von `@tensorflow/tfjs-react-native` zieht `bundle_resource_io`
 * mit `react-native-fs` als statischen Require heran — dieses native Modul ist
 * in Expo Go nicht vorhanden und würde das Metro-Bundle brechen. Deshalb
 * werden die drei benötigten submodule direkt importiert (plattform-Registrierung,
 * JPEG-Dekodierung, Bundle-IO-Handler).
 *
 * Analog importiert `@tensorflow-models/pose-detection` über seinen Root
 * BlazePose/MediaPipe (Peer-Dependency, nicht installiert). Wir importieren
 * daher nur das MoveNet-Untermodul; der `PoseDetector`-Typ kommt als
 * reiner Type-Import und wird zur Compile-Zeit entfernt.
 */
import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-react-native/dist/platform_react_native';
import { bundleResourceIO } from '@tensorflow/tfjs-react-native/dist/bundle_resource_io';
import { decodeJpeg } from '@tensorflow/tfjs-react-native/dist/decode_image';
import { load as loadMoveNet } from '@tensorflow-models/pose-detection/dist/movenet/detector';
import { SINGLEPOSE_LIGHTNING } from '@tensorflow-models/pose-detection/dist/movenet/constants';
import type { PoseDetector } from '@tensorflow-models/pose-detection';
import type { CameraCapturedPicture } from 'expo-camera';
import { toByteArray } from 'base64-js';

import modelJson from '../../assets/models/movenet-lightning/movenet-lightning.json';
import weightsBin from '../../assets/models/movenet-lightning/movenet-lightning.bin';

import type { FrameDetection, KeypointName, PoseKeypoint } from '../types';
import { stripDataUriPrefix } from './base64';

let detectorPromise: Promise<PoseDetector> | null = null;

/**
 * Singleton: lädt (oder gibt) den MoveNet-Detector.
 * Das Modell ist fest im App-Bundle enthalten (assets/models/movenet-lightning)
 * und wird über bundleResourceIO() gelesen — kein Netzwerk nötig.
 */
export function getMoveNetDetector(): Promise<PoseDetector> {
  if (!detectorPromise) {
    detectorPromise = createMoveNetDetector().catch((err: unknown) => {
      // Bei Fehler zulassen, dass ein späterer Versuch erneut startet.
      detectorPromise = null;
      throw err;
    });
  }
  return detectorPromise;
}

async function createMoveNetDetector(): Promise<PoseDetector> {
  // tfjs-react-native hat beim Import die RN-Plattform registriert
  // (global.Buffer, Fetch-Wrapper, CPU-/WebGL-Backend). Hier wird
  // sichergestellt, dass ein Backend bereit ist.
  await tf.ready();

  return loadMoveNet({
    modelType: SINGLEPOSE_LIGHTNING,
    modelUrl: bundleResourceIO(
      modelJson as unknown as Parameters<typeof bundleResourceIO>[0],
      weightsBin
    ),
  });
}

/**
 * Dekodiert einen Foto-Frame (base64-JPEG) und gibt die Key Points zurück.
 * `decodeJpeg` liefert einen int32-Tensor [height, width, 3] — genau das
 * Eingabeformat, das das MoveNet-Graph-Modell erwartet (das Resize auf
 * 192×192 passiert intern im Graph-Modell).
 */
export async function detectInPhoto(
  photo: CameraCapturedPicture
): Promise<FrameDetection | null> {
  if (!photo.base64) {
    return null;
  }

  const detector = await getMoveNetDetector();
  const jpegBytes = toByteArray(stripDataUriPrefix(photo.base64));
  const input = decodeJpeg(jpegBytes, 3);

  const startedAt = Date.now();
  try {
    const poses = await detector.estimatePoses(input);
    const inferenceMs = Date.now() - startedAt;

    if (poses.length === 0) {
      return { keypoints: [], inferenceMs };
    }

    const keypoints: PoseKeypoint[] = poses[0].keypoints.map((k) => ({
      x: k.x,
      y: k.y,
      score: k.score ?? 0,
      name: k.name as KeypointName | undefined,
    }));
    return { keypoints, inferenceMs };
  } finally {
    input.dispose();
  }
}
