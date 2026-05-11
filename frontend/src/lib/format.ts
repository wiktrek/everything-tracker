import type { TrackerKind } from "./types";

export function formatKind(kind: TrackerKind): string {
  switch (kind) {
    case "balance":
      return "Balance tracker";
    case "duration":
      return "Duration tracker";
    case "count":
      return "Count tracker";
    case "elapsed":
      return "Elapsed tracker";
  }
}

export function formatValue(value: number, unit: string): string {
  const rounded = Number.isInteger(value) ? `${value}` : value.toFixed(2).replace(/\.?0+$/, "");
  return unit ? `${rounded} ${unit}` : rounded;
}

export function formatElapsed(milliseconds: number): string {
  const totalMinutes = Math.max(0, Math.floor(milliseconds / 60_000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    return `${days}d ${hours}h`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

export function formatIncreasePeriod(period: number): string {
  switch (period) {
    case 0:
      return "day";
    case 1:
      return "week";
    case 2:
      return "month";
    case 3:
      return "year";
    default:
      return "period";
  }
}
