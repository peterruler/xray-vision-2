/**
 * Mapping zwischen Foto-Bildkoordinaten und View-Pixeln.
 *
 * Die Kameravorschau wird wie ein CSS-`object-fit: cover` angezeigt: Das
 * Foto (z. B. 640×480 quer) wird so skaliert, dass die View vollständig
 * gefüllt wird, und dann mittig beschnitten. Ein einfaches
 * stretch-Mapping (viewW/photoW) würde die Overlays bei abweichendem
 * Seitenverhältnis verschieben — deshalb hier explizit cover-Mathematik.
 */
import type { Size } from '../types';

export interface FrameMapping {
  /** uniformer Skalierungsfaktor Foto → View */
  scale: number;
  /** Versatz (in Foto-Pixeln), der durch den Mittelschnitt entsteht */
  offsetX: number;
  offsetY: number;
}

export interface Point {
  x: number;
  y: number;
}

export function coverMapping(photo: Size, view: Size): FrameMapping {
  const scale = Math.max(view.width / photo.width, view.height / photo.height);
  return {
    scale,
    offsetX: (photo.width - view.width / scale) / 2,
    offsetY: (photo.height - view.height / scale) / 2,
  };
}

/** Foto-Pixel → View-Pixel (cover, mittig geschnitten). */
export function mapPoint(p: Point, m: FrameMapping): Point {
  return { x: (p.x - m.offsetX) * m.scale, y: (p.y - m.offsetY) * m.scale };
}

/** View-Pixel → Foto-Pixel (Inverse von mapPoint). */
export function unmapPoint(p: Point, m: FrameMapping): Point {
  return { x: p.x / m.scale + m.offsetX, y: p.y / m.scale + m.offsetY };
}
