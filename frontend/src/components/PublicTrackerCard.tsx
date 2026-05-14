import { Show } from "solid-js";
import type { Tracker } from "../lib/types";
import { formatIncreasePeriod, formatValue } from "../lib/format";
import { renderSummary } from "../lib/render";
import { cn, textMuted, textSoft, trackerAccentStyle, trackerKindBadgeStyle, trackerKindLabel } from "./ui";

export function PublicTrackerCard(props: { tracker: Tracker; tick: number }) {
  return (
    <article class="overflow-hidden rounded-3xl border border-(--page-border) bg-(--page-surface) shadow-[0_18px_40px_var(--page-shadow)]">
      <div class="h-1 w-full" style={{ "background-color": props.tracker.color }} />
      <div class="flex flex-wrap items-start justify-between gap-3 p-5">
        <div class="min-w-0">
          <p class="inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.2em]" style={trackerKindBadgeStyle(props.tracker.kind)}>
            {trackerKindLabel(props.tracker.kind)}
          </p>
          <h3 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">{props.tracker.name}</h3>
          <p class={cn("mt-1 text-sm leading-6", textSoft)}>{props.tracker.description || "No description yet."}</p>
        </div>
        <span class="rounded-full border px-3 py-1 text-xs font-medium" style={trackerAccentStyle(props.tracker.color)}>
          {props.tracker.archived ? "Archived" : "Active"}
        </span>
      </div>

      <div class="grid gap-3 p-5 pt-0 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-lg border border-(--page-border) bg-(--page-surface-muted) px-4 py-3">
          <span class={cn("text-xs uppercase tracking-[0.2em]", textMuted)}>Current</span>
          <strong class="mt-1 block text-base text-(--page-text)">{renderSummary(props.tracker, props.tick)}</strong>
        </div>
        <div class="rounded-lg border border-(--page-border) bg-(--page-surface-muted) px-4 py-3">
          <span class={cn("text-xs uppercase tracking-[0.2em]", textMuted)}>Entries</span>
          <strong class="mt-1 block text-base text-(--page-text)">{props.tracker.summary.event_count}</strong>
        </div>
        <Show when={props.tracker.target_value != null}>
          <div class="rounded-lg border border-(--page-border) bg-(--page-surface-muted) px-4 py-3">
            <span class={cn("text-xs uppercase tracking-[0.2em]", textMuted)}>Target</span>
            <strong class="mt-1 block text-base text-(--page-text)">{formatValue(props.tracker.target_value ?? 0, props.tracker.unit)}</strong>
          </div>
        </Show>
        <Show when={props.tracker.increase_amount > 0}>
          <div class="rounded-lg border border-(--page-border) bg-(--page-surface-muted) px-4 py-3">
            <span class={cn("text-xs uppercase tracking-[0.2em]", textMuted)}>Increase</span>
            <strong class="mt-1 block text-base text-(--page-text)">
              {formatValue(props.tracker.increase_amount, props.tracker.unit)} / {formatIncreasePeriod(props.tracker.increase_period)}
            </strong>
          </div>
        </Show>
      </div>
    </article>
  );
}
