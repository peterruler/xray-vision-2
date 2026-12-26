/**
 * Base64-Helfer für die Foto-Frames.
 *
 * Auf Web liefert expo-camera in `uri` UND `base64` den kompletten
 * Data-URI ("data:image/jpeg;base64,…"), auf nativ reines Base64.
 * `toByteArray`/`decodeJpeg` erwarten aber reines Base64 — sonst wirft
 * base64-js "Length must be a multiple of 4".
 */
export function stripDataUriPrefix(value: string): string {
  const comma = value.indexOf(',');
  return value.startsWith('data:') && comma !== -1
    ? value.slice(comma + 1)
    : value;
}
