/**
 * Gemeinsame Typen für Erkennung und Overlays.
 */

/** Einzelner erkannter Körper-Key Point (MoveNet / COCO-Format). */
export interface PoseKeypoint {
  /** x-Koordinate in Bildpixeln des Foto-Frames */
  x: number;
  /** y-Koordinate in Bildpixeln des Foto-Frames */
  y: number;
  /** Konfidenz 0..1 */
  score: number;
  /** COCO-Name, z. B. "left_shoulder" */
  name?: string;
}

/** Die 17 Key Points, die MoveNet erkennt (COCO-Namen). */
export type KeypointName =
  | 'nose'
  | 'left_eye'
  | 'right_eye'
  | 'left_ear'
  | 'right_ear'
  | 'left_shoulder'
  | 'right_shoulder'
  | 'left_elbow'
  | 'right_elbow'
  | 'left_wrist'
  | 'right_wrist'
  | 'left_hip'
  | 'right_hip'
  | 'left_knee'
  | 'right_knee'
  | 'left_ankle'
  | 'right_ankle';

export interface Size {
  width: number;
  height: number;
}

/** Ladezustand des KI-Modells. */
export type ModelStatus = 'idle' | 'loading' | 'ready' | 'error';

/** Ergebnis einer Frame-Detektion (poseService, beide Plattform-Varianten). */
export interface FrameDetection {
  /** Erkannte Key Points in Foto-Bildkoordinaten (0 = kein Körper erkannt). */
  keypoints: PoseKeypoint[];
  /** Dauer des Modell-Laufs in ms. */
  inferenceMs: number;
}

/** Ergebnis des Snapshot-Speicherns (Plattform-Unterschiede abstrahiert). */
export type SnapshotResult = 'saved' | 'denied' | 'failed';