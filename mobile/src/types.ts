export type Animal = {
  id: number;
  tag: string;
  name?: string | null;
  breed?: string | null;
  is_active: boolean;
};

export type MilkLog = {
  id: number;
  log_date: string;
  litres_produced: number;
  litres_sold: number;
  sale_amount: number;
  price_per_litre?: number | null;
  buyer?: string | null;
  payment_status?: "received" | "pending";
  payment_method?: string | null;
  notes?: string | null;
};

export type FeedItem = {
  id: number;
  name: string;
  unit: string;
  unit_cost: number;
  qty_on_hand: number;
  valuation: number;
};

export type FeedPurchase = {
  id: number;
  feed_item_id: number;
  purchase_date: string;
  quantity: number;
  unit_cost: number;
  total_amount: number;
  amount_paid: number;
  pending_amount: number;
  supplier?: string | null;
  feed_name?: string | null;
};

export type FeedConsumption = {
  id: number;
  feed_item_id: number;
  log_date: string;
  quantity: number;
  feed_name?: string | null;
  cost: number;
};

export type TooriLog = {
  id: number;
  log_date: string;
  quantity_kg: number;
};

export type MonthlyToori = {
  year: number;
  month: number;
  total_kg: number;
  avg_active_animals: number;
  per_animal_avg_kg: number;
};

export type Expense = {
  id: number;
  entry_date: string;
  category: string;
  amount: number;
  description?: string | null;
  payment_method?: string | null;
  notes?: string | null;
};

export type Income = {
  id: number;
  entry_date: string;
  category: string;
  amount: number;
  description?: string | null;
  litres?: number | null;
  price_per_litre?: number | null;
  buyer?: string | null;
  payment_status?: "received" | "pending";
  payment_method?: string | null;
  notes?: string | null;
};

export type LedgerItem = {
  id: number;
  source: "income" | "expense" | "milk";
  entry_date: string;
  txn_type: "income" | "expense";
  category: string;
  amount: number;
  description?: string | null;
  payment_method?: string | null;
  payment_status?: string | null;
  buyer?: string | null;
  litres?: number | null;
  price_per_litre?: number | null;
  notes?: string | null;
};

export type CategoryTotal = {
  category: string;
  amount: number;
};

export type RecentTxn = {
  id: number;
  source: string;
  entry_date: string;
  txn_type: string;
  category: string;
  amount: number;
  description?: string | null;
};

export type ProfitTrendPoint = {
  period: string;
  income: number;
  expenses: number;
  net_profit: number;
};

export type FinancialSummary = {
  from_date: string;
  to_date: string;
  active_animals: number;
  milk_produced: number;
  milk_sold: number;
  milk_sales: number;
  other_income: number;
  total_income: number;
  feed_consumption_cost: number;
  labour_cost: number;
  electricity_utility_cost: number;
  veterinary_other_cost: number;
  total_operating_expenses: number;
  gross_profit: number;
  net_operating_profit: number;
  cost_per_litre: number;
  profit_per_litre: number;
  avg_milk_per_animal_per_day: number;
  feed_per_animal_per_day: number;
  pending_feed_payments: number;
  pending_milk_payments: number;
  pending_income_payments: number;
  pending_payments_total: number;
  stock_valuation: number;
  expense_breakdown: CategoryTotal[];
  recent_transactions: RecentTxn[];
  trends: ProfitTrendPoint[];
};

export type DailyMetrics = {
  date: string;
  active_animals: number;
  milk_produced: number;
  avg_milk_per_animal: number;
  feed_consumed_kg: number;
  feed_per_animal: number;
  feed_cost: number;
};
