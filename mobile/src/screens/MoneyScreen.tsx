import { useCallback, useState } from "react";
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { api, money, todayIso } from "../api";
import type { Expense, FeedPurchase, Income } from "../types";
import {
  BrandHeader,
  Button,
  ChipSelect,
  EmptyState,
  ErrorState,
  ListRow,
  LoadingState,
  Screen,
  Section,
  TextField,
} from "../components";
import { useFarmQuery } from "../hooks/useFarmQuery";
import { useI18n } from "../i18n/LanguageContext";
import { colors, spacing, typography } from "../theme";

type MoneyData = {
  expenses: Expense[];
  income: Income[];
  pending: FeedPurchase[];
};

export function MoneyScreen() {
  const { t } = useI18n();
  const loader = useCallback(async (): Promise<MoneyData> => {
    const [expenses, income, pending] = await Promise.all([
      api.expenses(),
      api.income(),
      api.pendingPayments(),
    ]);
    return { expenses, income, pending };
  }, []);

  const { data, error, loading, refreshing, reload, refresh } = useFarmQuery(loader);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("labour");
  const [otherIncome, setOtherIncome] = useState("");
  const [saving, setSaving] = useState(false);

  const expenseChips = [
    { id: "labour", label: t("labour") },
    { id: "electricity", label: t("electricity") },
    { id: "utilities", label: t("utilities") },
    { id: "veterinary", label: t("veterinary") },
    { id: "other", label: t("other") },
  ];

  async function saveExpense() {
    const value = Number(amount);
    if (!value) {
      Alert.alert(t("moneyTitle"), t("amountRs"));
      return;
    }
    const allowed = ["labour", "electricity", "utilities", "veterinary", "other"] as const;
    const cat = allowed.includes(category as (typeof allowed)[number])
      ? (category as (typeof allowed)[number])
      : "other";
    try {
      setSaving(true);
      const res = await api.createExpense({
        entry_date: todayIso(),
        category: cat,
        amount: value,
        description: `${cat} entry`,
      });
      setAmount("");
      if (res.queued) Alert.alert(t("moneyTitle"), t("offlineQueued"));
      await refresh();
    } catch (e) {
      Alert.alert(t("moneyTitle"), e instanceof Error ? e.message : "Error");
    } finally {
      setSaving(false);
    }
  }

  async function saveIncome() {
    const value = Number(otherIncome);
    if (!value) {
      Alert.alert(t("moneyTitle"), t("amountRs"));
      return;
    }
    try {
      setSaving(true);
      const res = await api.createIncome({
        entry_date: todayIso(),
        category: "other",
        amount: value,
        description: "Other income",
      });
      setOtherIncome("");
      if (res.queued) Alert.alert(t("moneyTitle"), t("offlineQueued"));
      await refresh();
    } catch (e) {
      Alert.alert(t("moneyTitle"), e instanceof Error ? e.message : "Error");
    } finally {
      setSaving(false);
    }
  }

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
        <BrandHeader title={t("moneyTitle")} subtitle={t("moneySub")} showBrand={false} />
        <ErrorState message={error} onRetry={reload} />
      </Screen>
    );
  }

  if (!data) return null;

  const { expenses, income, pending } = data;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        keyboardShouldPersistTaps="handled"
      >
        <BrandHeader title={t("moneyTitle")} subtitle={t("moneySub")} showBrand={false} />

        <View style={styles.stack}>
          <Section title={t("pendingFeed")}>
            {pending.length === 0 ? (
              <EmptyState title={t("allCaughtUp")} body={t("noPending")} />
            ) : (
              pending.map((p, i) => (
                <ListRow
                  key={p.id}
                  title={p.feed_name ?? "Feed"}
                  meta={`${p.supplier ?? "Supplier"} · ${p.purchase_date}`}
                  value={money(p.pending_amount)}
                  last={i === pending.length - 1}
                />
              ))
            )}
          </Section>

          <Section title={t("addExpense")}>
            <Text style={[typography.label, styles.chipLabel]}>{t("category")}</Text>
            <ChipSelect options={expenseChips} value={category} onChange={setCategory} />
            <View style={styles.fieldGap}>
              <TextField
                label={t("amountRs")}
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
              />
            </View>
            <Button label={saving ? t("saving") : t("saveExpense")} onPress={saveExpense} disabled={saving} />
          </Section>

          <Section title={t("addOtherIncome")}>
            <TextField
              label={t("amountRs")}
              value={otherIncome}
              onChangeText={setOtherIncome}
              keyboardType="decimal-pad"
            />
            <Button label={saving ? t("saving") : t("saveIncome")} onPress={saveIncome} disabled={saving} />
          </Section>

          <Section title={t("recentExpenses")}>
            {expenses.slice(0, 15).map((e, i, arr) => (
              <ListRow
                key={e.id}
                title={e.category}
                meta={`${e.entry_date}${e.description ? ` · ${e.description}` : ""}`}
                value={money(e.amount)}
                last={i === arr.length - 1}
              />
            ))}
          </Section>

          <Section title={t("otherIncome")}>
            {income.length === 0 ? (
              <EmptyState title={t("otherIncome")} />
            ) : (
              income.map((i, idx) => (
                <ListRow
                  key={i.id}
                  title={i.category}
                  meta={`${i.entry_date}${i.description ? ` · ${i.description}` : ""}`}
                  value={money(i.amount)}
                  last={idx === income.length - 1}
                />
              ))
            )}
          </Section>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing.xxl },
  stack: {
    paddingHorizontal: spacing.screen,
    gap: spacing.stack,
  },
  chipLabel: { marginBottom: 4 },
  fieldGap: { marginTop: spacing.sm },
});

