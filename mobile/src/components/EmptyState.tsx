import { StyleSheet, Text, View } from "react-native";
import { spacing, typography } from "../theme";

export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <View style={styles.wrap}>
      <Text style={typography.body}>{title}</Text>
      {body ? <Text style={[typography.meta, styles.body]}>{body}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingVertical: spacing.md },
  body: { marginTop: 4 },
});
