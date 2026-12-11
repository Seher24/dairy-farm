import { Pressable, StyleSheet, Text } from "react-native";
import { colors, fonts, radii, spacing } from "../theme";

export function Button({
  label,
  onPress,
  disabled,
  variant = "primary",
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "primary" | "ghost";
}) {
  const primary = variant === "primary";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        primary ? styles.primary : styles.ghost,
        (pressed || disabled) && { opacity: 0.7 },
      ]}
    >
      <Text style={[styles.label, primary ? styles.labelPrimary : styles.labelGhost]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    marginTop: spacing.sm,
    paddingVertical: 12,
    borderRadius: radii.sm,
    alignItems: "center",
  },

  primary: { backgroundColor: colors.brand },
  ghost: {
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: colors.brand,
  },
  label: { fontFamily: fonts.bodyBold, fontSize: 16 },
  labelPrimary: { color: colors.white },
  labelGhost: { color: colors.brand },
});
