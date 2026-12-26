import { StyleSheet, Text, View } from 'react-native';

import { radius, spacing, theme } from '../theme';
import type { ModelStatus } from '../types';

export interface StatusBadgeProps {
  modelStatus: ModelStatus;
  /** true, wenn im letzten Frame ein Körper erkannt wurde */
  hasBody: boolean;
  inferenceMs: number | null;
}

/**
 * Schwebende Statusanzeige oben auf der Kamera:
 * Modell-Status + aktuelle Erkennung.
 */
export function StatusBadge({ modelStatus, hasBody, inferenceMs }: StatusBadgeProps) {
  let text: string;
  let color: string = theme.text;

  if (modelStatus === 'loading' || modelStatus === 'idle') {
    text = '🧠 Lade KI-Modell…';
    color = theme.textDim;
  } else if (modelStatus === 'error') {
    text = '⚠️ Körpererkennung nicht verfügbar';
    color = theme.danger;
  } else if (!hasBody) {
    text = '🔍 Suche nach einem Körper…';
    color = theme.textDim;
  } else {
    text = `✓ Skelett erkannt${inferenceMs !== null ? ` · ${inferenceMs} ms` : ''}`;
    color = theme.success;
  }

  return (
    <View style={styles.badge} accessibilityLiveRegion="polite">
      <Text style={[styles.text, { color }]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: theme.panel,
    borderColor: theme.panelBorder,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
});