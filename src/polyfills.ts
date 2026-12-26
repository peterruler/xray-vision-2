/**
 * Minimale Globals, die TensorFlow.js aus einer browserähnlichen Umgebung
 * erwartet, React Native sie aber nicht mitbringt.
 *
 * Diese Datei muss als ERSTE Importierte in App.tsx stehen, damit sie vor
 * jedermann tfjs-Code ausgeführt wird.
 */
const g = globalThis as unknown as Record<string, unknown>;

if (typeof g.process === 'undefined') {
  g.process = {
    env: {},
    platform: 'react-native',
    cwd: () => '/',
    versions: {},
    on: () => g.process,
    removeListener: () => g.process,
    emit: () => false,
  };
}

export {};
