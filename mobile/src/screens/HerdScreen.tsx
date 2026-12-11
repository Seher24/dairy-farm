import { useCallback, useState } from "react";
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

import { api } from "../api";
import type { Animal } from "../types";
import {
  BrandHeader,
  Button,
  ErrorState,
  KpiTile,
  ListRow,
  LoadingState,
  Screen,
  Section,
  TextField,
} from "../components";
import { useFarmQuery } from "../hooks/useFarmQuery";
import { useI18n } from "../i18n/LanguageContext";
import { colors, fonts, spacing } from "../theme";

export function HerdScreen() {
  const { t } = useI18n();
  const loader = useCallback(() => api.animals(), []);
  const { data, error, loading, refreshing, reload, refresh } = useFarmQuery(loader);
  const animals = data ?? [];

  const [tag, setTag] = useState("");
  const [name, setName] = useState("");
  const [breed, setBreed] = useState("");
  const [saving, setSaving] = useState(false);

  const activeCount = animals.filter((a) => a.is_active).length;

  async function saveAnimal() {
    if (!tag.trim()) {
      Alert.alert(t("herdTitle"), t("tag"));
      return;
    }
    try {
      setSaving(true);
      const res = await api.createAnimal({
        tag: tag.trim(),
        name: name.trim() || null,
        breed: breed.trim() || null,
        is_active: true,
      });
      setTag("");
      setName("");
      setBreed("");
      if (res.queued) Alert.alert(t("herdTitle"), t("offlineQueued"));
      await refresh();
    } catch (e) {
      Alert.alert(t("herdTitle"), e instanceof Error ? e.message : "Error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(animal: Animal) {
    try {
      await api.updateAnimal(animal.id, { is_active: !animal.is_active });
      await refresh();
    } catch (e) {
      Alert.alert(t("herdTitle"), e instanceof Error ? e.message : "Error");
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
        <BrandHeader title={t("herdTitle")} subtitle={t("herdSub")} showBrand={false} />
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
        <BrandHeader title={t("herdTitle")} subtitle={t("herdSub")} showBrand={false} />

        <View style={styles.stack}>
          <Section title={t("activeHerd")}>
            <KpiTile label={t("activeAnimals")} value={String(activeCount)} large tone="accent" />
          </Section>

          <Section title={t("addAnimal")}>
            <TextField label={t("tag")} value={tag} onChangeText={setTag} placeholder="C-106" />
            <TextField label={t("name")} value={name} onChangeText={setName} placeholder="Gulabo" />
            <TextField label={t("breed")} value={breed} onChangeText={setBreed} placeholder="Sahiwal" />
            <Button label={saving ? t("saving") : t("saveAnimal")} onPress={saveAnimal} disabled={saving} />
          </Section>

          <Section title={t("animalList")}>
            {animals.map((a, i) => (
              <Pressable key={a.id} onPress={() => toggleActive(a)}>
                <ListRow
                  title={`${a.tag}${a.name ? ` · ${a.name}` : ""}`}
                  meta={`${a.breed ?? "—"} · ${a.is_active ? t("active") : t("inactive")} · ${a.is_active ? t("deactivate") : t("activate")}`}
                  value={a.is_active ? "✓" : "—"}
                  last={i === animals.length - 1}
                />
              </Pressable>
            ))}
          </Section>
          <Text style={styles.hint}>{t("tapToToggle")}</Text>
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
  hint: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.inkMuted,
  },
});

