/**
 * Snapshot-Speichern (native Variante): schreibt das Foto in die
 * Foto-Mediathek (expo-media-library, neue API: Asset.create).
 */
import { Asset, requestPermissionsAsync } from 'expo-media-library';

import type { SnapshotResult } from '../types';

export async function saveSnapshot(uri: string): Promise<SnapshotResult> {
  try {
    const permission = await requestPermissionsAsync(true);
    if (!permission.granted) {
      return 'denied';
    }
    await Asset.create(uri);
    return 'saved';
  } catch {
    return 'failed';
  }
}
