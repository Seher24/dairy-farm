import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { colors, fonts, radii, spacing } from "../theme";

export type ChipOption = { id: string; label: string };

export function ChipSelect({
  options,
  value,
  onChange,
}: {
  options: ChipOption[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <Pressable
            key={opt.id}
            onPress={() => onChange(opt.id)}
            style={[styles.chip, active && styles.active]}
          >
            <Text style={[styles.text, active && styles.textActive]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.sm,
    alignItems: "center",
  },
  chip: {
    minHeight: 34,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    justifyContent: "center",
  },
  active: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  text: {
    fontFamily: fonts.bodyMed,
    fontSize: 13,
    lineHeight: 18,
    color: colors.ink,
  },
  textActive: { color: colors.white },
});
