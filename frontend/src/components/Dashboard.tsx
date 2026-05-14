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
  const [timelineOpen, setTimelineOpen] = createSignal(false);
  const [checkpointInput, setCheckpointInput] = createSignal("");
  const [customCheckpoints, setCustomCheckpoints] = createSignal<number[]>([]);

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
  const streakCheckpoints = createMemo(() => {
    const values = Array.from(
      new Set(
        props.trackers
          .map((tracker) => tracker.summary.event_count)
          .filter((count) => count > 0),
      ),
    ).sort((left, right) => right - left);

    if (values.length > 0) {
      return values.slice(0, 6);
    }
    return [1, 3, 7, 14, 30, 50];
  });
  const activeCheckpoints = createMemo(() =>
    customCheckpoints().length > 0 ? customCheckpoints() : streakCheckpoints(),
  );
  const trackerCheckpointStatus = createMemo(() =>
    props.trackers.slice(0, 6).map((tracker) => {
      const current = tracker.summary.event_count;
      const next =
        activeCheckpoints().find((checkpoint) => checkpoint > current) ??
        activeCheckpoints()[activeCheckpoints().length - 1] ??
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
    }),
  );

  onMount(() => {
    if (typeof window === "undefined") {
      return;
    }

    const stored = window.localStorage.getItem("tracker.customCheckpoints");
    if (!stored) {
      return;
    }

    const parsed = stored
      .split(",")
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isFinite(value) && value > 0)
      .map((value) => Math.round(value));

    if (parsed.length === 0) {
      return;
    }

    const unique = Array.from(new Set(parsed)).sort((left, right) => left - right);
    setCustomCheckpoints(unique);
    setCheckpointInput(unique.join(", "));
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

  function saveCheckpoints() {
    const parsed = checkpointInput()
      .split(",")
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isFinite(value) && value > 0)
      .map((value) => Math.round(value));

    const unique = Array.from(new Set(parsed)).sort((left, right) => left - right);
    setCustomCheckpoints(unique);

    if (typeof window === "undefined") {
      return;
    }

    if (unique.length === 0) {
      window.localStorage.removeItem("tracker.customCheckpoints");
      return;
    }

    window.localStorage.setItem("tracker.customCheckpoints", unique.join(","));
  }

  return (
    <section class="mx-auto w-full max-w-3xl px-1 py-2 sm:py-6">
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
      <div class="mt-2 inline-flex items-center gap-1 rounded-full border border-(--page-border) bg-(--page-surface-soft) p-1">
        <For each={tabs}>
          {(tab) => {
            const active = () => filter() === tab.id;
            return (
              <button
                type="button"
                onClick={() => setFilter(tab.id)}
                class={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors",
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

      <div class="mt-8 space-y-5">
        <div class="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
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
                  <div class="absolute right-0 z-20 mt-2 w-[22rem] rounded-2xl border border-(--page-border) bg-(--page-surface) p-2 shadow-xl">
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
                  Use comma-separated entry counts. Leave blank to use current streaks.
                </p>
                <div class="mt-2 flex gap-2">
                  <input
                    value={checkpointInput()}
                    onInput={(event) => setCheckpointInput(event.currentTarget.value)}
                    placeholder={streakCheckpoints().join(", ")}
                    class="h-9 w-full rounded-xl border border-(--page-border) bg-(--page-surface) px-3 text-sm outline-none transition focus:border-(--accent)"
                  />
                  <button
                    type="button"
                    class={cn(buttonSecondary, "h-9 px-3 text-xs")}
                    onClick={saveCheckpoints}
                  >
                    Save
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
                  Create a tracker to generate checkpoints.
                </div>
              </Show>
            </div>
          </div>
        </div>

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
                form={props.entryForms[tracker.id] ?? defaultEntryForm(tracker)}
                entries={props.entriesByTracker[tracker.id]}
                entriesOpen={Boolean(openTrackers()[tracker.id])}
                entriesLoading={Boolean(entryLoading()[tracker.id])}
                submitting={props.submitting}
                onFormChange={(patch) => props.onFormChange(tracker.id, patch)}
                onAddEntry={() => props.onAddEntry(tracker)}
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
        <div class="fixed inset-0 z-50 bg-[rgba(16,12,10,0.58)] p-4 backdrop-blur-sm">
          <div class="mx-auto mt-6 w-full max-w-4xl">
            <div class={shellPanel}>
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
              <div class="grid gap-6 p-5 lg:grid-cols-[0.9fr_1.1fr]">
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
    </section>
  );
}
