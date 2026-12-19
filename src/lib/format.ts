import { CURRENCY_SYMBOL } from "@/config/params";

const inrWhole = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const inrDecimal = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format INR amounts using Indian digit grouping (e.g. ₹2,40,000 or ₹19,333.33). */
export function formatInr(amount: number): string {
  const isWhole = Math.abs(amount - Math.round(amount)) < 0.005;
  const formatted = isWhole ? inrWhole.format(Math.round(amount)) : inrDecimal.format(amount);
  return `${CURRENCY_SYMBOL}${formatted}`;
}

export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}
