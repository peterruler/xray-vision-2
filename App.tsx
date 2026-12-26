// Polyfills MÜSSEN vor allem anderen stehen (tfjs erwartet bestimmte Globals).
import './src/polyfills';

import { StatusBar } from 'expo-status-bar';
import { useCameraPermissions } from 'expo-camera';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { XRayScreen } from './src/components/XRayScreen';
import { radius, spacing, theme } from './src/theme';

export default function App() {
  const [permission, requestPermission] = useCameraPermissions();

  return (
    // SafeAreaProvider ist Voraussetzung für <SafeAreaView> in XRayScreen.
    <SafeAreaProvider>
      <View style={styles.root}>
        <StatusBar style="light" />

        {!permission ? (
          <View style={styles.center}>
            <Text style={styles.dim}>Kameraberechtigung wird geprüft…</Text>
          </View>
        ) : !permission.granted ? (
          <View style={styles.center}>
            <Text style={styles.emoji}>📷</Text>
            <Text style={styles.title}>XRay Vision braucht die Kamera</Text>
            <Text style={styles.dim}>
              Die App analysiert Live-Videobilder von deinem Handy, erkennt
              die Gelenke des Körpers und blendet das Skelett als Linien-Skelett
              (grade Linien von Gelenk zu Gelenk) darüber ein.
            </Text>
            <Pressable
              style={({ pressed }) => [styles.button, pressed && styles.pressed]}
              onPress={requestPermission}
              accessibilityRole="button"
            >
              <Text style={styles.buttonText}>Kamera erlauben</Text>
            </Pressable>
          </View>
        ) : (
          <XRayScreen />
        )}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.bg,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  emoji: {
    fontSize: 48,
  },
  title: {
    color: theme.text,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  dim: {
    color: theme.textDim,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  button: {
    marginTop: spacing.md,
    backgroundColor: theme.accent,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  pressed: {
    opacity: 0.7,
  },
  buttonText: {
    color: theme.bg,
    fontSize: 15,
    fontWeight: '700',
  },
});
