import type { Tracker } from "./types";
import { formatElapsed, formatValue } from "./format";

export function renderSummary(tracker: Tracker, now: number): string {
  if (tracker.kind !== "elapsed") {
    return formatValue(tracker.summary.current_value, tracker.unit);
  }

  if (!tracker.summary.last_occurred_at) {
    return "No events logged";
  }

  return `${formatElapsed(now - new Date(tracker.summary.last_occurred_at).getTime())} since last event`;
}
