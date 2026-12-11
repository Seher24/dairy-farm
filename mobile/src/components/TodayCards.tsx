import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, fonts, radii, spacing } from "../theme";

export function TodayCards({
  title,
  milkLabel,
  milkValue,
  milkMeta,
  feedLabel,
  feedValue,
  feedMeta,
}: {
  title: string;
  milkLabel: string;
  milkValue: string;
  milkMeta: string;
  feedLabel: string;
  feedValue: string;
  feedMeta: string;
}) {
  return (
    <View>
      <View style={styles.titleRow}>
        <Ionicons name="calendar-outline" size={14} color={colors.brandSoft} />
        <Text style={styles.title}>{title}</Text>
      </View>
      <View style={styles.row}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="water" size={18} color={colors.brand} />
          </View>
          <Text style={styles.label} numberOfLines={1}>
            {milkLabel}
          </Text>
          <Text style={styles.value} numberOfLines={1}>
            {milkValue}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {milkMeta}
          </Text>
        </View>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="nutrition" size={18} color={colors.brand} />
          </View>
          <Text style={styles.label} numberOfLines={1}>
            {feedLabel}
          </Text>
          <Text style={styles.value} numberOfLines={1}>
            {feedValue}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {feedMeta}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: spacing.sm,
  },
  title: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: colors.brandSoft,
  },
  row: { flexDirection: "row", gap: spacing.sm },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    padding: spacing.md,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  label: {
    fontFamily: fonts.bodyMed,
    fontSize: 11,
    color: colors.inkMuted,
  },
  value: {
    marginTop: 2,
    fontFamily: fonts.displayBold,
    fontSize: 20,
    color: colors.ink,
  },
  meta: {
    marginTop: 2,
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.inkMuted,
  },
});
