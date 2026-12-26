import { useMemo } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';

import { radius, theme } from '../theme';

export interface OpacitySliderProps {
  /** 0..1 */
  value: number;
  onChange: (value: number) => void;
}

const TRACK_WIDTH = 150;
const THUMB = 22;
const MIN_VALUE = 0.15;

/**
 * Schlanker Deckkraft-Regler (eigene Implementation, keine Extra-Dependency).
 * PanResponder mappt die X-Position auf 0.15..1.
 */
export function OpacitySlider({ value, onChange }: OpacitySliderProps) {
  const responder = useMemo(() => {
    const updateFromX = (x: number) => {
      const next = Math.min(1, Math.max(MIN_VALUE, x / TRACK_WIDTH));
      onChange(Math.round(next * 100) / 100);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => updateFromX(evt.nativeEvent.locationX),
      onPanResponderMove: (evt) => updateFromX(evt.nativeEvent.locationX),
    });
  }, [onChange]);

  const thumbLeft = value * TRACK_WIDTH - THUMB / 2;
  const fillWidth = Math.max(0, value * TRACK_WIDTH);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Deckkraft {Math.round(value * 100)}%</Text>
      <View
        style={styles.trackArea}
        accessibilityLabel={`Overlay-Deckkraft ${Math.round(value * 100)} Prozent`}
        {...responder.panHandlers}
      >
        <View style={styles.track} />
        <View style={[styles.trackFill, { width: fillWidth }]} />
        <View style={[styles.thumb, { left: thumbLeft }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    color: theme.textDim,
    fontSize: 11,
    fontWeight: '600',
  },
  trackArea: {
    width: TRACK_WIDTH,
    height: THUMB + 8,
    justifyContent: 'center',
  },
  track: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: theme.chip,
  },
  trackFill: {
    position: 'absolute',
    left: 0,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: theme.accent,
    opacity: 0.55,
  },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
    borderRadius: radius.pill,
    backgroundColor: theme.accent,
    borderWidth: 2,
    borderColor: theme.bg,
  },
});
