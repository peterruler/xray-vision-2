import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, theme } from '../theme';

export interface ControlBarProps {
  onFlipCamera: () => void;
  onSnapshot: () => void;
  snapshotBusy: boolean;
}

/**
 * Kamera-Steuerung: Weiterschalten (Front/Hinten) + Snapshot in die
 * Foto-Mediathek (ohne eingebranntes Overlay — siehe README).
 */
export function ControlBar({ onFlipCamera, onSnapshot, snapshotBusy }: ControlBarProps) {
  return (
    <View style={styles.row}>
      <Pressable
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        onPress={onFlipCamera}
        accessibilityRole="button"
        accessibilityLabel="Kamera seitenweise wechseln"
      >
        <Text style={styles.buttonIcon}>🔄</Text>
      </Pressable>

      <Pressable
        style={({ pressed }) => [
          styles.snapshot,
          (pressed || snapshotBusy) && styles.pressed,
        ]}
        onPress={onSnapshot}
        disabled={snapshotBusy}
        accessibilityRole="button"
        accessibilityLabel="Snapshot speichern"
      >
        {snapshotBusy ? (
          <ActivityIndicator color={theme.bg} />
        ) : (
          <>
            <Text style={styles.snapshotIcon}>📸</Text>
            <Text style={styles.snapshotLabel}>Snapshot</Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  button: {
    width: 46,
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: theme.chip,
    borderColor: theme.chipBorder,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    fontSize: 20,
  },
  snapshot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: theme.accent,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 46,
  },
  snapshotIcon: {
    fontSize: 18,
  },
  snapshotLabel: {
    color: theme.bg,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },
});
