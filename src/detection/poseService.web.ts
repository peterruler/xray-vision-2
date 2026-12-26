/**
 * Web-Variante des poseService — Metro löst für die Web-Plattform automatisch
 * diese Datei auf (statt poseService.ts).
 *
 * Unterschiede zum nativen Pfad:
 * - Keine tfjs-react-native-Plattform-Registrierung (nur RN): Plain
 *   @tensorflow/tfjs nutzt im Browser das WebGL-Backend (Fallback: CPU).
 * - Gewichte werden über expo-asset + fetch geladen (Metro Web serviert
 *   das .bin-Asset per HTTP).
 * - decodeJpeg (jpeg-js, reines JS) funktioniert im Browser ebenfalls.
 */
import * as tf from '@tensorflow/tfjs';
import { Asset } from 'expo-asset';
import { load as loadMoveNet } from '@tensorflow-models/pose-detection/dist/movenet/detector';
import { SINGLEPOSE_LIGHTNING } from '@tensorflow-models/pose-detection/dist/movenet/constants';
import type { MoveNetModelConfig } from '@tensorflow-models/pose-detection/dist/movenet/types';
import type { PoseDetector } from '@tensorflow-models/pose-detection';
import type { CameraCapturedPicture } from 'expo-camera';
import { decodeJpeg } from '@tensorflow/tfjs-react-native/dist/decode_image';
import { toByteArray } from 'base64-js';

import modelJson from '../../assets/models/movenet-lightning/movenet-lightning.json';
import weightsBin from '../../assets/models/movenet-lightning/movenet-lightning.bin';

import type { FrameDetection, KeypointName, PoseKeypoint } from '../types';
import { stripDataUriPrefix } from './base64';

let detectorPromise: Promise<PoseDetector> | null = null;

/**
 * Singleton: lädt (oder gibt) den MoveNet-Detector — Web-Variante.
 * Modell-Topologie ist als JSON ins Bundle inline; die Gewichte
 * (~4,7 MB) lädt Metro Web als Asset und wird per fetch gelesen.
 */
export function getMoveNetDetector(): Promise<PoseDetector> {
  if (!detectorPromise) {
    detectorPromise = createWebDetector().catch((err: unknown) => {
      detectorPromise = null;
      throw err;
    });
  }
  return detectorPromise;
}

async function createWebDetector(): Promise<PoseDetector> {
  await tf.ready(); // WebGL-Backend im Browser (Fallback: CPU)

  const asset = Asset.fromModule(weightsBin as unknown as number);
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  const response = await fetch(uri);
  if (!response.ok) {
    throw new Error(`MoveNet-Gewichte nicht ladbar (HTTP ${response.status})`);
  }
  const weightData = await response.arrayBuffer();

  // io.IOHandler: load() gibt die flachen Modell-Artefakte zurück
  // (Topologie + weightSpecs + weightData) — siehe bundle_resource_io.
  const handler = {
    load: async () => {
      const artifacts: Record<string, unknown> = { ...modelJson };
      artifacts.weightSpecs = modelJson.weightsManifest[0].weights;
      delete artifacts.weightsManifest;
      artifacts.weightData = weightData;
      return artifacts;
    },
  };

  const config: MoveNetModelConfig = {
    modelType: SINGLEPOSE_LIGHTNING,
    // Cast: Record<string, unknown> ist strukturell mit tfjs'
    // ModelArtifacts kompatibel, aber nicht statisch nachweisbar.
    modelUrl: handler as unknown as MoveNetModelConfig['modelUrl'],
  };

  return loadMoveNet(config);
}

/**
 * Dekodiert einen Foto-Frame (base64-JPEG) und gibt die Key Points zurück.
 * Identische Signatur zur nativen Variante (nutzt derselbe Hook).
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
