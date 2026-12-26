/**
 * Skelett-Overlay: Knochen als gerade Linien von Gelenk zu Gelenk.
 *
 * Gezeichnet werden ausschließlich Linien/Segmente zwischen den erkannten
 * MoveNet-Key Points: Schädel (Kontur), Nacken, Wirbelsäule,
 * Schulter-/Hüftlinie, Ober-/Unterarm (Schulter→Ellbogen→Handgelenk) und
 * Oberschenkel/Unterschenkel (Hüfte→Knie→Knöchel). Gelenke werden als
 * kleine Punkte markiert. Ein dezenter Glow hält die Linien auf dem
 * live gefilmten Körper gut lesbar.
 */
import { Circle, G, Line } from 'react-native-svg';

import { theme } from '../theme';
import { headFrame, kp, torsoFrame, type Point } from './geometry';
import type { PoseKeypoint } from '../types';

export interface SkelettOverlayProps {
  /** Körper-Key Points, bereits auf View-Pixel gemappt. */
  points: PoseKeypoint[];
  /** Deckkraft 0..1. */
  opacity: number;
}

export function SkelettOverlay({ points, opacity }: SkelettOverlayProps) {
  const head = headFrame(points);
  const torso = torsoFrame(points);
  if (!head && !torso) return null;

  // Linienstärken relativ zur Schultermasse (skaliert mit der Körpergröße
  // im Bild), mit Untergrenze für kleine/weite Frames.
  const base = torso?.shoulderWidth ?? (head ? head.radius * 2 : 40);
  const boneW = Math.max(2, base * 0.045);
  const jointR = Math.max(2.5, base * 0.05);

  const nose = kp(points, 'nose');
  const ls = kp(points, 'left_shoulder');
  const rs = kp(points, 'right_shoulder');
  const lh = kp(points, 'left_hip');
  const rh = kp(points, 'right_hip');

  return (
    <G opacity={opacity}>
      {/* Schädel (Kontur) */}
      {head && (
        <Circle
          cx={head.center.x}
          cy={head.center.y}
          r={head.radius}
          stroke={theme.bone}
          strokeWidth={boneW}
          fill="none"
          opacity={0.9}
        />
      )}

      {/* Nacken + Wirbelsäule */}
      {nose && torso && <Bone a={nose} b={torso.midShoulder} width={boneW * 0.8} />}
      {torso && <Bone a={torso.midShoulder} b={torso.midHip} width={boneW * 1.1} />}

      {/* Schlüsselbeine (Schulter-Linie) + Becken (Hüft-Linie) */}
      {ls && rs && <Bone a={ls} b={rs} width={boneW * 0.8} />}
      {lh && rh && <Bone a={lh} b={rh} width={boneW * 0.9} />}

      {/* Arme: Oberarm (Schulter→Ellbogen) + Unterarm (Ellbogen→Handgelenk) */}
      {(['left', 'right'] as const).map((side) => {
        const sh = kp(points, `${side}_shoulder`);
        const el = kp(points, `${side}_elbow`);
        const wr = kp(points, `${side}_wrist`);
        if (!sh || !el) return null;
        return (
          <G key={`arm-${side}`}>
            <Bone a={sh} b={el} width={boneW} />
            {wr && <Bone a={el} b={wr} width={boneW * 0.85} />}
            <Joint p={sh} r={jointR} />
            <Joint p={el} r={jointR * 0.85} />
            {wr && <Joint p={wr} r={jointR * 0.7} />}
          </G>
        );
      })}

      {/* Beine: Oberschenkel (Hüfte→Knie) + Unterschenkel (Knie→Knöchel) */}
      {(['left', 'right'] as const).map((side) => {
        const hip = kp(points, `${side}_hip`);
        const knee = kp(points, `${side}_knee`);
        const ankle = kp(points, `${side}_ankle`);
        if (!hip || !knee) return null;
        return (
          <G key={`leg-${side}`}>
            <Bone a={hip} b={knee} width={boneW * 1.15} />
            {ankle && <Bone a={knee} b={ankle} width={boneW * 0.95} />}
            <Joint p={hip} r={jointR} />
            <Joint p={knee} r={jointR} />
            {ankle && <Joint p={ankle} r={jointR * 0.8} />}
          </G>
        );
      })}
    </G>
  );
}

/**
 * Ein Knochen als gerade Linie von Gelenk a zu Gelenk b: breiter,
 * halbtransparenter Glow darunter + helle Kernlinie darauf.
 */
function Bone({ a, b, width }: { a: Point; b: Point; width: number }) {
  return (
    <G>
      <Line
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
        stroke={theme.boneGlow}
        strokeWidth={width * 2.4}
        strokeLinecap="round"
        opacity={0.22}
      />
      <Line
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
        stroke={theme.bone}
        strokeWidth={width}
        strokeLinecap="round"
        opacity={0.95}
      />
    </G>
  );
}

/** Gelenk-Punkt: heller Kern mit dezenter Glow-Halo-Scheibe. */
function Joint({ p, r }: { p: Point; r: number }) {
  return (
    <G>
      <Circle cx={p.x} cy={p.y} r={r * 1.8} fill={theme.boneGlow} opacity={0.18} />
      <Circle cx={p.x} cy={p.y} r={r} fill={theme.bone} opacity={0.95} />
    </G>
  );
}