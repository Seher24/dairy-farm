import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Button } from "./Button";
import { useI18n } from "../i18n/LanguageContext";
import { colors, spacing, typography } from "../theme";

export function LoadingState({ label }: { label?: string }) {
  const { t } = useI18n();
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.brand} size="large" />
      <Text style={[typography.meta, styles.gap]}>{label ?? t("loading")}</Text>
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const { t } = useI18n();
  return (
    <View style={styles.box}>
      <Text style={styles.title}>{t("errorTitle")}</Text>
      <Text style={[typography.meta, styles.gap]}>{t("errorHint")}</Text>
      <Text style={styles.detail} numberOfLines={3}>
        {message}
      </Text>
      <Button label={t("retry")} onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  box: { paddingHorizontal: spacing.screen, paddingTop: spacing.md },

  title: { ...typography.title, color: colors.bad },
  gap: { marginTop: spacing.sm },
  detail: { marginTop: spacing.sm, fontSize: 12, color: colors.inkMuted },
});
