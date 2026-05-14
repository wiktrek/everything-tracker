import { A } from "@solidjs/router";
import { For, Show, createMemo, createSignal, onMount } from "solid-js";
import { TrackerCard } from "./TrackerCard";
import type {
  ActivityItem,
  EntryForm,
  JournalEntry,
  Tracker,
  TrackerEntry,
  User,
} from "../lib/types";
import { defaultEntryForm } from "../lib/trackers";
import type { TrackerFormState } from "../lib/types";
import { PresetGrid } from "./PresetGrid";
import { TrackerForm } from "./TrackerForm";
import { presetTemplates } from "../lib/presets";
import { formatDateTime, formatRelativeTime, formatValue } from "../lib/format";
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
  textSoft,
  trackerKindBadgeStyle,
  trackerKindLabel,
} from "./ui";

export function Dashboard(props: {
  user: User;
  trackers: Tracker[];
  activityItems: ActivityItem[];
  journalEntries: JournalEntry[];
  entryForms: Record<number, EntryForm>;
  entriesByTracker: Record<number, TrackerEntry[]>;
  submitting: boolean;
  tick: number;
  onFormChange: (trackerId: number, patch: Partial<EntryForm>) => void;
  onAddEntry: (tracker: Tracker) => void;
  onArchive: (trackerId: number) => void;
  onDelete: (trackerId: number) => void;
  onLoadActivity: (limit?: number) => Promise<void>;
  onLoadEntries: (trackerId: number) => Promise<void>;
  onDeleteEntry: (trackerId: number, entryId: number) => void;
  onLoadJournalEntries: (limit?: number) => Promise<void>;
  trackerForm: TrackerFormState;
  onTrackerFormChange: (key: keyof TrackerFormState, value: string) => void;
  onCreateTracker: (event: Event) => Promise<void>;
  onApplyPreset: (key: string) => void;
}) {
  const [filter, setFilter] = createSignal<"all" | Tracker["kind"]>("all");
  const [openTrackers, setOpenTrackers] = createSignal<Record<number, boolean>>(
    {},
  );
  const [entryLoading, setEntryLoading] = createSignal<Record<number, boolean>>(
    {},
  );
  const [newTrackerOpen, setNewTrackerOpen] = createSignal(false);
  const [entryMenuTrackerId, setEntryMenuTrackerId] = createSignal<number | null>(
    null,
  );
  const [checkpointMenuOpen, setCheckpointMenuOpen] = createSignal(false);
  const [checkpointMenuTrackerId, setCheckpointMenuTrackerId] = createSignal<
    number | null
  >(null);
  const [timelineOpen, setTimelineOpen] = createSignal(false);
  const [checkpointInput, setCheckpointInput] = createSignal("");
  const [customCheckpointsByTracker, setCustomCheckpointsByTracker] = createSignal<
    Record<number, number[]>
  >({});

  const counts = createMemo(() => ({
    all: props.trackers.length,
    balance: props.trackers.filter((tracker) => tracker.kind === "balance")
      .length,
    duration: props.trackers.filter((tracker) => tracker.kind === "duration")
      .length,
    count: props.trackers.filter((tracker) => tracker.kind === "count").length,
    elapsed: props.trackers.filter((tracker) => tracker.kind === "elapsed")
      .length,
  }));

  const visibleTrackers = createMemo(() =>
    filter() === "all"
      ? props.trackers
      : props.trackers.filter((tracker) => tracker.kind === filter()),
  );
  const recentActivity = createMemo(() => props.activityItems.slice(0, 8));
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

    const stored = window.localStorage.getItem("tracker.customCheckpointsByTracker");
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

  const tabs: Array<{ id: "all" | Tracker["kind"]; label: string }> = [
    { id: "all", label: "All" },
    { id: "balance", label: trackerKindLabel("balance") },
    { id: "duration", label: trackerKindLabel("duration") },
    { id: "count", label: trackerKindLabel("count") },
    { id: "elapsed", label: trackerKindLabel("elapsed") },
  ];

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

  async function createTracker(event: Event) {
    await props.onCreateTracker(event);
    setNewTrackerOpen(false);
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

  const entryMenuTracker = createMemo(() =>
    props.trackers.find((tracker) => tracker.id === entryMenuTrackerId()) ?? null,
  );

  function submitEntryFromMenu() {
    const tracker = entryMenuTracker();
    if (!tracker) {
      return;
    }
    props.onAddEntry(tracker);
    setEntryMenuTrackerId(null);
  }

  return (
    <section class="mx-auto w-full max-w-6xl px-0 py-1 sm:px-1 sm:py-6">
      <header class="mb-6">
        <p class={textMuted}>
          {new Date().toLocaleDateString(undefined, {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </p>
        <div class="mt-1 flex items-end justify-between gap-4">
          <h1 class={pageTitle}>Tracker</h1>
          <span class={cn("text-xs tabular-nums", textMuted)}>
            {props.trackers.length}{" "}
            {props.trackers.length === 1 ? "item" : "items"}
          </span>
        </div>
      </header>

      <p class={sectionKicker}>Filter</p>
      <div class="-mx-1 mt-2 overflow-x-auto px-1 pb-1">
        <div class="inline-flex min-w-max items-center gap-1 rounded-full border border-(--page-border) bg-(--page-surface-soft) p-1">
          <For each={tabs}>
            {(tab) => {
              const active = () => filter() === tab.id;
              return (
                <button
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  class={cn(
                    "rounded-full px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors",
                    active()
                      ? "shadow-sm"
                      : "text-(--page-text-muted) hover:text-(--page-text)",
                  )}
                  style={
                    tab.id === "all"
                      ? active()
                        ? {
                            "background-color": "var(--accent)",
                            color: "var(--background)",
                          }
                        : undefined
                      : trackerKindBadgeStyle(tab.id, active())
                  }
                >
                  {tab.label}
                  <span class="ml-1.5 tabular-nums opacity-70">
                    {counts()[tab.id]}
                  </span>
                </button>
              );
            }}
          </For>
        </div>
      </div>

      <div class="mt-8 grid gap-5 lg:grid-cols-[1fr_0.85fr] lg:items-start">
        <div class="space-y-5">
          <Show
            when={visibleTrackers().length > 0}
            fallback={
              <div class="rounded-xl border border-dashed border-(--page-border) py-16 text-center text-sm text-(--page-text-muted)">
                Nothing tracked yet.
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
                  onOpenEntryMenu={() => setEntryMenuTrackerId(tracker.id)}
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

        <aside class="space-y-4 lg:sticky lg:top-6">
          <div class={cn(shellPanel, "overflow-hidden")}>
            <div class="flex items-center justify-between gap-3 border-b border-(--page-border) px-4 py-4 sm:px-5">
              <div>
                <p class={sectionKicker}>Activity</p>
                <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">
                  Recent timeline
                </h2>
              </div>
              <div class="relative">
                <button
                  type="button"
                  class={cn(buttonSecondary, "h-8 px-2.5 text-xs")}
                  onClick={() => setTimelineOpen((current) => !current)}
                >
                  Timeline menu
                </button>
                <Show when={timelineOpen()}>
                  <div class="absolute right-0 z-20 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-(--page-border) bg-(--page-surface) p-2 shadow-xl">
                    <div class="flex items-center justify-between border-b border-(--page-border) px-2 pb-2">
                      <p class="text-xs font-semibold uppercase tracking-[0.18em] text-(--page-text-muted)">
                        Recent events
                      </p>
                      <button
                        type="button"
                        class={cn(buttonSecondary, "h-7 px-2 text-[11px]")}
                        onClick={() => void props.onLoadActivity()}
                      >
                        Refresh
                      </button>
                    </div>
                    <div class="mt-2 grid max-h-80 gap-1 overflow-y-auto">
                      <Show
                        when={recentActivity().length > 0}
                        fallback={
                          <p class="px-2 py-3 text-sm text-(--page-text-muted)">
                            No timeline items yet.
                          </p>
                        }
                      >
                        <For each={recentActivity()}>
                          {(item) => {
                            const content = describeActivity(item);
                            return (
                              <div class="rounded-xl px-2 py-2 hover:bg-(--page-surface-muted)">
                                <div class="flex items-center justify-between gap-2">
                                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-(--page-text-muted)">
                                    {content.eyebrow}
                                  </p>
                                  <p class="text-[11px] text-(--page-text-muted)">
                                    {formatRelativeTime(item.occurred_at)}
                                  </p>
                                </div>
                                <p class="mt-1 text-sm font-medium text-(--page-text)">
                                  {content.title}
                                </p>
                                <p class="mt-1 text-xs text-(--page-text-soft)">
                                  {content.detail}
                                </p>
                              </div>
                            );
                          }}
                        </For>
                      </Show>
                    </div>
                  </div>
                </Show>
              </div>
            </div>
            <Show
              when={recentActivity().length > 0}
              fallback={
                <div class="px-4 py-8 text-sm text-(--page-text-muted) sm:px-5">
                  Add a tracker event or journal note to start the feed.
                </div>
              }
            >
              <div class="px-4 py-5 sm:px-5">
                <div class="rounded-2xl border border-(--page-border) bg-(--page-surface-muted) p-4">
                  <p class="text-xs uppercase tracking-[0.18em] text-(--page-text-muted)">
                    Latest
                  </p>
                  <p class="mt-1 text-sm font-medium text-(--page-text)">
                    {describeActivity(recentActivity()[0]).title}
                  </p>
                  <p class="mt-1 text-sm text-(--page-text-soft)">
                    {describeActivity(recentActivity()[0]).detail}
                  </p>
                  <p class="mt-2 text-[11px] text-(--page-text-muted)">
                    {formatDateTime(recentActivity()[0].occurred_at)}
                  </p>
                </div>
              </div>
            </Show>
          </div>

          <div class={cn(shellPanel, "overflow-hidden")}>
            <div class="border-b border-(--page-border) px-4 py-4 sm:px-5">
              <p class={sectionKicker}>Milestones</p>
              <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">
                Side checkpoints
              </h2>
            </div>
            <div class="grid gap-3 px-4 py-4 sm:px-5">
              <div class="rounded-2xl border border-(--page-border) bg-(--page-surface-muted) p-3">
                <p class="text-xs uppercase tracking-[0.18em] text-(--page-text-muted)">
                  Checkpoint values
                </p>
                <p class="mt-1 text-xs text-(--page-text-soft)">
                  Use comma-separated entry counts.
                </p>
                <div class="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    class={cn(buttonSecondary, "px-3 text-xs")}
                    onClick={openCheckpointMenu}
                  >
                    Edit checkpoints
                  </button>
                </div>
              </div>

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
                        {status.complete ? "Reached" : `${Math.round(status.progress * 100)}%`}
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
          </div>
        </aside>
      </div>

      <div class="mt-8">
        <button
          type="button"
          class={cn(buttonPrimary, "w-full justify-center")}
          onClick={() => setNewTrackerOpen(true)}
        >
          New tracker
        </button>
      </div>

      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <div class={cn(shellPanel, "p-3")}>
          <A
            href="/journal"
            class={cn(
              "block text-center text-sm font-medium transition hover:text-(--page-text)",
              textSoft,
            )}
            onMouseEnter={() => void props.onLoadJournalEntries()}
          >
            Journal
            <span class="ml-1 text-(--page-text-muted)">
              ({props.journalEntries.length})
            </span>
          </A>
        </div>
        <div class={cn(shellPanel, "p-3")}>
          <A
            href="/graphs"
            class={cn(
              "block text-center text-sm font-medium transition hover:text-(--page-text)",
              textSoft,
            )}
          >
            Open charts
          </A>
        </div>
      </div>

      <p class={cn("mt-10 text-center text-xs", textMuted)}>
        Signed in as @{props.user.username}
      </p>

      <Show when={newTrackerOpen()}>
        <div class={modalOverlay}>
          <div class={modalShell}>
            <div class={cn(shellPanel, modalPanel, "max-w-4xl")}>
              <div class="flex items-center justify-between border-b border-(--page-border) p-5">
                <div>
                  <p class={sectionKicker}>Trackers</p>
                  <h2 class="mt-1 text-lg font-semibold tracking-tight text-(--page-text)">
                    Create tracker
                  </h2>
                </div>
                <button
                  type="button"
                  class={buttonSecondary}
                  onClick={() => setNewTrackerOpen(false)}
                >
                  Close
                </button>
              </div>
              <div class="grid max-h-[calc(100vh-9rem)] gap-6 overflow-y-auto p-4 sm:p-5 lg:grid-cols-[0.9fr_1.1fr]">
                <div>
                  <p class={sectionKicker}>Presets</p>
                  <div class="mt-3">
                    <PresetGrid
                      presets={presetTemplates}
                      onSelect={props.onApplyPreset}
                    />
                  </div>
                </div>
                <div>
                  <TrackerForm
                    form={props.trackerForm}
                    onChange={props.onTrackerFormChange}
                    onSubmit={createTracker}
                    submitting={props.submitting}
                    submitLabel="Create tracker"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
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
                      class={cn(buttonPrimary, "w-full justify-center px-3 sm:w-auto")}
                      disabled={props.submitting}
                      type="button"
                      onClick={submitEntryFromMenu}
                    >
                      {tracker().kind === "elapsed" ? "Mark event" : "Add entry"}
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
                    Side checkpoints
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
                      setCheckpointMenuTrackerId(Number(event.currentTarget.value))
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
                    onInput={(event) => setCheckpointInput(event.currentTarget.value)}
                    placeholder="e.g. 10"
                    class={inputClass}
                  />
                </label>
                <p class="text-xs text-(--page-text-soft)">
                  Add one value at a time for the selected tracker.
                </p>
                <button
                  type="button"
                  class={cn(buttonPrimary, "w-full justify-center px-3 sm:w-auto")}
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
                        <For each={customCheckpointsByTracker()[trackerId()] ?? []}>
                          {(value) => (
                            <button
                              type="button"
                              class={cn(buttonSecondary, "min-h-9 px-2 text-xs")}
                              onClick={() =>
                                removeCheckpointFromTracker(trackerId(), value)
                              }
                            >
                              {value} remove
                            </button>
                          )}
                        </For>
                        <Show when={(customCheckpointsByTracker()[trackerId()] ?? []).length === 0}>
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
