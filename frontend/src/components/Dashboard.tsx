import { createQuery } from "@tanstack/solid-query";
import { activityQueryOptions } from "../server/queries";
import { A } from "@solidjs/router";
import { For, Show, createMemo, createSignal, onMount } from "solid-js";
import { TrackerCard } from "./TrackerCard";
import type {
  ActivityItem,
  EntryForm,
  Tracker,
  TrackerEntry,
} from "../lib/types";
import { defaultEntryForm } from "../lib/trackers";
import { formatDateTime, formatValue } from "../lib/format";
import {
  buttonPrimary,
  buttonSecondary,
  cn,
  fieldLabel,
  inputClass,
  modalOverlay,
  modalPanel,
  modalShell,
  pageTitle,
  sectionKicker,
  shellPanel,
  textMuted,
  trackerKindLabel,
} from "./ui";

export function Dashboard(props: {
  trackers: Tracker[];
  userId: number;
  entryForms: Record<number, EntryForm>;
  entriesByTracker: Record<number, TrackerEntry[]>;
  submitting: boolean;
  tick: number;
  onFormChange: (trackerId: number, patch: Partial<EntryForm>) => void;
  onAddEntry: (tracker: Tracker, form?: EntryForm) => Promise<boolean>;
  onArchive: (trackerId: number) => void;
  onDelete: (trackerId: number) => void;
  onLoadEntries: (trackerId: number) => Promise<void>;
  onDeleteEntry: (trackerId: number, entryId: number) => void;
}) {
  const [search, setSearch] = createSignal("");
  const [openTrackers, setOpenTrackers] = createSignal<Record<number, boolean>>(
    {},
  );
  const [entryLoading, setEntryLoading] = createSignal<Record<number, boolean>>(
    {},
  );
  const [entryMenuTrackerId, setEntryMenuTrackerId] = createSignal<
    number | null
  >(null);
  const [checkpointMenuOpen, setCheckpointMenuOpen] = createSignal(false);
  const [checkpointMenuTrackerId, setCheckpointMenuTrackerId] = createSignal<
    number | null
  >(null);
  const [checkpointInput, setCheckpointInput] = createSignal("");
  const [customCheckpointsByTracker, setCustomCheckpointsByTracker] =
    createSignal<Record<number, number[]>>({});

  const visibleTrackers = createMemo(() =>
    props.trackers.filter((tracker) =>
      tracker.name.toLowerCase().includes(search().trim().toLowerCase()),
    ),
  );
  const [activityOpen, setActivityOpen] = createSignal(false);
  const activity = createQuery(() => ({
    ...activityQueryOptions(8),
    queryKey: ["activity", props.userId, 8],
    enabled: activityOpen(),
    gcTime: 0,
  }));
  const trackerCheckpointStatus = createMemo(() =>
    props.trackers
      .map((tracker) => {
        const trackerCheckpoints =
          customCheckpointsByTracker()[tracker.id] ?? [];
        if (trackerCheckpoints.length === 0) {
          return null;
        }
        const current = tracker.summary.event_count;
        const next =
          trackerCheckpoints.find((checkpoint) => checkpoint > current) ??
          trackerCheckpoints[trackerCheckpoints.length - 1] ??
          current;
        const complete = current >= next;
        const progress = Math.max(0, Math.min(1, current / Math.max(1, next)));

        return {
          tracker,
          current,
          next,
          complete,
          progress,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item != null)
      .slice(0, 6),
  );

  onMount(() => {
    if (typeof window === "undefined") {
      return;
    }

    const stored = window.localStorage.getItem(
      "tracker.customCheckpointsByTracker",
    );
    if (!stored) {
      return;
    }
    try {
      const parsed = JSON.parse(stored) as Record<string, number[]>;
      const normalized: Record<number, number[]> = {};
      for (const [key, values] of Object.entries(parsed)) {
        const trackerId = Number(key);
        if (!Number.isFinite(trackerId) || !Array.isArray(values)) {
          continue;
        }
        const unique = Array.from(
          new Set(
            values
              .map((value) => Number(value))
              .filter((value) => Number.isFinite(value) && value > 0)
              .map((value) => Math.round(value)),
          ),
        ).sort((left, right) => left - right);
        if (unique.length > 0) {
          normalized[trackerId] = unique;
        }
      }
      setCustomCheckpointsByTracker(normalized);
    } catch {
      window.localStorage.removeItem("tracker.customCheckpointsByTracker");
    }
  });

  async function toggleEntries(trackerId: number) {
    const isOpen = Boolean(openTrackers()[trackerId]);
    if (isOpen) {
      setOpenTrackers((current) => ({ ...current, [trackerId]: false }));
      return;
    }

    setOpenTrackers((current) => ({ ...current, [trackerId]: true }));
    if ((props.entriesByTracker[trackerId]?.length ?? 0) > 0) {
      return;
    }

    setEntryLoading((current) => ({ ...current, [trackerId]: true }));
    try {
      await props.onLoadEntries(trackerId);
    } finally {
      setEntryLoading((current) => ({ ...current, [trackerId]: false }));
    }
  }

  function describeActivity(item: ActivityItem) {
    if (item.kind === "journal_entry") {
      return {
        title: item.title || "Journal note",
        detail: item.note,
        eyebrow: "Journal",
      };
    }

    return {
      title: item.tracker_name,
      detail:
        item.amount == null || !item.tracker_unit
          ? item.note || "Logged activity"
          : `${formatValue(item.amount, item.tracker_unit)}${
              item.note ? ` · ${item.note}` : ""
            }`,
      eyebrow: item.tracker_kind
        ? trackerKindLabel(item.tracker_kind)
        : "Tracker",
    };
  }

  function persistCheckpoints(next: Record<number, number[]>) {
    setCustomCheckpointsByTracker(next);
    if (typeof window === "undefined") {
      return;
    }
    if (Object.keys(next).length === 0) {
      window.localStorage.removeItem("tracker.customCheckpointsByTracker");
      return;
    }
    window.localStorage.setItem(
      "tracker.customCheckpointsByTracker",
      JSON.stringify(next),
    );
  }

  function openCheckpointMenu() {
    const firstTracker = props.trackers[0];
    setCheckpointMenuTrackerId(firstTracker ? firstTracker.id : null);
    setCheckpointInput("");
    setCheckpointMenuOpen(true);
  }

  function addCheckpointToTracker() {
    const trackerId = checkpointMenuTrackerId();
    const value = Math.round(Number(checkpointInput().trim()));
    if (!trackerId || !Number.isFinite(value) || value <= 0) {
      return;
    }
    const current = customCheckpointsByTracker()[trackerId] ?? [];
    const nextValues = Array.from(new Set([...current, value])).sort(
      (left, right) => left - right,
    );
    persistCheckpoints({
      ...customCheckpointsByTracker(),
      [trackerId]: nextValues,
    });
    setCheckpointInput("");
  }

  function removeCheckpointFromTracker(trackerId: number, value: number) {
    const current = customCheckpointsByTracker()[trackerId] ?? [];
    const nextValues = current.filter((item) => item !== value);
    const next = { ...customCheckpointsByTracker() };
    if (nextValues.length === 0) {
      delete next[trackerId];
    } else {
      next[trackerId] = nextValues;
    }
    persistCheckpoints(next);
  }

  const entryMenuTracker = createMemo(
    () =>
      props.trackers.find((tracker) => tracker.id === entryMenuTrackerId()) ??
      null,
  );

  async function submitEntryFromMenu() {
    const tracker = entryMenuTracker();
    if (!tracker) {
      return;
    }
    if (await props.onAddEntry(tracker)) setEntryMenuTrackerId(null);
  }

  return (
    <section class="mx-auto max-w-3xl space-y-5 sm:py-6">
      <header class="flex items-center justify-between gap-3">
        <h1 class={pageTitle}>Trackers</h1>
        <A class={buttonPrimary} href="/trackers/new">
          + New tracker
        </A>
      </header>
      <Show when={props.trackers.length > 5 || search()}>
        <input
          type="search"
          class={inputClass}
          aria-label="Find a tracker"
          placeholder="Find a tracker"
          value={search()}
          onInput={(e) => setSearch(e.currentTarget.value)}
        />
      </Show>
      <div class={cn(shellPanel, "divide-y divide-(--page-border)")}>
        <Show
          when={visibleTrackers().length > 0}
          fallback={
            <div class="rounded-xl border border-dashed border-(--page-border) py-16 text-center text-sm text-(--page-text-muted)">
              {search()
                ? "No matching trackers."
                : "Create your first tracker to start logging."}
            </div>
          }
        >
          <For each={visibleTrackers()}>
            {(tracker) => (
              <TrackerCard
                tracker={tracker}
                tick={props.tick}
                entries={props.entriesByTracker[tracker.id]}
                entriesOpen={Boolean(openTrackers()[tracker.id])}
                entriesLoading={Boolean(entryLoading()[tracker.id])}
                submitting={props.submitting}
                onQuickLog={() =>
                  void props.onAddEntry(tracker, defaultEntryForm(tracker))
                }
                onOpenEntryMenu={() => {
                  props.onFormChange(tracker.id, defaultEntryForm(tracker));
                  setEntryMenuTrackerId(tracker.id);
                }}
                onArchive={() => props.onArchive(tracker.id)}
                onDelete={() => props.onDelete(tracker.id)}
                onToggleEntries={() => void toggleEntries(tracker.id)}
                onDeleteEntry={(entryId) =>
                  props.onDeleteEntry(tracker.id, entryId)
                }
              />
            )}
          </For>
        </Show>
      </div>

      <details onToggle={(event) => setActivityOpen(event.currentTarget.open)}>
        <summary class="cursor-pointer py-2 font-medium">
          Recent activity
        </summary>
        <Show when={activityOpen()}>
          <For
            each={activity.data?.items}
            fallback={
              <p>
                {activity.isPending
                  ? "Loading activity…"
                  : activity.isError
                    ? "Could not load activity."
                    : "No entries yet."}
              </p>
            }
          >
            {(item) => (
              <div class="border-b border-(--page-border) py-3 text-sm break-words">
                <strong>{describeActivity(item).title}</strong>
                <span class={cn("ml-2", textMuted)}>
                  {formatDateTime(item.occurred_at)}
                </span>
                <p>{describeActivity(item).detail}</p>
              </div>
            )}
          </For>
        </Show>
      </details>
      <Show when={props.trackers.length}>
        <details>
          <summary class="cursor-pointer py-2 font-medium">Checkpoints</summary>
          <div class="grid gap-3">
            <button class={buttonSecondary} onClick={openCheckpointMenu}>
              Manage checkpoints
            </button>
            <For each={trackerCheckpointStatus()}>
              {(status) => (
                <div class="rounded-2xl border border-(--page-border) bg-(--page-surface-muted) p-3">
                  <div class="flex items-start justify-between gap-3">
                    <div>
                      <p class="text-xs uppercase tracking-[0.18em] text-(--page-text-muted)">
                        {status.tracker.name}
                      </p>
                      <p class="mt-1 text-sm font-medium text-(--page-text)">
                        {status.next} {status.next === 1 ? "entry" : "entries"}
                      </p>
                    </div>
                    <span
                      class="rounded-full px-2 py-1 text-[11px] font-semibold"
                      style={{
                        "background-color": `${status.tracker.color}20`,
                        color: status.tracker.color,
                      }}
                    >
                      {status.complete
                        ? "Reached"
                        : `${Math.round(status.progress * 100)}%`}
                    </span>
                  </div>
                  <div class="mt-3 h-2 overflow-hidden rounded-full bg-(--page-surface-soft)">
                    <div
                      class="h-full rounded-full transition-[width]"
                      style={{
                        width: `${Math.max(8, status.progress * 100)}%`,
                        "background-color": status.tracker.color,
                      }}
                    />
                  </div>
                  <p class="mt-2 text-sm text-(--page-text-soft)">
                    {status.current} logged so far
                  </p>
                </div>
              )}
            </For>
            <Show when={trackerCheckpointStatus().length === 0}>
              <div class="px-2 py-6 text-sm text-(--page-text-muted)">
                Add custom checkpoints to show progress targets.
              </div>
            </Show>
          </div>
        </details>
      </Show>

      <Show when={entryMenuTracker()}>
        {(tracker) => {
          const form = () =>
            props.entryForms[tracker().id] ?? defaultEntryForm(tracker());
          return (
            <div class={modalOverlay}>
              <div class={modalShell}>
                <div class={cn(shellPanel, modalPanel, "max-w-xl")}>
                  <div class="flex items-center justify-between border-b border-(--page-border) p-5">
                    <div>
                      <p class={sectionKicker}>Entries</p>
                      <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">
                        Add entry: {tracker().name}
                      </h2>
                    </div>
                    <button
                      type="button"
                      class={buttonSecondary}
                      onClick={() => setEntryMenuTrackerId(null)}
                    >
                      Close
                    </button>
                  </div>
                  <div class="grid max-h-[calc(100vh-9rem)] gap-3 overflow-y-auto p-4 sm:p-5">
                    <Show when={tracker().kind !== "elapsed"}>
                      <label class={fieldLabel}>
                        <span>Amount</span>
                        <input
                          class={inputClass}
                          type="number"
                          step="1"
                          value={form().amount}
                          onInput={(event) =>
                            props.onFormChange(tracker().id, {
                              amount: event.currentTarget.value,
                            })
                          }
                        />
                      </label>
                    </Show>
                    <label class={fieldLabel}>
                      <span>Note</span>
                      <input
                        class={inputClass}
                        value={form().note}
                        onInput={(event) =>
                          props.onFormChange(tracker().id, {
                            note: event.currentTarget.value,
                          })
                        }
                        placeholder="Optional"
                      />
                    </label>
                    <label class={fieldLabel}>
                      <span>Date &amp; time</span>
                      <input
                        class={inputClass}
                        type="datetime-local"
                        value={form().effectiveDate}
                        onInput={(event) =>
                          props.onFormChange(tracker().id, {
                            effectiveDate: event.currentTarget.value,
                          })
                        }
                      />
                    </label>
                    <button
                      class={cn(
                        buttonPrimary,
                        "w-full justify-center px-3 sm:w-auto",
                      )}
                      disabled={props.submitting}
                      type="button"
                      onClick={submitEntryFromMenu}
                    >
                      {tracker().kind === "elapsed"
                        ? "Mark event"
                        : "Add entry"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        }}
      </Show>

      <Show when={checkpointMenuOpen()}>
        <div class={modalOverlay}>
          <div class={modalShell}>
            <div class={cn(shellPanel, modalPanel, "max-w-xl")}>
              <div class="flex items-center justify-between border-b border-(--page-border) p-5">
                <div>
                  <p class={sectionKicker}>Milestones</p>
                  <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">
                    Checkpoints
                  </h2>
                </div>
                <button
                  type="button"
                  class={buttonSecondary}
                  onClick={() => setCheckpointMenuOpen(false)}
                >
                  Close
                </button>
              </div>
              <div class="grid max-h-[calc(100vh-9rem)] gap-3 overflow-y-auto p-4 sm:p-5">
                <label class={fieldLabel}>
                  <span>Tracker</span>
                  <select
                    class={inputClass}
                    value={checkpointMenuTrackerId() ?? ""}
                    onChange={(event) =>
                      setCheckpointMenuTrackerId(
                        Number(event.currentTarget.value),
                      )
                    }
                  >
                    <For each={props.trackers}>
                      {(tracker) => (
                        <option value={tracker.id}>{tracker.name}</option>
                      )}
                    </For>
                  </select>
                </label>
                <label class={fieldLabel}>
                  <span>Add checkpoint value</span>
                  <input
                    value={checkpointInput()}
                    onInput={(event) =>
                      setCheckpointInput(event.currentTarget.value)
                    }
                    placeholder="e.g. 10"
                    class={inputClass}
                  />
                </label>
                <p class="text-xs text-(--page-text-soft)">
                  Add one value at a time for the selected tracker.
                </p>
                <button
                  type="button"
                  class={cn(
                    buttonPrimary,
                    "w-full justify-center px-3 sm:w-auto",
                  )}
                  onClick={addCheckpointToTracker}
                >
                  Add checkpoint
                </button>
                <Show when={checkpointMenuTrackerId()}>
                  {(trackerId) => (
                    <div class="rounded-2xl border border-(--page-border) bg-(--page-surface-muted) p-3">
                      <p class="text-xs uppercase tracking-[0.18em] text-(--page-text-muted)">
                        Current checkpoints
                      </p>
                      <div class="mt-2 flex flex-wrap gap-2">
                        <For
                          each={customCheckpointsByTracker()[trackerId()] ?? []}
                        >
                          {(value) => (
                            <button
                              type="button"
                              class={cn(
                                buttonSecondary,
                                "min-h-9 px-2 text-xs",
                              )}
                              onClick={() =>
                                removeCheckpointFromTracker(trackerId(), value)
                              }
                            >
                              {value} remove
                            </button>
                          )}
                        </For>
                        <Show
                          when={
                            (customCheckpointsByTracker()[trackerId()] ?? [])
                              .length === 0
                          }
                        >
                          <p class="text-xs text-(--page-text-muted)">
                            No checkpoints yet.
                          </p>
                        </Show>
                      </div>
                    </div>
                  )}
                </Show>
              </div>
            </div>
          </div>
        </div>
      </Show>
    </section>
  );
}
