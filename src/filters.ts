import { Trade } from "./trade";

export type FilterField =
  | "accountName"
  | "symbol"
  | "strategy"
  | "direction"
  | "timeframe"
  | "followedPlan"
  | "rating"
  | "riskAmount"
  | "rr"
  | "profitLoss";

export type FilterOperator = "is" | "gte" | "lte";

export interface TradeFilter {
  id: string;
  field: FilterField;
  operator: FilterOperator;
  value: string;
}

export interface FilterOption {
  value: string;
  label: string;
}

export const UNASSIGNED_FILTER_VALUE = "__trade_trace_unassigned__";

export const FILTER_FIELDS: { value: FilterField; label: string }[] = [
  { value: "accountName", label: "Account" },
  { value: "symbol", label: "Symbol" },
  { value: "strategy", label: "Strategy" },
  { value: "direction", label: "Side" },
  { value: "timeframe", label: "Timeframe" },
  { value: "followedPlan", label: "Followed plan" },
  { value: "rating", label: "Rating" },
  { value: "riskAmount", label: "Risk" },
  { value: "rr", label: "RR" },
  { value: "profitLoss", label: "PnL" },
];

export function isNumericFilterField(field: FilterField): boolean {
  return field === "riskAmount" || field === "rr" || field === "profitLoss";
}

export function filterTrades(trades: Trade[], filters: TradeFilter[]): Trade[] {
  return trades.filter((trade) => filters.every((filter) => matchesFilter(trade, filter)));
}

export function getFilterOptions(trades: Trade[], field: FilterField): FilterOption[] {
  const options = new Map<string, string>();
  for (const trade of trades) {
    const raw = trade[field];
    if (raw === null) continue;
    const text = String(raw);
    const value = text.trim() === "" ? UNASSIGNED_FILTER_VALUE : text;
    options.set(value, optionLabel(field, value, text));
  }
  return [...options.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

function matchesFilter(trade: Trade, filter: TradeFilter): boolean {
  if (filter.value.trim() === "") return true;
  const raw = trade[filter.field];
  if (isNumericFilterField(filter.field)) {
    const expected = Number(filter.value);
    if (!Number.isFinite(expected)) return true;
    if (typeof raw !== "number") return false;
    if (filter.operator === "gte") return raw >= expected;
    if (filter.operator === "lte") return raw <= expected;
    return raw === expected;
  }

  const actual = String(raw ?? "").toLocaleLowerCase();
  const expected = (filter.value === UNASSIGNED_FILTER_VALUE ? "" : filter.value).toLocaleLowerCase();
  return actual === expected;
}

function optionLabel(field: FilterField, value: string, raw: string): string {
  if (value === UNASSIGNED_FILTER_VALUE) return "Unassigned";
  if (field === "direction") return raw === "long" ? "Long" : "Short";
  if (field === "followedPlan") return raw === "true" ? "Yes" : "No";
  return raw;
}
