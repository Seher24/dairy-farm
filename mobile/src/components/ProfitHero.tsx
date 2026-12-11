import { Image, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, fonts, radii, spacing } from "../theme";

export function ProfitHero({
  label,
  value,
  periodLabel,
}: {
  label: string;
  value: string;
  periodLabel: string;
}) {
  return (
    <LinearGradient colors={["#1A4733", "#245C42", "#1F3D2E"]} style={styles.card}>
      <View style={styles.copy}>
        <View style={styles.labelRow}>
          <View style={styles.iconBubble}>
            <Ionicons name="trending-up" size={14} color={colors.white} />
          </View>
          <Text style={styles.label} numberOfLines={1}>
            {label}
          </Text>
        </View>
        <Text style={styles.value} numberOfLines={1} allowFontScaling={false}>
          {value}
        </Text>
        <Text style={styles.period} numberOfLines={1}>
          {periodLabel}
        </Text>
      </View>
      <Image
        source={require("../../assets/gawala-cow-line.jpg")}
        style={styles.cow}
        resizeMode="contain"
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    minHeight: 118,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
  },
  copy: { flex: 1, paddingRight: spacing.sm },
  labelRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBubble: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    flex: 1,
    color: "rgba(255,255,255,0.85)",
    fontFamily: fonts.bodyMed,
    fontSize: 12,
  },
  value: {
    marginTop: 6,
    color: colors.white,
    fontFamily: fonts.displayBold,
    fontSize: 30,
    letterSpacing: -0.6,
  },
  period: {
    marginTop: 4,
    color: "rgba(255,255,255,0.7)",
    fontFamily: fonts.body,
    fontSize: 12,
  },
  cow: {
    width: 76,
    height: 76,
    opacity: 0.32,
    borderRadius: 10,
  },
});
