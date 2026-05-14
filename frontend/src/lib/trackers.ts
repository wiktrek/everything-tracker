import type { EntryForm, Tracker, TrackerFormState } from "./types";

export function parseNumber(value: string, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function buildEntryForms(
  trackers: Tracker[],
): Record<number, EntryForm> {
  const nextForms: Record<number, EntryForm> = {};
  for (const tracker of trackers) {
    nextForms[tracker.id] = defaultEntryForm(tracker);
  }
  return nextForms;
}

export function syncEntryForms(
  trackers: Tracker[],
  current: Record<number, EntryForm>,
): Record<number, EntryForm> {
  const nextForms: Record<number, EntryForm> = {};

  for (const tracker of trackers) {
    nextForms[tracker.id] = current[tracker.id] ?? defaultEntryForm(tracker);
  }

  return nextForms;
}

export function defaultEntryForm(tracker: Tracker): EntryForm {
  return {
    amount:
      tracker.default_amount != null
        ? `${tracker.default_amount}`
        : tracker.kind === "elapsed"
          ? ""
          : "1",
    effectiveDate: toDateTimeLocalValue(new Date()),
    note: "",
  };
}

export const unitPresetOptions = [
  "minutes",
  "hours",
  "days",
  "weeks",
  "months",
  "sessions",
  "items",
  "custom",
] as const;

export function defaultUnitPreset(
  kind: Tracker["kind"],
): TrackerFormState["unitPreset"] {
  switch (kind) {
    case "duration":
      return "minutes";
    case "count":
      return "sessions";
    case "elapsed":
      return "days";
    case "balance":
    default:
      return "hours";
  }
}

export function normalizeUnitPreset(
  unit: string,
): TrackerFormState["unitPreset"] {
  const normalized = unit.trim().toLowerCase();
  return (unitPresetOptions as readonly string[]).includes(normalized)
    ? (normalized as TrackerFormState["unitPreset"])
    : "custom";
}

export function resolveTrackerUnit(
  form: Pick<TrackerFormState, "unit" | "unitPreset">,
): string {
  return form.unitPreset === "custom" ? form.unit.trim() : form.unitPreset;
}

export function trackerFormFromTracker(tracker: Tracker) {
  return {
    name: tracker.name,
    description: tracker.description,
    kind: tracker.kind,
    unitPreset: normalizeUnitPreset(tracker.unit),
    unit: tracker.unit,
    initialValue: `${tracker.initial_value}`,
    defaultAmount:
      tracker.default_amount == null ? "" : `${tracker.default_amount}`,
    increaseAmount: `${tracker.increase_amount}`,
    increasePeriod: `${tracker.increase_period}`,
    targetValue: tracker.target_value == null ? "" : `${tracker.target_value}`,
    color: tracker.color,
  };
}

export function toDateTimeLocalValue(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const hours = `${date.getHours()}`.padStart(2, "0");
  const minutes = `${date.getMinutes()}`.padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function toDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function toDateTimeInputValue(date: Date) {
  return toDateTimeLocalValue(date);
}
