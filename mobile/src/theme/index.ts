export const colors = {
  bg: "#F3F6F0",
  bgDeep: "#E4EDE4",
  surface: "#FBFCFA",
  surfaceMuted: "#EEF3EC",
  ink: "#1B2E22",
  inkMuted: "#5C6F62",
  brand: "#1A4733",
  brandSoft: "#2D6A4F",
  accent: "#A8893A",
  accentSoft: "#E9DCC0",
  good: "#1B7A4A",
  bad: "#9B3D32",
  line: "#D0D9CF",
  white: "#FFFFFF",
  overlay: "rgba(19, 38, 27, 0.04)",
  tabActiveBg: "#DCE8DF",
};

/** Single spacing scale — use these only */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  /** Screen edge inset (matches design ~16–20) */
  screen: 16,
  /** Vertical gap between major Home blocks */
  stack: 12,
};

export const radii = {
  sm: 10,
  md: 14,
  lg: 18,
};

export const fonts = {
  display: "Fraunces_600SemiBold",
  displayBold: "Fraunces_700Bold",
  body: "SourceSans3_400Regular",
  bodyMed: "SourceSans3_500Medium",
  bodyBold: "SourceSans3_700Bold",
  urdu: "NotoNastaliqUrdu_600SemiBold",
  urduBold: "NotoNastaliqUrdu_700Bold",
};

export const typography = {
  brand: { fontFamily: fonts.displayBold, fontSize: 30, letterSpacing: -0.6, color: colors.brand },
  title: { fontFamily: fonts.display, fontSize: 20, letterSpacing: -0.3, color: colors.ink },
  subtitle: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.inkMuted },
  section: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 0.7,
    textTransform: "uppercase" as const,
    color: colors.brandSoft,
  },
  label: { fontFamily: fonts.bodyMed, fontSize: 12, color: colors.inkMuted },
  body: { fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  value: { fontFamily: fonts.bodyBold, fontSize: 20, color: colors.ink },
  valueLg: { fontFamily: fonts.displayBold, fontSize: 30, letterSpacing: -0.6, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
};

export const shadow = {
  card: {
    shadowColor: "#13261B",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
};
