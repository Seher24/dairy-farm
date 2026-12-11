import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { money } from "../api";
import { useI18n } from "../i18n/LanguageContext";
import { colors, fonts, radii, shadow, spacing } from "../theme";
import type { ProfitTrendPoint } from "../types";

const CHART_H = 112;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function shortMoney(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 100_000) return `${sign}${(abs / 100_000).toFixed(1)}L`;
  if (abs >= 1000) return `${sign}${Math.round(abs / 1000)}k`;
  return `${sign}${Math.round(abs)}`;
}

function monthLabel(period: string): string {
  const parts = period.split("-");
  const month = Number(parts[1]);
  if (!month || month < 1 || month > 12) return period.slice(5) || period;
  return MONTHS[month - 1];
}

export function TrendChart({
  points,
  title,
}: {
  points: ProfitTrendPoint[];
  title: string;
}) {
  const { t } = useI18n();
  const lastIdx = Math.max(0, points.length - 1);
  const [selected, setSelected] = useState(lastIdx);

  useEffect(() => {
    setSelected(Math.max(0, points.length - 1));
  }, [points]);

  const activeIdx = points.length ? Math.min(selected, points.length - 1) : 0;
  const active = points[activeIdx];
  const prev = activeIdx > 0 ? points[activeIdx - 1] : null;

  const max = useMemo(
    () => Math.max(...points.map((p) => Math.abs(p.net_profit)), 1),
    [points],
  );

  const delta = prev ? active.net_profit - prev.net_profit : null;
  const up = delta != null && delta >= 0;

  if (!points.length) {
    return (
      <View style={styles.card}>
        <View style={styles.titleRow}>
          <Ionicons name="stats-chart-outline" size={14} color={colors.brandSoft} />
          <Text style={styles.title}>{title}</Text>
        </View>
        <Text style={styles.empty}>{t("noTrend")}</Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Ionicons name="stats-chart-outline" size={14} color={colors.brandSoft} />
        <Text style={styles.title}>{title}</Text>
      </View>

      <View style={styles.summary}>
        <View style={styles.summaryCopy}>
          <Text style={styles.periodHint} numberOfLines={1}>
            {monthLabel(active.period)} · {t("netPlShort")}
          </Text>
          <Text
            style={[styles.summaryValue, active.net_profit < 0 && styles.lossValue]}
            numberOfLines={1}
            allowFontScaling={false}
          >
            {money(active.net_profit)}
          </Text>
        </View>
        {delta != null ? (
          <View style={[styles.deltaPill, up ? styles.deltaUp : styles.deltaDown]}>
            <Ionicons
              name={up ? "trending-up" : "trending-down"}
              size={14}
              color={up ? colors.good : colors.bad}
            />
            <Text style={[styles.deltaText, { color: up ? colors.good : colors.bad }]}>
              {up ? "+" : ""}
              {shortMoney(delta)}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.chartWell}>
        <View style={styles.guides} pointerEvents="none">
          <View style={styles.guide} />
          <View style={styles.guide} />
          <View style={[styles.guide, styles.guideBase]} />
        </View>

        <View style={styles.bars}>
          {points.map((p, i) => {
            const positive = p.net_profit >= 0;
            const ratio = Math.abs(p.net_profit) / max;
            const height = Math.max(8, Math.round(ratio * CHART_H));
            const isActive = i === activeIdx;
            const grad = positive
              ? isActive
                ? (["#1A4733", "#3D8B66"] as const)
                : (["#2D6A4F", "#7FB896"] as const)
              : isActive
                ? (["#7A2E28", "#C45A50"] as const)
                : (["#9B3D32", "#D48A82"] as const);

            return (
              <Pressable
                key={p.period}
                onPress={() => setSelected(i)}
                style={styles.col}
                accessibilityRole="button"
                accessibilityLabel={`${monthLabel(p.period)} ${money(p.net_profit)}`}
              >
                <Text
                  style={[styles.barValue, isActive && styles.barValueActive]}
                  numberOfLines={1}
                  allowFontScaling={false}
                >
                  {shortMoney(p.net_profit)}
                </Text>
                <View style={[styles.barTrack, { height: CHART_H }]}>
                  <LinearGradient
                    colors={[...grad]}
                    start={{ x: 0.5, y: 0 }}
                    end={{ x: 0.5, y: 1 }}
                    style={[
                      styles.bar,
                      {
                        height,
                        opacity: isActive ? 1 : 0.72,
                        transform: [{ scaleX: isActive ? 1 : 0.88 }],
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.month, isActive && styles.monthActive]} numberOfLines={1}>
                  {monthLabel(p.period)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.brandSoft }]} />
          <Text style={styles.legendText}>{t("trendProfit")}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.bad }]} />
          <Text style={styles.legendText}>{t("trendLoss")}</Text>
        </View>
        <Text style={styles.tapHint} numberOfLines={1}>
          {t("tapBar")}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    padding: spacing.md,
    ...shadow.card,
  },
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
  summary: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  summaryCopy: { flex: 1 },
  periodHint: {
    fontFamily: fonts.bodyMed,
    fontSize: 12,
    color: colors.inkMuted,
  },
  summaryValue: {
    marginTop: 2,
    fontFamily: fonts.displayBold,
    fontSize: 24,
    letterSpacing: -0.4,
    color: colors.ink,
  },
  lossValue: { color: colors.bad },
  deltaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 2,
  },
  deltaUp: { backgroundColor: "rgba(27, 122, 74, 0.12)" },
  deltaDown: { backgroundColor: "rgba(155, 61, 50, 0.12)" },
  deltaText: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
  },
  chartWell: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.sm,
    overflow: "hidden",
  },
  guides: {
    ...StyleSheet.absoluteFillObject,
    top: spacing.sm + 16,
    bottom: spacing.sm + 18,
    left: spacing.sm,
    right: spacing.sm,
    justifyContent: "space-between",
  },
  guide: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(26, 71, 51, 0.12)",
  },
  guideBase: {
    borderTopColor: "rgba(26, 71, 51, 0.22)",
  },
  bars: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 4,
    minHeight: CHART_H + 36,
  },
  col: {
    flex: 1,
    alignItems: "center",
  },
  barValue: {
    fontFamily: fonts.bodyMed,
    fontSize: 10,
    lineHeight: 14,
    color: colors.inkMuted,
    marginBottom: 4,
  },
  barValueActive: {
    fontFamily: fonts.bodyBold,
    color: colors.ink,
  },
  barTrack: {
    width: "100%",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  bar: {
    width: "70%",
    maxWidth: 28,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  month: {
    marginTop: 6,
    fontFamily: fonts.bodyMed,
    fontSize: 11,
    color: colors.inkMuted,
  },
  monthActive: {
    fontFamily: fonts.bodyBold,
    color: colors.brand,
  },
  legend: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: fonts.bodyMed,
    fontSize: 11,
    color: colors.inkMuted,
  },
  tapHint: {
    flex: 1,
    textAlign: "right",
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.inkMuted,
  },
  empty: {
    fontFamily: fonts.body,
    color: colors.inkMuted,
    paddingVertical: spacing.md,
  },
});
