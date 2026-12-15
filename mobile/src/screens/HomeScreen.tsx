import { useCallback, useMemo, useState } from "react";
import {
  LayoutAnimation,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  UIManager,
  View,
} from "react-native";
import { api, flushOfflineQueue, money, periodRange, qty } from "../api";
import type { DailyMetrics, FinancialSummary, MonthlyToori } from "../types";
import {
  BrandHeader,
  ChipSelect,
  ErrorState,
  ListRow,
  LoadingState,
  ProfitHero,
  Screen,
  Section,
  StatStrip,
  TodayCards,
  TrendChart,
} from "../components";
import { useFarmQuery } from "../hooks/useFarmQuery";
import { useI18n } from "../i18n/LanguageContext";
import { colors, fonts, spacing } from "../theme";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type Period = "day" | "week" | "month" | "year";

type HomeData = {
  summary: FinancialSummary;
  daily: DailyMetrics;
  toori: MonthlyToori;
};

export function HomeScreen() {
  const { t } = useI18n();
  const [period, setPeriod] = useState<Period>("month");
  const [showBreakdown, setShowBreakdown] = useState(false);

  const range = useMemo(() => periodRange(period), [period]);

  const loader = useCallback(async (): Promise<HomeData> => {
    await flushOfflineQueue();
    const [summary, daily, toori] = await Promise.all([
      api.summary(range.from, range.to),
      api.daily(),
      api.tooriMonthly(),
    ]);
    return { summary, daily, toori };
  }, [range.from, range.to]);

  const { data, error, loading, refreshing, reload, refresh } = useFarmQuery(loader);

  if (loading) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  if (error && !data) {
    return (
      <Screen>
        <BrandHeader title={t("homeTitle")} subtitle={t("homeSub")} showFarmArt />
        <ErrorState message={error} onRetry={reload} />
      </Screen>
    );
  }

  if (!data) return null;

  const { summary, daily, toori } = data;
  const periodLabel =
    period === "day"
      ? t("periodDay")
      : period === "week"
        ? t("periodWeek")
        : period === "year"
          ? t("periodYear")
          : t("periodMonth");

  const pendingTotal = summary.pending_payments_total ?? summary.pending_feed_payments ?? 0;
  const breakdown = summary.expense_breakdown ?? [];
  const recent = summary.recent_transactions ?? [];

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
      >
        <BrandHeader title={t("homeTitle")} subtitle={t("homeSub")} showFarmArt />

        <View style={styles.stack}>
          <ChipSelect
            options={[
              { id: "day", label: t("periodDay") },
              { id: "week", label: t("periodWeek") },
              { id: "month", label: t("periodMonth") },
              { id: "year", label: t("periodYear") },
            ]}
            value={period}
            onChange={(id) => setPeriod(id as Period)}
          />

          <ProfitHero
            label={t("netPl")}
            value={money(summary.net_operating_profit)}
            periodLabel={periodLabel}
          />

          <StatStrip
            items={[
              {
                key: "income",
                label: t("totalIncome"),
                value: money(summary.total_income),
                icon: "cash-outline",
              },
              {
                key: "exp",
                label: t("operatingExpenses"),
                value: money(summary.total_operating_expenses),
                icon: "arrow-down-circle-outline",
              },
              {
                key: "milkSold",
                label: t("milkSoldQty"),
                value: qty(summary.milk_sold, "L"),
                icon: "beaker-outline",
              },
              {
                key: "pending",
                label: t("pendingPayments"),
                value: money(pendingTotal),
                icon: "time-outline",
              },
            ]}
          />

          <TodayCards
            title={t("todayOnFarm")}
            milkLabel={t("milkPerAnimal")}
            milkValue={qty(daily.avg_milk_per_animal, "L")}
            milkMeta={`${t("activeAnimals")}: ${daily.active_animals}`}
            feedLabel={t("feedPerAnimal")}
            feedValue={qty(daily.feed_per_animal, "kg")}
            feedMeta={`${qty(daily.milk_produced, "L")} ${t("milkProduced")}`}
          />

          <Section title={t("tooriMonth")}>
            <ListRow title={t("totalReceived")} value={qty(toori.total_kg, "kg")} />
            <ListRow title={t("avgPerAnimal")} value={qty(toori.per_animal_avg_kg, "kg")} last />
          </Section>

          <TrendChart title={t("plTrend")} points={summary.trends} />

          {breakdown.length > 0 ? (
            <Section title={t("expenseBreakdown")}>
              {breakdown.slice(0, 8).map((row, i, arr) => (
                <ListRow
                  key={row.category}
                  title={row.category}
                  value={money(row.amount)}
                  last={i === arr.length - 1}
                />
              ))}
            </Section>
          ) : null}

          {recent.length > 0 ? (
            <Section title={t("recentTxns")}>
              {recent.slice(0, 8).map((txn, i, arr) => (
                <ListRow
                  key={`${txn.source}-${txn.id}-${i}`}
                  title={`${txn.txn_type === "income" ? "+" : "−"} ${txn.category}`}
                  meta={`${txn.entry_date}${txn.description ? ` · ${txn.description}` : ""}`}
                  value={money(txn.amount)}
                  last={i === arr.length - 1}
                />
              ))}
            </Section>
          ) : null}

          <Pressable
            onPress={() => {
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              setShowBreakdown((v) => !v);
            }}
            style={styles.breakdownToggle}
          >
            <Text style={styles.toggleText} numberOfLines={1}>
              {showBreakdown ? t("hideBreakdown") : t("showBreakdown")}
            </Text>
          </Pressable>

          {showBreakdown ? (
            <Section title={t("breakdown")}>
              <ListRow title={t("milkSales")} value={money(summary.milk_sales)} />
              <ListRow title={t("otherIncome")} value={money(summary.other_income)} />
              <ListRow title={t("grossProfit")} value={money(summary.gross_profit)} />
              <ListRow title={t("feedConsumption")} value={money(summary.feed_consumption_cost)} />
              <ListRow title={t("labour")} value={money(summary.labour_cost)} />
              <ListRow title={t("electricityUtilities")} value={money(summary.electricity_utility_cost)} />
              <ListRow title={t("vetOther")} value={money(summary.veterinary_other_cost)} />
              <ListRow title={t("pendingPayables")} value={money(summary.pending_feed_payments)} />
              <ListRow title={t("stockValuation")} value={money(summary.stock_valuation)} last />
            </Section>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xxl,
  },
  stack: {
    paddingHorizontal: spacing.screen,
    gap: spacing.stack,
  },
  breakdownToggle: {
    paddingVertical: spacing.xs,
    alignItems: "center",
  },
  toggleText: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    lineHeight: 18,
    color: colors.brandSoft,
    textAlign: "center",
  },
});
