import { A } from "@solidjs/router";
import { For, Show, createMemo } from "solid-js";
import type { Tracker, TrackerEntry } from "../lib/types";
import {
  formatDate,
  formatDateTime,
  formatValue,
  toLocalDateKey,
} from "../lib/format";
import { renderSummary } from "../lib/render";
import { buttonGhost, buttonPrimary, cn, textMuted } from "./ui";

export function TrackerCard(props: {
  tracker: Tracker;
  tick: number;
  entries?: TrackerEntry[];
  entriesOpen: boolean;
  entriesLoading: boolean;
  submitting: boolean;
  onQuickLog: () => void;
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
    <article class="p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="min-w-0">
          <h2 class="flex items-center gap-2 font-semibold">
            <span
              class="size-2.5 shrink-0 rounded-full"
              style={{ background: props.tracker.color }}
            />
            <A
              class="break-all hover:underline"
              href={`/trackers/${props.tracker.id}`}
            >
              {props.tracker.name}
            </A>
          </h2>
          <p class="mt-1 text-sm tabular-nums">
            {renderSummary(props.tracker, props.tick)}
            <Show when={props.tracker.target_value != null}>
              {" "}
              / {formatValue(props.tracker.target_value!, props.tracker.unit)}
            </Show>
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-1">
          <button
            class={buttonGhost}
            aria-expanded={props.entriesOpen}
            onClick={props.onToggleEntries}
          >
            {props.entriesOpen ? "Close" : "History"} (
            {props.tracker.summary.event_count})
          </button>
          <button class={buttonGhost} onClick={props.onOpenEntryMenu}>
            Custom
          </button>
          <button
            class={buttonPrimary}
            disabled={props.submitting}
            onClick={props.onQuickLog}
          >
            {props.tracker.kind === "elapsed"
              ? "Mark now"
              : "Log " +
                formatValue(
                  props.tracker.default_amount ?? 1,
                  props.tracker.unit,
                )}
          </button>
        </div>
      </div>
      <div>
        <Show when={props.entriesOpen}>
          <div class="mt-3 flex flex-wrap items-center border-t border-(--page-border) pt-3">
            <A href={`/trackers/${props.tracker.id}`} class={buttonGhost}>
              Edit
            </A>
            <button class={buttonGhost} onClick={props.onArchive}>
              Archive
            </button>
            <button class={buttonGhost} onClick={() => { if (confirm("Delete this tracker and all its entries?")) props.onDelete() }}>
              Delete tracker
            </button>
          </div>
          <Show
            when={
              loadedEntryCount() < props.tracker.summary.event_count &&
              !props.entriesLoading
            }
          >
            <p class={textMuted}>
              Showing the latest {loadedEntryCount()} entries
            </p>
          </Show>
        </Show>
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
