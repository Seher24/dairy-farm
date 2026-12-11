import { useCallback, useEffect, useState } from "react";
import { Alert, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { api, money, qty, todayIso } from "../api";
import type { FeedConsumption, FeedItem, FeedPurchase, MonthlyToori, TooriLog } from "../types";
import {
  BrandHeader,
  Button,
  ChipSelect,
  ErrorState,
  ListRow,
  LoadingState,
  Screen,
  Section,
  TextField,
} from "../components";
import { useFarmQuery } from "../hooks/useFarmQuery";
import { useI18n } from "../i18n/LanguageContext";
import { colors, spacing } from "../theme";

type FeedData = {
  items: FeedItem[];
  consumption: FeedConsumption[];
  toori: TooriLog[];
  monthly: MonthlyToori;
  purchases: FeedPurchase[];
};

export function FeedScreen() {
  const { t } = useI18n();
  const loader = useCallback(async (): Promise<FeedData> => {
    const [items, consumption, toori, monthly, purchases] = await Promise.all([
      api.feedItems(),
      api.consumption(),
      api.toori(),
      api.tooriMonthly(),
      api.purchases(),
    ]);
    return { items, consumption, toori, monthly, purchases };
  }, []);

  const { data, error, loading, refreshing, reload, refresh } = useFarmQuery(loader);
  const [selectedFeed, setSelectedFeed] = useState("");
  const [qtyKg, setQtyKg] = useState("");
  const [tooriKg, setTooriKg] = useState("");
  const [purchaseQty, setPurchaseQty] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [supplier, setSupplier] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data?.items?.length && !selectedFeed) {
      setSelectedFeed(String(data.items[0].id));
    }
  }, [data, selectedFeed]);

  async function logConsumption() {
    const quantity = Number(qtyKg);
    const feedId = Number(selectedFeed);
    if (!quantity || !feedId) {
      Alert.alert(t("feedTitle"), t("qtyConsumed"));
      return;
    }
    try {
      setSaving(true);
      const res = await api.createConsumption({
        feed_item_id: feedId,
        log_date: todayIso(),
        quantity,
      });
      setQtyKg("");
      if (res.queued) Alert.alert(t("feedTitle"), t("offlineQueued"));
      await refresh();
    } catch (e) {
      Alert.alert(t("feedTitle"), e instanceof Error ? e.message : "Error");
    } finally {
      setSaving(false);
    }
  }

  async function logToori() {
    const quantity_kg = Number(tooriKg);
    if (!quantity_kg) {
      Alert.alert(t("feedTitle"), t("logToori"));
      return;
    }
    try {
      setSaving(true);
      const res = await api.createToori({ log_date: todayIso(), quantity_kg });
      setTooriKg("");
      if (res.queued) Alert.alert(t("feedTitle"), t("offlineQueued"));
      await refresh();
    } catch (e) {
      Alert.alert(t("feedTitle"), e instanceof Error ? e.message : "Error");
    } finally {
      setSaving(false);
    }
  }

  async function logPurchase() {
    const feedId = Number(selectedFeed);
    const quantity = Number(purchaseQty);
    const unit_cost = Number(unitCost);
    const amount_paid = Number(amountPaid || 0);
    if (!feedId || !quantity || unit_cost < 0) {
      Alert.alert(t("feedTitle"), t("logPurchase"));
      return;
    }
    try {
      setSaving(true);
      const res = await api.createPurchase({
        feed_item_id: feedId,
        purchase_date: todayIso(),
        quantity,
        unit_cost,
        amount_paid,
        supplier: supplier || undefined,
      });
      setPurchaseQty("");
      setUnitCost("");
      setAmountPaid("");
      setSupplier("");
      if (res.queued) Alert.alert(t("feedTitle"), t("offlineQueued"));
      await refresh();
    } catch (e) {
      Alert.alert(t("feedTitle"), e instanceof Error ? e.message : "Error");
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
        <BrandHeader title={t("feedTitle")} subtitle={t("feedSub")} showBrand={false} />
        <ErrorState message={error} onRetry={reload} />
      </Screen>
    );
  }

  if (!data) return null;

  const { items, consumption, toori, monthly, purchases } = data;
  const feedChips = items.map((i) => ({ id: String(i.id), label: i.name }));

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        keyboardShouldPersistTaps="handled"
      >
        <BrandHeader title={t("feedTitle")} subtitle={t("feedSub")} showBrand={false} />

        <View style={styles.stack}>
          <Section title={t("stockOnHand")}>
            {items.map((item, i) => (
              <ListRow
                key={item.id}
                title={item.name}
                meta={`${qty(item.qty_on_hand, item.unit)} · Rs ${item.unit_cost}/${item.unit}`}
                value={money(item.valuation)}
                last={i === items.length - 1}
              />
            ))}
          </Section>

          <Section title={t("logPurchase")}>
            <ChipSelect options={feedChips} value={selectedFeed} onChange={setSelectedFeed} />
            <TextField label={t("quantity")} value={purchaseQty} onChangeText={setPurchaseQty} keyboardType="decimal-pad" />
            <TextField label={t("unitCost")} value={unitCost} onChangeText={setUnitCost} keyboardType="decimal-pad" />
            <TextField label={t("amountPaid")} value={amountPaid} onChangeText={setAmountPaid} keyboardType="decimal-pad" />
            <TextField label={t("supplier")} value={supplier} onChangeText={setSupplier} placeholder="Malik Feeds" />
            <Button label={saving ? t("saving") : t("savePurchase")} onPress={logPurchase} disabled={saving} />
          </Section>

          <Section title={t("recentPurchases")}>
            {purchases.slice(0, 8).map((p, i, arr) => (
              <ListRow
                key={p.id}
                title={p.feed_name ?? "Feed"}
                meta={`${p.purchase_date} · ${p.supplier ?? "—"} · paid ${money(p.amount_paid)}`}
                value={
                  p.pending_amount > 0 ? money(p.pending_amount) + " due" : money(p.total_amount)
                }
                last={i === arr.length - 1}
              />
            ))}
          </Section>

          <Section title={t("logConsumption")}>
            <ChipSelect options={feedChips} value={selectedFeed} onChange={setSelectedFeed} />
            <TextField
              label={t("qtyConsumed")}
              value={qtyKg}
              onChangeText={setQtyKg}
              keyboardType="decimal-pad"
            />
            <Button label={saving ? t("saving") : t("saveConsumption")} onPress={logConsumption} disabled={saving} />
          </Section>

          <Section title={t("tooriMonth")}>
            <ListRow title={t("totalReceived")} value={qty(monthly.total_kg, "kg")} />
            <ListRow title={t("avgPerAnimal")} value={qty(monthly.per_animal_avg_kg, "kg")} last />
            <TextField
              label={t("logToori")}
              value={tooriKg}
              onChangeText={setTooriKg}
              keyboardType="decimal-pad"
            />
            <Button label={saving ? t("saving") : t("saveToori")} onPress={logToori} disabled={saving} />
          </Section>

          <Section title={t("recentConsumption")}>
            {consumption.slice(0, 12).map((c, i, arr) => (
              <ListRow
                key={c.id}
                title={c.feed_name ?? "Feed"}
                meta={c.log_date}
                value={`${qty(c.quantity, "kg")} · ${money(c.cost)}`}
                last={i === arr.length - 1}
              />
            ))}
          </Section>

          <Section title={t("recentToori")}>
            {toori.slice(0, 8).map((trow, i, arr) => (
              <ListRow
                key={trow.id}
                title={trow.log_date}
                value={qty(trow.quantity_kg, "kg")}
                last={i === arr.length - 1}
              />
            ))}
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
});

