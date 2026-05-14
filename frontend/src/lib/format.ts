import type { TrackerKind } from "./types";

function getBrowserTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

function formatNumber(value: number): string {
  return Number.isInteger(value)
    ? `${value}`
    : value.toFixed(2).replace(/\.?0+$/, "");
}

type TemporalUnit = {
  names: string[];
  minutes: number;
  singular: string;
  plural: string;
};

const temporalUnits: TemporalUnit[] = [
  {
    names: ["minute", "minutes"],
    minutes: 1,
    singular: "minute",
    plural: "minutes",
  },
  { names: ["hour", "hours"], minutes: 60, singular: "hour", plural: "hours" },
  { names: ["day", "days"], minutes: 60 * 24, singular: "day", plural: "days" },
  {
    names: ["week", "weeks"],
    minutes: 60 * 24 * 7,
    singular: "week",
    plural: "weeks",
  },
  {
    names: ["month", "months"],
    minutes: 60 * 24 * 7 * 4,
    singular: "month",
    plural: "months",
  },
  {
    names: ["year", "years"],
    minutes: 60 * 24 * 7 * 4 * 12,
    singular: "year",
    plural: "years",
  },
];

function formatTemporalValue(value: number, unit: string): string | null {
  const normalized = unit.trim().toLowerCase();
  const sourceUnit = temporalUnits.find((entry) =>
    entry.names.includes(normalized),
  );
  if (!sourceUnit) {
    return null;
  }

  if (value === 0) {
    return `0 ${sourceUnit.plural}`;
  }

  const totalMinutes = Math.max(
    0,
    Math.round(Math.abs(value) * sourceUnit.minutes),
  );
  const parts: string[] = [];
  let remaining = totalMinutes;

  for (let index = temporalUnits.length - 1; index >= 0; index -= 1) {
    const entry = temporalUnits[index];
    const amount = Math.floor(remaining / entry.minutes);
    if (amount > 0) {
      parts.push(`${amount} ${amount === 1 ? entry.singular : entry.plural}`);
      remaining -= amount * entry.minutes;
    }
  }

  if (parts.length === 0) {
    parts.push(`0 ${sourceUnit.plural}`);
  }

  const display = parts.slice(0, 2).join(" ");
  return value < 0 ? `-${display}` : display;
}

function formatUnitValue(value: number, unit: string): string {
  const temporalValue = formatTemporalValue(value, unit);
  if (temporalValue) {
    return temporalValue;
  }

  const normalized = unit.trim().toLowerCase();
  const absolute = Math.abs(value);

  switch (normalized) {
    case "hour":
    case "hours":
      if (!Number.isInteger(value)) {
        const minutes = Math.round(value * 60);
        return `${formatNumber(minutes)} ${minutes === 1 ? "minute" : "minutes"}`;
      }
      return `${formatNumber(value)} ${absolute === 1 ? "hour" : "hours"}`;
    case "minute":
    case "minutes":
      return `${formatNumber(value)} ${absolute === 1 ? "minute" : "minutes"}`;
    case "day":
    case "days":
      return `${formatNumber(value)} ${absolute === 1 ? "day" : "days"}`;
    case "week":
    case "weeks":
      return `${formatNumber(value)} ${absolute === 1 ? "week" : "weeks"}`;
    case "month":
    case "months":
      return `${formatNumber(value)} ${absolute === 1 ? "month" : "months"}`;
    case "session":
    case "sessions":
      return `${formatNumber(value)} ${absolute === 1 ? "session" : "sessions"}`;
    case "item":
    case "items":
      return `${formatNumber(value)} ${absolute === 1 ? "item" : "items"}`;
    default:
      return unit ? `${formatNumber(value)} ${unit}` : formatNumber(value);
  }
}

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
  return formatUnitValue(value, unit);
}

export function formatElapsed(milliseconds: number): string {
  const totalMinutes = Math.max(0, milliseconds / 60_000);
  return (
    formatTemporalValue(totalMinutes, "minutes") ??
    `${Math.floor(totalMinutes)} minutes`
  );
}

export function toLocalDateKey(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: getBrowserTimeZone(),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    timeZone: getBrowserTimeZone(),
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

export function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    timeZone: getBrowserTimeZone(),
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(value));
}

export function formatTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    timeZone: getBrowserTimeZone(),
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function formatRelativeTime(value: string): string {
  const date = new Date(value);
  const diffMs = date.getTime() - Date.now();
  const absSeconds = Math.abs(diffMs) / 1000;
  const formatter = new Intl.RelativeTimeFormat(undefined, {
    numeric: "auto",
  });

  if (absSeconds < 60) {
    return formatter.format(Math.round(diffMs / 1000), "second");
  }
  if (absSeconds < 3_600) {
    return formatter.format(Math.round(diffMs / 60_000), "minute");
  }
  if (absSeconds < 86_400) {
    return formatter.format(Math.round(diffMs / 3_600_000), "hour");
  }
  if (absSeconds < 604_800) {
    return formatter.format(Math.round(diffMs / 86_400_000), "day");
  }
  if (absSeconds < 2_592_000) {
    return formatter.format(Math.round(diffMs / 604_800_000), "week");
  }
  if (absSeconds < 31_536_000) {
    return formatter.format(Math.round(diffMs / 2_592_000_000), "month");
  }
  return formatter.format(Math.round(diffMs / 31_536_000_000), "year");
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
