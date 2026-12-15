import { Platform } from "react-native";
import Constants from "expo-constants";
import type {
  Animal,
  DailyMetrics,
  Expense,
  FeedConsumption,
  FeedItem,
  FeedPurchase,
  FinancialSummary,
  Income,
  LedgerItem,
  MilkLog,
  MonthlyToori,
  TooriLog,
} from "./types";
import { enqueue, readQueue, writeQueue } from "./lib/offlineQueue";

function resolveApiHost(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "");
  if (fromEnv) return fromEnv;

  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } }).manifest2
      ?.extra?.expoGo?.debuggerHost ??
    (Constants as { manifest?: { debuggerHost?: string } }).manifest?.debuggerHost;

  if (hostUri) {
    const host = hostUri.split(":")[0]?.trim();
    if (host && host !== "localhost" && host !== "127.0.0.1") {
      return `http://${host}:8000`;
    }
  }

  if (Platform.OS === "android") return "http://10.0.2.2:8000";
  return "http://localhost:8000";
}

const HOST = resolveApiHost();

function isNetworkError(e: unknown) {
  const msg = e instanceof Error ? e.message : String(e);
  return /network|failed to fetch|timeout|Network request failed/i.test(msg);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${HOST}/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed (${res.status})`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

async function mutate<T>(
  path: string,
  method: "POST" | "PATCH",
  body: unknown
): Promise<{ data?: T; queued: boolean }> {
  try {
    const data = await request<T>(path, { method, body: JSON.stringify(body) });
    return { data, queued: false };
  } catch (e) {
    if (isNetworkError(e) && method === "POST") {
      await enqueue({ path, method, body });
      return { queued: true };
    }
    throw e;
  }
}

function qs(params: Record<string, string | undefined | null>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v != null && v !== "") q.set(k, v);
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}

export async function flushOfflineQueue(): Promise<number> {
  const queue = await readQueue();
  if (!queue.length) return 0;
  const remaining = [];
  let flushed = 0;
  for (const item of queue) {
    try {
      await request(item.path, {
        method: item.method,
        body: JSON.stringify(item.body),
      });
      flushed += 1;
    } catch {
      remaining.push(item);
    }
  }
  await writeQueue(remaining);
  return flushed;
}

export const api = {
  host: HOST,
  health: () => request<{ status: string }>("/health"),
  animals: () => request<Animal[]>("/animals"),
  createAnimal: (body: Omit<Animal, "id">) => mutate<Animal>("/animals", "POST", body),
  updateAnimal: (id: number, body: Partial<Omit<Animal, "id">>) =>
    request<Animal>(`/animals/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  milk: () => request<MilkLog[]>("/milk"),
  createMilk: (body: Omit<MilkLog, "id">) => mutate<MilkLog>("/milk", "POST", body),
  updateMilk: (id: number, body: Partial<Omit<MilkLog, "id">>) =>
    request<MilkLog>(`/milk/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteMilk: (id: number) => request<{ ok: boolean }>(`/milk/${id}`, { method: "DELETE" }),
  feedItems: () => request<FeedItem[]>("/feed/items"),
  purchases: () => request<FeedPurchase[]>("/feed/purchases"),
  createPurchase: (body: {
    feed_item_id: number;
    purchase_date: string;
    quantity: number;
    unit_cost: number;
    amount_paid?: number;
    supplier?: string;
    notes?: string;
  }) => mutate<FeedPurchase>("/feed/purchases", "POST", body),
  pendingPayments: () => request<FeedPurchase[]>("/feed/pending-payments"),
  consumption: () => request<FeedConsumption[]>("/feed/consumption"),
  createConsumption: (body: {
    feed_item_id: number;
    log_date: string;
    quantity: number;
    notes?: string;
  }) => mutate<FeedConsumption>("/feed/consumption", "POST", body),
  toori: () => request<TooriLog[]>("/toori"),
  tooriMonthly: () => request<MonthlyToori>("/toori/monthly"),
  createToori: (body: { log_date: string; quantity_kg: number; notes?: string }) =>
    mutate<TooriLog>("/toori", "POST", body),
  income: (opts?: { from_date?: string; to_date?: string; category?: string }) =>
    request<Income[]>(`/income${qs(opts ?? {})}`),
  expenses: (opts?: { from_date?: string; to_date?: string; category?: string }) =>
    request<Expense[]>(`/expenses${qs(opts ?? {})}`),
  createExpense: (body: {
    entry_date: string;
    category: string;
    amount: number;
    description?: string;
    payment_method?: string;
    notes?: string;
  }) => mutate<Expense>("/expenses", "POST", body),
  updateExpense: (
    id: number,
    body: Partial<{
      entry_date: string;
      category: string;
      amount: number;
      description: string;
      payment_method: string;
      notes: string;
    }>
  ) => request<Expense>(`/expenses/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteExpense: (id: number) => request<{ ok: boolean }>(`/expenses/${id}`, { method: "DELETE" }),
  createIncome: (body: {
    entry_date: string;
    category: string;
    amount: number;
    description?: string;
    litres?: number;
    price_per_litre?: number;
    buyer?: string;
    payment_status?: "received" | "pending";
    payment_method?: string;
    notes?: string;
  }) => mutate<Income>("/income", "POST", body),
  updateIncome: (
    id: number,
    body: Partial<{
      entry_date: string;
      category: string;
      amount: number;
      description: string;
      litres: number;
      price_per_litre: number;
      buyer: string;
      payment_status: "received" | "pending";
      payment_method: string;
      notes: string;
    }>
  ) => request<Income>(`/income/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteIncome: (id: number) => request<{ ok: boolean }>(`/income/${id}`, { method: "DELETE" }),
  ledger: (opts?: {
    from_date?: string;
    to_date?: string;
    category?: string;
    txn_type?: string;
  }) => request<LedgerItem[]>(`/ledger${qs(opts ?? {})}`),
  daily: () => request<DailyMetrics>("/reports/daily"),
  summary: (fromDate?: string, toDate?: string) => {
    const q = new URLSearchParams();
    if (fromDate) q.set("from_date", fromDate);
    if (toDate) q.set("to_date", toDate);
    const s = q.toString();
    return request<FinancialSummary>(`/reports/summary${s ? `?${s}` : ""}`);
  },
};

export function money(n: number): string {
  return `Rs ${n.toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;
}

export function qty(n: number, unit = ""): string {
  const value = n.toLocaleString("en-PK", { maximumFractionDigits: 1 });
  return unit ? `${value} ${unit}` : value;
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function periodRange(period: "day" | "week" | "month" | "year"): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to);
  if (period === "day") {
    /* same day */
  } else if (period === "week") from.setDate(to.getDate() - 6);
  else if (period === "month") from.setDate(1);
  else from.setMonth(0, 1);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { from: iso(from), to: iso(to) };
}
