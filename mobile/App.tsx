import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { useFonts, Fraunces_600SemiBold, Fraunces_700Bold } from "@expo-google-fonts/fraunces";
import {
  SourceSans3_400Regular,
  SourceSans3_500Medium,
  SourceSans3_700Bold,
} from "@expo-google-fonts/source-sans-3";
import {
  NotoNastaliqUrdu_600SemiBold,
  NotoNastaliqUrdu_700Bold,
} from "@expo-google-fonts/noto-nastaliq-urdu";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LanguageProvider, useI18n } from "./src/i18n/LanguageContext";
import { HomeScreen } from "./src/screens/HomeScreen";
import { MilkScreen } from "./src/screens/MilkScreen";
import { FeedScreen } from "./src/screens/FeedScreen";
import { MoneyScreen } from "./src/screens/MoneyScreen";
import { HerdScreen } from "./src/screens/HerdScreen";
import { colors, fonts } from "./src/theme";
import { flushOfflineQueue } from "./src/api";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const Tab = createBottomTabNavigator();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    card: colors.surface,
    text: colors.ink,
    border: colors.line,
    primary: colors.brand,
  },
};

function Tabs() {
  const { t } = useI18n();

  useEffect(() => {
    void flushOfflineQueue();
  }, []);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.inkMuted,
        tabBarLabelStyle: {
          fontFamily: fonts.bodyMed,
          fontSize: 11,
          lineHeight: 14,
          marginBottom: 2,
        },
        tabBarAllowFontScaling: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          height: 72,
          paddingBottom: 10,
          paddingTop: 8,
        },
        tabBarItemStyle: {
          borderRadius: 14,
          marginHorizontal: 2,
          paddingTop: 4,
        },
        tabBarActiveBackgroundColor: colors.tabActiveBg,
        tabBarIcon: ({ color, size }) => {
          const map: Record<string, keyof typeof Ionicons.glyphMap> = {
            Home: "home",
            Milk: "water",
            Feed: "leaf",
            Money: "wallet",
            Herd: "paw",
          };
          return <Ionicons name={map[route.name] ?? "ellipse"} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: t("home") }} />
      <Tab.Screen name="Milk" component={MilkScreen} options={{ title: t("milk") }} />
      <Tab.Screen name="Feed" component={FeedScreen} options={{ title: t("feed") }} />
      <Tab.Screen name="Money" component={MoneyScreen} options={{ title: t("money") }} />
      <Tab.Screen name="Herd" component={HerdScreen} options={{ title: t("herd") }} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Fraunces_600SemiBold,
    Fraunces_700Bold,
    SourceSans3_400Regular,
    SourceSans3_500Medium,
    SourceSans3_700Bold,
    NotoNastaliqUrdu_600SemiBold,
    NotoNastaliqUrdu_700Bold,
  });
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    if (fontsLoaded) setAppReady(true);
  }, [fontsLoaded]);

  const onLayout = useCallback(async () => {
    if (appReady) await SplashScreen.hideAsync().catch(() => undefined);
  }, [appReady]);

  if (!appReady) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator color={colors.brand} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider onLayout={onLayout}>
      <LanguageProvider>
        <NavigationContainer theme={navTheme}>
          <StatusBar style="dark" />
          <Tabs />
        </NavigationContainer>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
  },
});
