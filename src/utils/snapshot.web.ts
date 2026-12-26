/**
 * Snapshot-Speichern (Web-Variante): Auf Web ist die Foto-Uri der
 * takePictureAsync-Ergebnisse ein Base64-String — wir lösen deshalb einen
 * Browser-Download aus statt einer Mediathek zu beschreiben.
 *
 * Das MIME wird aus den Base64-Magiebytes ermittelt (PNG: iVBOR… /
 * JPEG: /9j/…), damit der Download nie wieder PNG-Bytes unter .jpg-Name
 * enthält (Canvas-Default ist PNG, siehe usePoseDetection).
 */
import type { SnapshotResult } from '../types';

const PNG_B64_PREFIX = 'iVBORw0KGgo'; // 89 50 4E 47 … (PNG-Magie in Base64)

export async function saveSnapshot(uri: string): Promise<SnapshotResult> {
  try {
    const isPng = uri.startsWith(PNG_B64_PREFIX);
    const mime = isPng ? 'image/png' : 'image/jpeg';
    const ext = isPng ? 'png' : 'jpg';

    const dataUri = uri.startsWith('data:')
      ? uri
      : `data:${mime};base64,${uri}`;

    const anchor = document.createElement('a');
    anchor.href = dataUri;
    anchor.download = `xray-snapshot-${Date.now()}.${ext}`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    return 'saved';
  } catch {
    return 'failed';
  }
}
