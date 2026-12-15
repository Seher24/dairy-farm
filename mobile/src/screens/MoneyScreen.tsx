import { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { api, money, periodRange, todayIso } from "../api";
import type { FeedPurchase, FinancialSummary, LedgerItem } from "../types";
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
import { colors, fonts, spacing, typography } from "../theme";

type MoneyPeriod = "day" | "week" | "month";
type FormMode = "expense" | "income" | "milk";

type MoneyData = {
  ledger: LedgerItem[];
  pending: FeedPurchase[];
  summary: FinancialSummary;
};

const EXPENSE_CATS = [
  "feed",
  "fodder",
  "veterinary",
  "labour",
  "transport",
  "electricity",
  "water",
  "maintenance",
  "utilities",
  "other",
] as const;

const PAY_METHODS = ["cash", "bank", "jazzcash", "easypaisa", "other"] as const;

export function MoneyScreen() {
  const { t } = useI18n();
  const [period, setPeriod] = useState<MoneyPeriod>("month");
  const [filterCat, setFilterCat] = useState<string>("all");
  const [formMode, setFormMode] = useState<FormMode>("expense");
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<LedgerItem | null>(null);

  const [entryDate, setEntryDate] = useState(todayIso());
  const [category, setCategory] = useState<string>("labour");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [notes, setNotes] = useState("");
  const [buyer, setBuyer] = useState("");
  const [litres, setLitres] = useState("");
  const [pricePerLitre, setPricePerLitre] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<"received" | "pending">("received");
  const [produced, setProduced] = useState("");

  const range = useMemo(() => periodRange(period), [period]);

  const loader = useCallback(async (): Promise<MoneyData> => {
    const cat = filterCat === "all" ? undefined : filterCat;
    const [ledger, pending, summary] = await Promise.all([
      api.ledger({ from_date: range.from, to_date: range.to, category: cat }),
      api.pendingPayments(),
      api.summary(range.from, range.to),
    ]);
    return { ledger, pending, summary };
  }, [range.from, range.to, filterCat]);

  const { data, error, loading, refreshing, reload, refresh } = useFarmQuery(loader);

  const catLabels: Record<string, string> = {
    feed: t("catFeed"),
    fodder: t("fodder"),
    veterinary: t("veterinary"),
    labour: t("labour"),
    transport: t("transport"),
    electricity: t("electricity"),
    water: t("water"),
    maintenance: t("maintenance"),
    utilities: t("utilities"),
    other: t("other"),
  };
  const expenseChips = EXPENSE_CATS.map((id) => ({ id, label: catLabels[id] ?? id }));
  const payMethodChips = [
    { id: "cash", label: t("pay_cash") },
    { id: "bank", label: t("pay_bank") },
    { id: "jazzcash", label: t("pay_jazzcash") },
    { id: "easypaisa", label: t("pay_easypaisa") },
    { id: "other", label: t("pay_other") },
  ];
  const filterChips = [
    { id: "all", label: t("filterAll") },
    { id: "milk_sales", label: t("milkSales") },
    ...EXPENSE_CATS.slice(0, 6).map((id) => ({ id, label: catLabels[id] ?? id })),
  ];

  function resetForm() {
    setEditing(null);
    setEntryDate(todayIso());
    setCategory(formMode === "expense" ? "labour" : "other");
    setAmount("");
    setDescription("");
    setPaymentMethod("cash");
    setNotes("");
    setBuyer("");
    setLitres("");
    setPricePerLitre("");
    setPaymentStatus("received");
    setProduced("");
  }

  function loadEdit(item: LedgerItem) {
    setEditing(item);
    setFormMode(item.source === "milk" ? "milk" : item.txn_type === "expense" ? "expense" : "income");
    setEntryDate(item.entry_date);
    setCategory(item.category);
    setAmount(String(item.amount));
    setDescription(item.description ?? "");
    setPaymentMethod(item.payment_method ?? "cash");
    setNotes(item.notes ?? "");
    setBuyer(item.buyer ?? "");
    setLitres(item.litres != null ? String(item.litres) : "");
    setPricePerLitre(item.price_per_litre != null ? String(item.price_per_litre) : "");
    setPaymentStatus((item.payment_status as "received" | "pending") || "received");
    if (item.source === "milk") {
      setProduced(item.litres != null ? String(item.litres) : "");
    }
  }

  async function save() {
    const amt = Number(amount);
    const L = Number(litres);
    const ppl = Number(pricePerLitre);

    try {
      setSaving(true);

      if (formMode === "expense") {
        if (!amt || amt <= 0) {
          Alert.alert(t("moneyTitle"), t("amountRs"));
          return;
        }
        const body = {
          entry_date: entryDate || todayIso(),
          category,
          amount: amt,
          description: description || undefined,
          payment_method: paymentMethod,
          notes: notes || undefined,
        };
        if (editing && editing.source === "expense") {
          await api.updateExpense(editing.id, body);
          Alert.alert(t("moneyTitle"), t("savedOk"));
        } else {
          const res = await api.createExpense(body);
          if (res.queued) Alert.alert(t("moneyTitle"), t("offlineQueued"));
          else Alert.alert(t("moneyTitle"), t("savedOk"));
        }
      } else if (formMode === "income") {
        let finalAmount = amt;
        if (L > 0 && ppl > 0) finalAmount = L * ppl;
        if (!finalAmount || finalAmount <= 0) {
          Alert.alert(t("moneyTitle"), t("amountRs"));
          return;
        }
        const body = {
          entry_date: entryDate || todayIso(),
          category: category === "milk_sales" ? "other" : category || "other",
          amount: finalAmount,
          description: description || undefined,
          litres: L > 0 ? L : undefined,
          price_per_litre: ppl > 0 ? ppl : undefined,
          buyer: buyer || undefined,
          payment_status: paymentStatus,
          payment_method: paymentMethod,
          notes: notes || undefined,
        };
        if (editing && editing.source === "income") {
          await api.updateIncome(editing.id, body);
          Alert.alert(t("moneyTitle"), t("savedOk"));
        } else {
          const res = await api.createIncome(body);
          if (res.queued) Alert.alert(t("moneyTitle"), t("offlineQueued"));
          else Alert.alert(t("moneyTitle"), t("savedOk"));
        }
      } else {
        // milk sale → milk_logs (dashboard milk_sales source of truth)
        const sold = L > 0 ? L : Number(produced);
        let sale = amt;
        if (sold > 0 && ppl > 0) sale = sold * ppl;
        const producedVal = Number(produced) || sold;
        if (!producedVal || !sale) {
          Alert.alert(t("moneyTitle"), `${t("litresSold")} + ${t("saleAmount")}`);
          return;
        }
        const body = {
          log_date: entryDate || todayIso(),
          litres_produced: producedVal,
          litres_sold: sold || producedVal,
          sale_amount: sale,
          price_per_litre: ppl > 0 ? ppl : sale / (sold || producedVal),
          buyer: buyer || undefined,
          payment_status: paymentStatus,
          payment_method: paymentMethod,
          notes: notes || description || undefined,
        };
        if (editing && editing.source === "milk") {
          await api.updateMilk(editing.id, body);
          Alert.alert(t("moneyTitle"), t("savedOk"));
        } else {
          const res = await api.createMilk(body);
          if (res.queued) Alert.alert(t("moneyTitle"), t("offlineQueued"));
          else Alert.alert(t("moneyTitle"), t("savedOk"));
        }
      }

      resetForm();
      await refresh();
    } catch (e) {
      Alert.alert(t("moneyTitle"), e instanceof Error ? e.message : "Error");
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(item: LedgerItem) {
    Alert.alert(t("deleteTxn"), t("deleteConfirm"), [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("delete"),
        style: "destructive",
        onPress: async () => {
          try {
            if (item.source === "expense") await api.deleteExpense(item.id);
            else if (item.source === "income") await api.deleteIncome(item.id);
            else await api.deleteMilk(item.id);
            if (editing?.id === item.id && editing.source === item.source) resetForm();
            await refresh();
            Alert.alert(t("moneyTitle"), t("deletedOk"));
          } catch (e) {
            Alert.alert(t("moneyTitle"), e instanceof Error ? e.message : "Error");
          }
        },
      },
    ]);
  }

  function onTxnPress(item: LedgerItem) {
    Alert.alert(
      `${item.txn_type === "income" ? t("income") : t("expense")} · ${item.category}`,
      money(item.amount),
      [
        { text: t("cancel"), style: "cancel" },
        { text: t("edit"), onPress: () => loadEdit(item) },
        { text: t("delete"), style: "destructive", onPress: () => confirmDelete(item) },
      ]
    );
  }

  // Auto-calc milk total display
  const computedMilkTotal = useMemo(() => {
    const L = Number(litres);
    const p = Number(pricePerLitre);
    if (L > 0 && p > 0) return L * p;
    return null;
  }, [litres, pricePerLitre]);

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

  const { ledger, pending, summary } = data;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        keyboardShouldPersistTaps="handled"
      >
        <BrandHeader title={t("moneyTitle")} subtitle={t("moneySub")} showBrand={false} />

        <View style={styles.stack}>
          <ChipSelect
            options={[
              { id: "day", label: t("periodDay") },
              { id: "week", label: t("periodWeek") },
              { id: "month", label: t("periodMonth") },
            ]}
            value={period}
            onChange={(id) => setPeriod(id as MoneyPeriod)}
          />

          <Section title={t("financeSummary")}>
            <ListRow title={t("totalIncome")} value={money(summary.total_income)} />
            <ListRow title={t("operatingExpenses")} value={money(summary.total_operating_expenses)} />
            <ListRow title={t("netPl")} value={money(summary.net_operating_profit)} />
            <ListRow title={t("milkSoldQty")} value={`${summary.milk_sold.toLocaleString("en-PK")} L`} />
            <ListRow title={t("milkSales")} value={money(summary.milk_sales)} />
            <ListRow
              title={t("pendingPayments")}
              value={money(summary.pending_payments_total ?? summary.pending_feed_payments)}
              last
            />
          </Section>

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

          <Section title={editing ? t("editTxn") : t("addTxn")}>
            <Text style={[typography.label, styles.chipLabel]}>{t("txnType")}</Text>
            <ChipSelect
              options={[
                { id: "expense", label: t("expense") },
                { id: "income", label: t("income") },
                { id: "milk", label: t("milkSale") },
              ]}
              value={formMode}
              onChange={(id) => {
                setFormMode(id as FormMode);
                setEditing(null);
                setCategory(id === "expense" ? "labour" : id === "milk" ? "milk_sales" : "other");
              }}
            />

            <View style={styles.fieldGap}>
              <TextField label={t("txnDate")} value={entryDate} onChangeText={setEntryDate} placeholder="YYYY-MM-DD" />
            </View>

            {formMode === "expense" ? (
              <>
                <Text style={[typography.label, styles.chipLabel]}>{t("category")}</Text>
                <ChipSelect options={expenseChips} value={category} onChange={setCategory} />
                <View style={styles.fieldGap}>
                  <TextField
                    label={t("amountRs")}
                    value={amount}
                    onChangeText={setAmount}
                    keyboardType="decimal-pad"
                  />
                  <TextField label={t("description")} value={description} onChangeText={setDescription} />
                </View>
              </>
            ) : null}

            {formMode === "income" ? (
              <>
                <View style={styles.fieldGap}>
                  <TextField
                    label={t("amountRs")}
                    value={amount}
                    onChangeText={setAmount}
                    keyboardType="decimal-pad"
                  />
                  <TextField label={t("buyer")} value={buyer} onChangeText={setBuyer} />
                  <TextField label={t("description")} value={description} onChangeText={setDescription} />
                </View>
                <Text style={[typography.label, styles.chipLabel]}>{t("paymentStatus")}</Text>
                <ChipSelect
                  options={[
                    { id: "received", label: t("payReceived") },
                    { id: "pending", label: t("payPending") },
                  ]}
                  value={paymentStatus}
                  onChange={(id) => setPaymentStatus(id as "received" | "pending")}
                />
              </>
            ) : null}

            {formMode === "milk" ? (
              <>
                <View style={styles.fieldGap}>
                  <TextField
                    label={t("litresProduced")}
                    value={produced}
                    onChangeText={setProduced}
                    keyboardType="decimal-pad"
                  />
                  <TextField
                    label={t("litresSold")}
                    value={litres}
                    onChangeText={setLitres}
                    keyboardType="decimal-pad"
                  />
                  <TextField
                    label={t("pricePerLitre")}
                    value={pricePerLitre}
                    onChangeText={setPricePerLitre}
                    keyboardType="decimal-pad"
                  />
                  <TextField
                    label={t("saleAmount")}
                    value={computedMilkTotal != null ? String(Math.round(computedMilkTotal)) : amount}
                    onChangeText={setAmount}
                    keyboardType="decimal-pad"
                  />
                  <TextField label={t("buyer")} value={buyer} onChangeText={setBuyer} />
                </View>
                <Text style={[typography.label, styles.chipLabel]}>{t("paymentStatus")}</Text>
                <ChipSelect
                  options={[
                    { id: "received", label: t("payReceived") },
                    { id: "pending", label: t("payPending") },
                  ]}
                  value={paymentStatus}
                  onChange={(id) => setPaymentStatus(id as "received" | "pending")}
                />
              </>
            ) : null}

            <Text style={[typography.label, styles.chipLabel]}>{t("paymentMethod")}</Text>
            <ChipSelect options={payMethodChips} value={paymentMethod} onChange={setPaymentMethod} />

            <View style={styles.fieldGap}>
              <TextField label={t("notes")} value={notes} onChangeText={setNotes} />
            </View>

            <View style={styles.btnRow}>
              {editing ? (
                <Button label={t("cancel")} onPress={resetForm} variant="ghost" />
              ) : null}
              <Button
                label={saving ? t("saving") : editing ? t("updateTxn") : t("saveTxn")}
                onPress={save}
                disabled={saving}
              />
            </View>
          </Section>

          <Section title={t("allTransactions")}>
            <Text style={[typography.label, styles.chipLabel]}>{t("filterCategory")}</Text>
            <ChipSelect options={filterChips} value={filterCat} onChange={setFilterCat} />
            {ledger.length === 0 ? (
              <EmptyState title={t("noTransactions")} body={t("noTransactionsHint")} />
            ) : (
              ledger.map((item, i) => (
                <Pressable key={`${item.source}-${item.id}`} onPress={() => onTxnPress(item)}>
                  <ListRow
                    title={`${item.txn_type === "income" ? "+" : "−"} ${item.category}`}
                    meta={[
                      item.entry_date,
                      item.buyer,
                      item.payment_status === "pending" ? t("payPending") : null,
                      item.description,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    value={money(item.amount)}
                    last={i === ledger.length - 1}
                  />
                </Pressable>
              ))
            )}
            <Text style={styles.hint}>{t("tapTxnHint")}</Text>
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
  chipLabel: { marginBottom: 4, marginTop: spacing.sm },
  fieldGap: { marginTop: spacing.sm, gap: spacing.sm },
  btnRow: { marginTop: spacing.md, gap: spacing.sm },
  hint: {
    marginTop: spacing.sm,
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.inkMuted,
    textAlign: "center",
  },
});
