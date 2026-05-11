import { Show } from "solid-js";
import type { Tracker } from "../lib/types";
import { formatIncreasePeriod, formatKind, formatValue } from "../lib/format";
import { renderSummary } from "../lib/render";

export function PublicTrackerCard(props: { tracker: Tracker; tick: number }) {
  return (
    <article class="overflow-hidden rounded-3xl border border-slate-200 bg-white/80 shadow-[0_16px_40px_-30px_rgba(15,23,42,0.35)]">
      <div class="h-1.5 w-full" style={{ "background-color": props.tracker.color }} />
      <div class="p-5">
        <p class="text-xs uppercase tracking-[0.24em] text-slate-500">{formatKind(props.tracker.kind)}</p>
        <h3 class="mt-1 text-xl font-semibold tracking-tight text-slate-950">{props.tracker.name}</h3>
        <p class="mt-2 text-sm leading-6 text-slate-600">{props.tracker.description || "No description yet."}</p>

        <div class="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div class="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <span class="text-xs uppercase tracking-[0.2em] text-slate-500">Current</span>
            <strong class="mt-1 block text-lg text-slate-950">{renderSummary(props.tracker, props.tick)}</strong>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <span class="text-xs uppercase tracking-[0.2em] text-slate-500">Entries</span>
            <strong class="mt-1 block text-lg text-slate-950">{props.tracker.summary.event_count}</strong>
          </div>
          <Show when={props.tracker.target_value != null}>
            <div class="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <span class="text-xs uppercase tracking-[0.2em] text-slate-500">Target</span>
              <strong class="mt-1 block text-lg text-slate-950">
                {formatValue(props.tracker.target_value ?? 0, props.tracker.unit)}
              </strong>
            </div>
          </Show>
          <Show when={props.tracker.increase_amount > 0}>
            <div class="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <span class="text-xs uppercase tracking-[0.2em] text-slate-500">Increase</span>
              <strong class="mt-1 block text-lg text-slate-950">
                {formatValue(props.tracker.increase_amount, props.tracker.unit)} / {formatIncreasePeriod(props.tracker.increase_period)}
              </strong>
            </div>
          </Show>
        </div>
      </div>
    </article>
  );
}
