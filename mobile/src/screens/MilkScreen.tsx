import { useCallback, useMemo, useState } from "react";
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

import { api, money, qty, todayIso } from "../api";
import type { MilkLog } from "../types";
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
import { colors, spacing, typography } from "../theme";

export function MilkScreen() {
  const { t } = useI18n();
  const loader = useCallback(() => api.milk(), []);
  const { data, error, loading, refreshing, reload, refresh } = useFarmQuery(loader);
  const rows = data ?? [];

  const [produced, setProduced] = useState("");
  const [sold, setSold] = useState("");
  const [price, setPrice] = useState("");
  const [amount, setAmount] = useState("");
  const [buyer, setBuyer] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<"received" | "pending">("received");
  const [saving, setSaving] = useState(false);

  const computed = useMemo(() => {
    const L = Number(sold || produced);
    const p = Number(price);
    if (L > 0 && p > 0) return Math.round(L * p);
    return null;
  }, [sold, produced, price]);

  async function save() {
    const litres_produced = Number(produced);
    const litres_sold = Number(sold || produced);
    const price_per_litre = Number(price) || undefined;
    let sale_amount = Number(amount);
    if (litres_sold > 0 && price_per_litre) sale_amount = litres_sold * price_per_litre;
    if (!litres_produced || !sale_amount) {
      Alert.alert(t("milkTitle"), `${t("litresProduced")} + ${t("saleAmount")}`);
      return;
    }
    try {
      setSaving(true);
      const res = await api.createMilk({
        log_date: todayIso(),
        litres_produced,
        litres_sold,
        sale_amount,
        price_per_litre: price_per_litre ?? sale_amount / litres_sold,
        buyer: buyer || null,
        payment_status: paymentStatus,
        notes: null,
      });
      setProduced("");
      setSold("");
      setPrice("");
      setAmount("");
      setBuyer("");
      setPaymentStatus("received");
      if (res.queued) Alert.alert(t("milkTitle"), t("offlineQueued"));
      await refresh();
    } catch (e) {
      Alert.alert(t("milkTitle"), e instanceof Error ? e.message : "Error");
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
        <BrandHeader title={t("milkTitle")} subtitle={t("milkSub")} showBrand={false} />
        <ErrorState message={error} onRetry={reload} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        keyboardShouldPersistTaps="handled"
      >
        <BrandHeader title={t("milkTitle")} subtitle={t("milkSub")} showBrand={false} />

        <View style={styles.stack}>
          <Section title={t("logMilk")}>
            <TextField
              label={t("litresProduced")}
              value={produced}
              onChangeText={setProduced}
              keyboardType="decimal-pad"
              placeholder="68"
            />
            <TextField
              label={t("litresSold")}
              value={sold}
              onChangeText={setSold}
              keyboardType="decimal-pad"
              placeholder="64"
            />
            <TextField
              label={t("pricePerLitre")}
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
              placeholder="120"
            />
            <TextField
              label={t("saleAmount")}
              value={computed != null ? String(computed) : amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="7680"
            />
            <TextField label={t("buyer")} value={buyer} onChangeText={setBuyer} placeholder="Buyer name" />
            <Text style={[typography.label, styles.chipLabel]}>{t("paymentStatus")}</Text>
            <ChipSelect
              options={[
                { id: "received", label: t("payReceived") },
                { id: "pending", label: t("payPending") },
              ]}
              value={paymentStatus}
              onChange={(id) => setPaymentStatus(id as "received" | "pending")}
            />
            <Button label={saving ? t("saving") : t("saveMilk")} onPress={save} disabled={saving} />
          </Section>

          <Section title={t("recentLogs")}>
            {rows.length === 0 ? (
              <ListRow title={t("noMilk")} value="—" last />
            ) : (
              rows.map((r: MilkLog, i) => (
                <ListRow
                  key={r.id}
                  title={r.log_date}
                  meta={`${t("sold")} ${qty(r.litres_sold, "L")}${r.buyer ? ` · ${r.buyer}` : ""}${
                    r.payment_status === "pending" ? ` · ${t("payPending")}` : ""
                  }`}
                  value={`${qty(r.litres_produced, "L")} · ${money(r.sale_amount)}`}
                  last={i === rows.length - 1}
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
  chipLabel: { marginBottom: 4, marginTop: spacing.sm },
});

