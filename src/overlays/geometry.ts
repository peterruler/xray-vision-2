/**
 * Geometrie-Helfer für die Overlay-Zeichnung.
 *
 * Alle Funktionen arbeiten in einem gemeinsamen Koordinatensystem (View-Pixel
 * nach Mapping durch die OverlayLayer). Key Points mit zu niedriger Konfidenz
 * gelten als "nicht sichtbar" und werden ignoriert.
 */
import type { KeypointName, PoseKeypoint } from '../types';

export interface Point {
  x: number;
  y: number;
}

/** Mindest-Konfidenz, damit ein Key Point für Overlays "zählt". */
export const MIN_SCORE = 0.3;

/** Sucht einen Key Point per COCO-Name; null, wenn unsichtbar/fehlend. */
export function kp(
  points: PoseKeypoint[],
  name: KeypointName,
  minScore: number = MIN_SCORE
): PoseKeypoint | null {
  const k = points.find((p) => p.name === name);
  return k && k.score >= minScore ? k : null;
}

export function mid(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function dist(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Punkt verschieben entlang eines Vektors. */
export function offset(p: Point, vec: Point, amount: number): Point {
  return { x: p.x + vec.x * amount, y: p.y + vec.y * amount };
}

/**
 * Rumpfelemente aus Schultern + Hüften.
 * null, wenn nicht genug Key Points sichtbar sind.
 */
export interface TorsoFrame {
  midShoulder: Point;
  midHip: Point;
  /** Schultermasse (Distanz linke→rechte Schulter) */
  shoulderWidth: number;
}

export function torsoFrame(points: PoseKeypoint[]): TorsoFrame | null {
  const ls = kp(points, 'left_shoulder');
  const rs = kp(points, 'right_shoulder');
  const lh = kp(points, 'left_hip');
  const rh = kp(points, 'right_hip');
  if (!ls || !rs || !lh || !rh) return null;

  return {
    midShoulder: mid(ls, rs),
    midHip: mid(lh, rh),
    shoulderWidth: dist(ls, rs),
  };
}

/**
 * Kopfelemente: Mittelpunkt + Radius, abgeschätzt aus Nase/Augen/Ohren
 * bzw. der Distanz Nase→Schultermittelpunkt. Der Zeichnungsschwerpunkt
 * sitzt leicht über der Nase (der Schädel sitzt darüber).
 */
export interface HeadFrame {
  center: Point;
  radius: number;
}

export function headFrame(points: PoseKeypoint[]): HeadFrame | null {
  const nose = kp(points, 'nose');
  const le = kp(points, 'left_eye');
  const re = kp(points, 'right_eye');
  const ms = kp(points, 'left_shoulder');
  const rs = kp(points, 'right_shoulder');

  if (!nose && !le && !re) return null;

  let center: Point;
  let radius: number;

  if (nose && ms && rs) {
    const midShoulder = mid(ms, rs);
    // Nase→Schultermittelpunkt ≈ Kopf + Nacken; Kopf-Radius ~ die Hälfte davon.
    radius = dist(nose, midShoulder) * 0.5;
    center = nose;
  } else if (le && re) {
    // Fallback: Augenabstand ≈ 0.35 Kopfdurchmesser → Radius ≈ 1.3×
    radius = dist(le, re) * 1.3;
    center = mid(le, re);
  } else {
    center = nose ?? (le as PoseKeypoint);
    radius = 30;
  }

  // "Oben" = vom Rumpf weg (Richtung Nase minus Schultern, notfalls hoch)
  let up: Point = { x: 0, y: -1 };
  if (ms && rs) {
    const midShoulder = mid(ms, rs);
    const dx = nose ? nose.x - midShoulder.x : 0;
    const dy = nose ? nose.y - midShoulder.y : -1;
    const len = Math.hypot(dx, dy) || 1;
    up = { x: dx / len, y: dy / len };
  }

  // Zeichenschwerpunkt leicht über der Nase (Schädel sitzt darüber)
  const drawCenter = offset(center, up, radius * 0.25);

  return { center: drawCenter, radius };
}