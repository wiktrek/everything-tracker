import { A } from "@solidjs/router";
import { For, Show, createMemo } from "solid-js";
import type { Tracker, TrackerEntry } from "../lib/types";
import {
  formatDate,
  formatDateTime,
  formatIncreasePeriod,
  formatValue,
  toLocalDateKey,
} from "../lib/format";
import { renderSummary } from "../lib/render";
import {
  buttonGhost,
  buttonPrimary,
  cn,
  textMuted,
  trackerKindBadgeStyle,
  trackerKindLabel,
} from "./ui";

export function TrackerCard(props: {
  tracker: Tracker;
  tick: number;
  entries?: TrackerEntry[];
  entriesOpen: boolean;
  entriesLoading: boolean;
  onOpenEntryMenu: () => void;
  onArchive: () => void;
  onDelete: () => void;
  onToggleEntries: () => void;
  onDeleteEntry: (entryId: number) => void;
}) {
  const groupedEntries = createMemo(() => {
    const list = props.entries ?? [];
    const groups = new Map<string, TrackerEntry[]>();

    for (const entry of list) {
      const label = entry.effective_date ?? toLocalDateKey(entry.occurred_at);
      const group = groups.get(label);
      if (group) {
        group.push(entry);
      } else {
        groups.set(label, [entry]);
      }
    }

    return [...groups.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([label, entries]) => ({ label, entries }));
  });

  const loadedEntryCount = createMemo(() => (props.entries ?? []).length);
  return (
    <article class="group relative overflow-hidden rounded-3xl border border-(--page-border) bg-(--page-surface) shadow-[0_18px_40px_var(--page-shadow)] transition-transform hover:-translate-y-0.5 hover:border-(--page-border-soft)">
      <div
        class="absolute inset-x-0 top-0 h-1"
        style={{ "background-color": props.tracker.color }}
      />
      <div class="flex flex-wrap items-start justify-between gap-3 px-4 py-4 sm:px-5">
        <div class="min-w-0">
          <h3 class="truncate text-base font-medium leading-tight text-(--page-text)">
            {props.tracker.name}
          </h3>
          <p class="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-(--page-text-muted)">
            <span
              class="inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.2em]"
              style={trackerKindBadgeStyle(props.tracker.kind)}
            >
              {trackerKindLabel(props.tracker.kind)}
            </span>
            <span>·</span>
            <span>{props.tracker.summary.event_count} entries</span>
            <Show when={props.tracker.target_value != null}>
              <span>·</span>
              <span>
                target{" "}
                {formatValue(
                  props.tracker.target_value ?? 0,
                  props.tracker.unit,
                )}
              </span>
            </Show>
          </p>
        </div>
        <div class="flex w-full flex-wrap items-center gap-1 sm:w-auto sm:justify-end sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <A
            href={`/trackers/${props.tracker.id}`}
            class={cn(buttonGhost, "min-h-9 px-2 text-xs")}
          >
            Edit
          </A>
          <button
            type="button"
            onClick={props.onArchive}
            class={cn(buttonGhost, "min-h-9 px-2 text-xs")}
          >
            Archive
          </button>
          <button
            type="button"
            onClick={props.onDelete}
            class="min-h-9 rounded-md px-2 text-xs font-medium text-[#f1c3bc] transition hover:bg-[rgba(107,61,53,0.24)] hover:text-[#ffd7d1]"
          >
            Delete
          </button>
        </div>
      </div>

      <div class="border-t border-(--page-border) px-4 py-4 sm:px-5">
        <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-(--page-text-muted)">
          <div class="inline-flex items-center gap-2">
            <span
              class="h-2.5 w-2.5 rounded-full"
              style={{ "background-color": props.tracker.color }}
            />
            <span>
              current{" "}
              <span class="font-medium text-(--page-text)">
                {renderSummary(props.tracker, props.tick)}
              </span>
            </span>
          </div>
          <Show when={props.tracker.increase_amount > 0}>
            <span>·</span>
            <span>
              +{formatValue(props.tracker.increase_amount, props.tracker.unit)}{" "}
              / {formatIncreasePeriod(props.tracker.increase_period)}
            </span>
          </Show>
        </div>

        <div class="mt-3">
          <button
            class={cn(buttonPrimary, "w-full justify-center px-3 sm:w-auto")}
            type="button"
            onClick={props.onOpenEntryMenu}
          >
            {props.tracker.kind === "elapsed" ? "Mark event" : "Add entry"}
          </button>
        </div>

        <div class="mt-3 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
          <button
            class={cn(buttonGhost, "min-h-9 justify-center px-2 text-xs sm:justify-start")}
            type="button"
            onClick={props.onToggleEntries}
          >
            {props.entriesOpen ? "Hide entries" : "Open entries"}
          </button>
          <Show when={props.tracker.summary.event_count > loadedEntryCount()}>
            <p class={cn("text-[11px]", textMuted)}>
              Showing recent {loadedEntryCount()} of{" "}
              {props.tracker.summary.event_count}
            </p>
          </Show>
        </div>

        <Show when={props.entriesOpen}>
          <Show
            when={!props.entriesLoading}
            fallback={
              <p class={cn("mt-3 text-xs", textMuted)}>Loading entries...</p>
            }
          >
            <Show
              when={groupedEntries().length > 0}
              fallback={
                <p class={cn("mt-3 text-xs", textMuted)}>No entries yet.</p>
              }
            >
              <div class="mt-3 grid gap-3">
                <For each={groupedEntries()}>
                  {(group) => (
                    <div class="rounded-xl border border-(--page-border) bg-(--page-surface-muted) p-3">
                      <p
                        class={cn(
                          "mb-2 text-xs font-semibold uppercase tracking-[0.12em]",
                          textMuted,
                        )}
                      >
                        Entries: {formatDate(group.label)}
                      </p>
                      <div class="grid gap-2">
                        <For each={group.entries}>
                          {(entry) => (
                            <div class="flex flex-col gap-3 rounded-lg border border-(--page-border) bg-(--page-surface-soft) px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
                              <div class="min-w-0 flex-1">
                                <p class="text-sm font-medium text-(--page-text)">
                                  {props.tracker.kind === "elapsed"
                                    ? "Event"
                                    : formatValue(
                                        entry.amount,
                                        props.tracker.unit,
                                      )}
                                </p>
                                <p class="truncate text-xs text-(--page-text-muted)">
                                  {entry.effective_date
                                    ? formatDate(entry.effective_date)
                                    : formatDateTime(entry.occurred_at)}
                                  <Show when={entry.note}>
                                    <> · {entry.note}</>
                                  </Show>
                                </p>
                              </div>
                              <button
                                class="self-start text-xs font-medium text-[#f1c3bc] transition hover:text-[#ffd7d1] sm:self-auto"
                                type="button"
                                onClick={() => props.onDeleteEntry(entry.id)}
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </For>
                      </div>
                    </div>
                  )}
                </For>
              </div>
            </Show>
          </Show>
        </Show>
      </div>
    </article>
  );
}
