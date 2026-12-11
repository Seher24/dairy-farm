import { StyleSheet, Text, View } from "react-native";
import { colors, fonts, spacing, typography } from "../theme";

export function ListRow({
  title,
  meta,
  value,
  last = false,
}: {
  title: string;
  meta?: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.row, !last && styles.border]}>
      <View style={styles.left}>
        <Text style={[typography.body, { fontFamily: fonts.bodyMed }]}>{title}</Text>
        {meta ? <Text style={[typography.meta, styles.meta]}>{meta}</Text> : null}
      </View>
      <Text style={[typography.body, styles.value]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    minHeight: 44,
  },

  border: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  left: { flex: 1, paddingRight: spacing.sm },
  meta: { marginTop: 2 },
  value: { fontFamily: fonts.bodyBold },
});
