import type { EntryForm, Tracker } from "./types";

export function parseNumber(value: string, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function buildEntryForms(trackers: Tracker[]): Record<number, EntryForm> {
  const nextForms: Record<number, EntryForm> = {};
  for (const tracker of trackers) {
    nextForms[tracker.id] = defaultEntryForm(tracker);
  }
  return nextForms;
}

export function defaultEntryForm(tracker: Tracker): EntryForm {
  return {
    amount: tracker.default_amount != null ? `${tracker.default_amount}` : tracker.kind === "elapsed" ? "" : "1",
    effectiveDate: new Date().toISOString().slice(0, 10),
    note: "",
  };
}
