import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "gawala.offline.queue";

export type QueuedRequest = {
  id: string;
  path: string;
  method: "POST" | "PATCH";
  body: unknown;
  createdAt: string;
};

export async function enqueue(req: Omit<QueuedRequest, "id" | "createdAt">) {
  const list = await readQueue();
  list.push({
    ...req,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  });
  await AsyncStorage.setItem(KEY, JSON.stringify(list));
}

export async function readQueue(): Promise<QueuedRequest[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as QueuedRequest[];
  } catch {
    return [];
  }
}

export async function writeQueue(list: QueuedRequest[]) {
  await AsyncStorage.setItem(KEY, JSON.stringify(list));
}
