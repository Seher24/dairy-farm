import { Pressable, StyleSheet, Text, View } from "react-native";
import { useI18n } from "../i18n/LanguageContext";
import { colors, fonts, radii } from "../theme";

/** Fixed-size segmented control — avoids CLS when switching EN ↔ UR */
export function LangToggle() {
  const { lang, setLang } = useI18n();

  return (
    <View style={styles.track} accessibilityRole="tablist">
      <Pressable
        onPress={() => setLang("en")}
        style={[styles.seg, lang === "en" && styles.segOn]}
        accessibilityRole="tab"
        accessibilityState={{ selected: lang === "en" }}
      >
        <Text style={[styles.segText, lang === "en" && styles.segTextOn]} numberOfLines={1}>
          EN
        </Text>
      </Pressable>
      <Pressable
        onPress={() => setLang("ur")}
        style={[styles.seg, lang === "ur" && styles.segOn]}
        accessibilityRole="tab"
        accessibilityState={{ selected: lang === "ur" }}
      >
        <Text
          style={[styles.segTextUr, lang === "ur" && styles.segTextOn]}
          numberOfLines={1}
          allowFontScaling={false}
        >
          اردو
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 108,
    height: 36,
    flexDirection: "row",
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    overflow: "hidden",
  },
  seg: {
    flex: 1,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  segOn: {
    backgroundColor: colors.brand,
  },
  segText: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    lineHeight: 16,
    color: colors.inkMuted,
  },
  segTextUr: {
    fontFamily: "NotoNastaliqUrdu_700Bold",
    fontSize: 13,
    lineHeight: 20,
    color: colors.inkMuted,
    includeFontPadding: false,
    textAlignVertical: "center",
  },
  segTextOn: {
    color: colors.white,
  },
});
