import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text } from "react-native";
import { colors, fonts, radii, spacing, typography } from "../theme";

type Tone = "default" | "good" | "bad" | "accent";

const toneColor: Record<Tone, string> = {
  default: colors.ink,
  good: colors.good,
  bad: colors.bad,
  accent: colors.accent,
};

export function KpiTile({
  label,
  value,
  tone = "default",
  large = false,
  delay = 0,
}: {
  label: string;
  value: string;
  tone?: Tone;
  large?: boolean;
  delay?: number;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translate = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 380, delay, useNativeDriver: true }),
      Animated.timing(translate, { toValue: 0, duration: 380, delay, useNativeDriver: true }),
    ]).start();
  }, [opacity, translate, delay]);

  return (
    <Animated.View
      style={[
        styles.tile,
        large && styles.large,
        { opacity, transform: [{ translateY: translate }] },
      ]}
    >
      <Text style={typography.label}>{label}</Text>
      <Text
        style={[
          large ? typography.valueLg : typography.value,
          { color: toneColor[tone], fontFamily: large ? fonts.displayBold : fonts.bodyBold },
        ]}
      >
        {value}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexGrow: 1,
    flexBasis: "47%",
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    padding: spacing.md,
    marginBottom: spacing.xs,
  },
  large: {
    flexBasis: "100%",
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    paddingVertical: spacing.lg,
  },
});
