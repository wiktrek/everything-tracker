import { For, Show } from "solid-js";
import type { EntryForm, Tracker, TrackerEntry } from "../lib/types";
import { formatDate, formatIncreasePeriod, formatKind, formatValue } from "../lib/format";
import { renderSummary } from "../lib/render";

export function TrackerCard(props: {
  tracker: Tracker;
  tick: number;
  form: EntryForm;
  entries?: TrackerEntry[];
  submitting: boolean;
  onFormChange: (patch: Partial<EntryForm>) => void;
  onAddEntry: () => void;
  onArchive: () => void;
  onDelete: () => void;
  onLoadEntries: () => void;
  onDeleteEntry: (entryId: number) => void;
}) {
  return (
    <article class="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_16px_40px_-30px_rgba(15,23,42,0.35)]">
      <div class="h-1.5 w-full" style={{ "background-color": props.tracker.color }} />

      <div class="p-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p class="text-xs uppercase tracking-[0.24em] text-slate-500">{formatKind(props.tracker.kind)}</p>
            <h3 class="mt-1 text-xl font-semibold tracking-tight text-slate-950">{props.tracker.name}</h3>
            <p class="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{props.tracker.description || "No description yet."}</p>
          </div>
          <div class="flex items-center gap-2">
            <button class="rounded-full border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-950" type="button" onClick={props.onArchive}>
              Archive
            </button>
            <button class="rounded-full border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-100" type="button" onClick={props.onDelete}>
              Delete
            </button>
          </div>
        </div>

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

        <div class="mt-5 border-t border-slate-200 pt-5">
          <div class="grid gap-3 sm:grid-cols-2">
            <Show when={props.tracker.kind !== "elapsed"}>
              <label class="grid gap-1 text-sm text-slate-600">
                <span>Amount</span>
                <input
                  class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
                  type="number"
                  step="1"
                  value={props.form.amount}
                  onInput={(event) => props.onFormChange({ amount: event.currentTarget.value })}
                />
              </label>
            </Show>

            <label class="grid gap-1 text-sm text-slate-600">
              <span>Optional date</span>
              <input
                class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
                type="date"
                value={props.form.effectiveDate}
                onInput={(event) => props.onFormChange({ effectiveDate: event.currentTarget.value })}
              />
            </label>
          </div>

          <label class="mt-3 grid gap-1 text-sm text-slate-600">
            <span>Note</span>
            <input
              class="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60"
              value={props.form.note}
              onInput={(event) => props.onFormChange({ note: event.currentTarget.value })}
              placeholder="Optional context"
            />
          </label>

          <div class="mt-4 flex flex-wrap gap-3">
            <button
              class="rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={props.submitting}
              type="button"
              onClick={props.onAddEntry}
            >
              {props.tracker.kind === "elapsed" ? "Mark event" : "Log entry"}
            </button>
            <button
              class="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              type="button"
              onClick={props.onLoadEntries}
            >
              Show recent entries
            </button>
          </div>
        </div>

        <Show when={props.entries}>
          <div class="mt-5 grid gap-3">
            <For each={props.entries ?? []}>
              {(entry) => (
                <div class="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <div>
                    <strong class="text-sm font-semibold text-slate-950">
                      {props.tracker.kind === "elapsed" ? "Event" : formatValue(entry.amount, props.tracker.unit)}
                    </strong>
                    <p class="mt-1 text-xs text-slate-600">
                      {formatDate(entry.effective_date ?? entry.occurred_at)}
                      <Show when={entry.note}>
                        <> · {entry.note}</>
                      </Show>
                    </p>
                  </div>
                  <button
                    class="text-xs font-medium text-rose-600 transition hover:text-rose-700"
                    type="button"
                    onClick={() => props.onDeleteEntry(entry.id)}
                  >
                    Delete
                  </button>
                </div>
              )}
            </For>
          </div>
        </Show>
      </div>
    </article>
  );
}
