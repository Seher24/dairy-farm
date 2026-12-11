import { ImageBackground, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, fonts, spacing } from "../theme";
import { LangToggle } from "./LangToggle";

export function BrandHeader({
  title,
  subtitle,
  showBrand = true,
  showLangToggle = true,
  showFarmArt = false,
}: {
  title: string;
  subtitle?: string;
  showBrand?: boolean;
  showLangToggle?: boolean;
  showFarmArt?: boolean;
}) {
  return (
    <View style={styles.wrap}>
      {showFarmArt ? (
        <ImageBackground
          source={require("../../assets/gawala-farm-banner.jpg")}
          style={styles.banner}
          imageStyle={styles.bannerImage}
        >
          <LinearGradient
            colors={["rgba(243,246,240,0.2)", "rgba(243,246,240,0.95)"]}
            style={styles.bannerFade}
          />
        </ImageBackground>
      ) : null}

      {showBrand ? (
        <View style={styles.brandRow}>
          <View style={styles.brandCopy}>
            <Text style={styles.brandUr} numberOfLines={1} allowFontScaling={false}>
              گوالا
            </Text>
            <Text style={styles.brandEn} numberOfLines={1}>
              · Gawala ·
            </Text>
          </View>
          {showLangToggle ? <LangToggle /> : null}
        </View>
      ) : (
        <View style={styles.pageRow}>
          <View style={styles.pageCopy}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={styles.subtitle} numberOfLines={2}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          {showLangToggle ? <LangToggle /> : null}
        </View>
      )}

      {showBrand ? (
        <View style={styles.homeTitleBlock}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  banner: {
    height: 72,
    marginHorizontal: -spacing.screen,
    marginBottom: spacing.md,
    justifyContent: "flex-end",
  },
  bannerImage: { opacity: 0.85 },
  bannerFade: { ...StyleSheet.absoluteFill },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
    minHeight: 40,
  },
  brandCopy: { flex: 1, paddingRight: spacing.sm },
  brandUr: {
    fontFamily: "NotoNastaliqUrdu_700Bold",
    fontSize: 28,
    lineHeight: 36,
    color: colors.brand,
    includeFontPadding: false,
  },
  brandEn: {
    fontFamily: fonts.display,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.5,
    color: colors.brandSoft,
    marginTop: 0,
  },
  homeTitleBlock: {
    gap: 2,
  },
  pageRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  pageCopy: { flex: 1, paddingRight: spacing.xs },
  title: {
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 26,
    color: colors.ink,
    letterSpacing: -0.2,
  },
  subtitle: {
    marginTop: 2,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
    color: colors.inkMuted,
  },
});
