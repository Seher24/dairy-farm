import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";

export function useFarmQuery<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        setError(null);
        setData(await loader());
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [loader]
  );

  useFocusEffect(
    useCallback(() => {
      void load(false);
    }, [load])
  );

  return {
    data,
    error,
    loading: loading && !data,
    refreshing,
    reload: () => load(false),
    refresh: () => load(true),
  };
}
